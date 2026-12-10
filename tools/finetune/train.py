"""T-MOB-05c (D-130): train the 72 text feed-forward LoRA pairs on synthetic page text."""
import argparse
import hashlib
import json
import math
import random
import re
import time
from importlib.metadata import version
from pathlib import Path

from model import STOP, examples, load_local, local_model_args, stop_token, torch
from peft import LoraConfig, TaskType, get_peft_model
from torch.nn.functional import cross_entropy


TARGETS = r"^model\.language_model\.layers\.\d+\.mlp\.(gate|up|down)_proj$"


def arguments():
    p = argparse.ArgumentParser(description=__doc__)
    for name in ("base", "train", "out"):
        p.add_argument(f"--{name}", type=Path, required=True)
    p.add_argument("--epochs", type=int, default=2)
    p.add_argument("--rank", type=int, default=16)
    p.add_argument("--alpha", type=int, default=32)
    p.add_argument("--dropout", type=float, default=0.05)
    p.add_argument("--lr", type=float, default=1e-4)
    p.add_argument("--warmup", type=int, default=30)
    p.add_argument("--accumulate", type=int, default=8)
    p.add_argument("--max-tokens", type=int, default=3072)
    p.add_argument("--seed", type=int, default=20261210)
    local_model_args(p)
    args = p.parse_args()
    if (min(args.epochs, args.rank, args.alpha, args.accumulate, args.max_tokens) < 1
            or args.seed < 0 or args.warmup < 0 or not 0 <= args.dropout < 1
            or not math.isfinite(args.lr) or args.lr <= 0):
        p.error("Training parameters are outside their allowed ranges")
    return args


def encode_rows(path, tokenizer, maximum):
    stop = stop_token(tokenizer)
    encoded = []
    for row in examples(path):
        label = f"{row['document']} page {row['page']} {row['form']}"
        if row["split"] != "train" or not row["target"].endswith(STOP):
            raise ValueError(f"Expected a training example with an ended target: {label}")
        prompt = tokenizer.encode(row["prompt"], add_special_tokens=False)
        target = tokenizer.encode(row["target"], add_special_tokens=False)
        if not prompt or not target or target[-1] != stop:
            raise ValueError(f"Missing prompt or target: {label}")
        if len(prompt) + len(target) > maximum:
            raise ValueError(f"TRAIN_TOO_LONG: {label}: {len(prompt) + len(target)} > {maximum}")
        encoded.append((prompt, target))
    return encoded


def example_loss(model, prompt, target, device):
    # Position len(prompt) - 1 predicts the first answer token; the last input predicts the end marker.
    ids = torch.tensor([prompt + target[:-1]], device=device)
    positions = torch.arange(len(prompt) - 1, ids.shape[1], device=device)
    labels = torch.tensor(target, device=device)
    logits = model(input_ids=ids, use_cache=False, logits_to_keep=positions).logits
    if logits.shape[1] != len(target):
        raise RuntimeError("Expected output logits only for the target tokens")
    return cross_entropy(logits[0].float(), labels)


def lr_factor(step, total, warmup):
    if step < warmup:
        return (step + 1) / warmup
    progress = (step - warmup) / max(1, total - warmup)
    return (1 + math.cos(math.pi * progress)) / 2


def main():
    args = arguments()
    if args.out.exists() and (not args.out.is_dir() or any(args.out.iterdir())):
        raise ValueError("--out must be a new or empty directory")
    torch.manual_seed(args.seed)
    rng = random.Random(args.seed)
    base, tokenizer = load_local(args.base, args.device, args.dtype)
    names = {name for name, _ in base.named_modules() if re.fullmatch(TARGETS, name)}
    expected = {f"model.language_model.layers.{layer}.mlp.{proj}_proj"
                for layer in range(24) for proj in ("gate", "up", "down")}
    if len(names) != 72 or names != expected:
        raise RuntimeError(f"Expected exactly 72 named feed-forward projections, found {len(names)}")
    rows = encode_rows(args.train, tokenizer, args.max_tokens)
    model = get_peft_model(base, LoraConfig(
        task_type=TaskType.CAUSAL_LM, target_modules=TARGETS, r=args.rank,
        lora_alpha=args.alpha, lora_dropout=args.dropout, bias="none",
    ))
    # Without checkpointing, the plain PyTorch linear attention keeps every layer's intermediates
    # and a long page runs out of GPU memory (D-130 e).
    model.gradient_checkpointing_enable(gradient_checkpointing_kwargs={"use_reentrant": False})
    model.train()
    trainable = [(name, param) for name, param in model.named_parameters() if param.requires_grad]
    if len(trainable) != 144 or any(".lora_A." not in name and ".lora_B." not in name for name, _ in trainable):
        raise RuntimeError("Expected only the 144 LoRA factor tensors to be trainable")
    optimizer = torch.optim.AdamW((param for _, param in trainable), lr=args.lr)
    total_steps = args.epochs * math.ceil(len(rows) / args.accumulate)
    step = 0
    args.out.mkdir(parents=True, exist_ok=True)
    with (args.out / "train-log.jsonl").open("x", encoding="utf-8") as log:
        for _ in range(args.epochs):
            order = list(range(len(rows)))
            rng.shuffle(order)
            for start in range(0, len(order), args.accumulate):
                batch = [rows[i] for i in order[start:start + args.accumulate]]
                started = time.perf_counter()
                optimizer.zero_grad(set_to_none=True)
                loss_sum, tokens = 0.0, 0
                for prompt, target in batch:
                    loss = example_loss(model, prompt, target, args.device)
                    measured = loss.item()
                    if not math.isfinite(measured):
                        raise RuntimeError(f"Non-finite training loss at step {step + 1}")
                    (loss / len(batch)).backward()
                    loss_sum += measured
                    tokens += len(target)
                norm = torch.nn.utils.clip_grad_norm_([param for _, param in trainable], 1.0).item()
                if not math.isfinite(norm):
                    raise RuntimeError(f"Non-finite gradient norm at step {step + 1}")
                for group in optimizer.param_groups:
                    group["lr"] = args.lr * lr_factor(step, total_steps, args.warmup)
                optimizer.step()
                step += 1
                final_loss = loss_sum / len(batch)
                log.write(json.dumps({
                    "step": step, "loss": final_loss, "gradNorm": norm, "tokens": tokens,
                    "seconds": time.perf_counter() - started,
                }) + "\n")
                log.flush()
    model.save_pretrained(args.out, safe_serialization=True, save_embedding_layers=False)
    pin = json.loads(Path(__file__).with_name("base.json").read_text(encoding="utf-8"))
    with args.train.open("rb") as data:
        sha256 = hashlib.file_digest(data, "sha256").hexdigest()
    versions = ("torch", "transformers", "peft", "accelerate", "numpy", "protobuf", "safetensors", "sentencepiece")
    report = {"baseCommit": pin["commit"], "examplesSha256": sha256, "packages": {p: version(p) for p in versions},
              "arguments": vars(args), "finalLoss": final_loss}
    (args.out / "run.json").write_text(json.dumps(report, default=str, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
