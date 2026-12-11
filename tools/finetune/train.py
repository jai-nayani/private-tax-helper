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

import numpy as np
from checkpoints import (
    example_orders, export_adapter, load_checkpoint, restore_log, restore_random_states,
    save_checkpoint, saved_arguments, write_run,
)
from model import STOP, examples, load_local, local_model_args, stop_token, torch
from peft import LoraConfig, PeftModel, TaskType, get_peft_model
from torch.nn.functional import cross_entropy


TARGETS = r"^model\.language_model\.layers\.\d+\.mlp\.(gate|up|down)_proj$"


def arguments():
    p = argparse.ArgumentParser(description=__doc__)
    for name in ("base", "train", "out"):
        p.add_argument(f"--{name}", type=Path, required=True)
    p.add_argument("--epochs", type=int, default=1)
    p.add_argument("--save-every", type=int, default=50)
    p.add_argument("--resume", type=Path)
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
    if (min(args.epochs, args.rank, args.alpha, args.accumulate, args.max_tokens, args.save_every) < 1
            or not 0 <= args.seed <= 0xffffffff or args.warmup < 0 or not 0 <= args.dropout < 1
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


class HeadLossOnCpu(torch.autograd.Function):
    """The output head and cross-entropy on the CPU, with the hidden states' gradient handed back.

    D-130 (h): on MPS the backward of the 248,320-row output head returned garbage after the first
    pass of a process (gradient norms near 10,000, and NaN, where the CPU gives about 2), while
    the loss gradient itself was right. The head is frozen, so only the hidden states need it.
    """

    @staticmethod
    def forward(ctx, hidden, head, labels):
        answer = hidden.detach().to("cpu").requires_grad_(True)
        with torch.enable_grad():
            loss = cross_entropy(answer @ head.T, labels)
            (gradient,) = torch.autograd.grad(loss, answer)
        ctx.save_for_backward(gradient.to(hidden.device))
        return loss.detach().to(hidden.device)

    @staticmethod
    def backward(ctx, upstream):
        (gradient,) = ctx.saved_tensors
        return gradient * upstream, None, None


def output_head(model):
    return model.get_output_embeddings().weight.detach().to("cpu", dtype=torch.float32, copy=True)


def example_loss(model, head, prompt, target, device):
    # Position len(prompt) - 1 predicts the first answer token; the last input predicts the end marker.
    ids = torch.tensor([prompt + target[:-1]], device=device)
    hidden = model.get_base_model().model(input_ids=ids, use_cache=False)[0]
    answer = hidden[0, len(prompt) - 1:]
    if answer.shape[0] != len(target):
        raise RuntimeError("Expected hidden states only for the target tokens")
    return HeadLossOnCpu.apply(answer.float(), head, torch.tensor(target))


def lr_factor(step, total, warmup):
    if step < warmup:
        return (step + 1) / warmup
    progress = (step - warmup) / max(1, total - warmup)
    return (1 + math.cos(math.pi * progress)) / 2


def main():
    args = arguments()
    if args.resume is None and args.out.exists() and (not args.out.is_dir() or any(args.out.iterdir())):
        raise ValueError("--out must be a new or empty directory")
    pin = json.loads(Path(__file__).with_name("base.json").read_text(encoding="utf-8"))
    with args.train.open("rb") as data:
        sha256 = hashlib.file_digest(data, "sha256").hexdigest()
    versions = ("torch", "transformers", "peft", "accelerate", "numpy", "protobuf", "safetensors", "sentencepiece")
    report = {"baseCommit": pin["commit"], "examplesSha256": sha256, "packages": {p: version(p) for p in versions},
              "arguments": saved_arguments(args)}
    resumed = load_checkpoint(args.out, args.resume, report) if args.resume is not None else None
    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)
    base, tokenizer = load_local(args.base, args.device, args.dtype)
    names = {name for name, _ in base.named_modules() if re.fullmatch(TARGETS, name)}
    expected = {f"model.language_model.layers.{layer}.mlp.{proj}_proj"
                for layer in range(24) for proj in ("gate", "up", "down")}
    if len(names) != 72 or names != expected:
        raise RuntimeError(f"Expected exactly 72 named feed-forward projections, found {len(names)}")
    rows = encode_rows(args.train, tokenizer, args.max_tokens)
    if resumed is None:
        model = get_peft_model(base, LoraConfig(
            task_type=TaskType.CAUSAL_LM, target_modules=TARGETS, r=args.rank,
            lora_alpha=args.alpha, lora_dropout=args.dropout, bias="none",
        ))
    else:
        model = PeftModel.from_pretrained(base, args.resume, is_trainable=True, local_files_only=True).to(args.device)
    # Without checkpointing, the plain PyTorch linear attention keeps every layer's intermediates
    # and a long page runs out of GPU memory (D-130 e).
    model.gradient_checkpointing_enable(gradient_checkpointing_kwargs={"use_reentrant": False})
    model.train()
    trainable = [(name, param) for name, param in model.named_parameters() if param.requires_grad]
    if len(trainable) != 144 or any(".lora_A." not in name and ".lora_B." not in name for name, _ in trainable):
        raise RuntimeError("Expected only the 144 LoRA factor tensors to be trainable")
    head = output_head(model)
    optimizer = torch.optim.AdamW((param for _, param in trainable), lr=args.lr)
    per_epoch = math.ceil(len(rows) / args.accumulate)
    total_steps = args.epochs * per_epoch
    orders = example_orders(len(rows), args.epochs, args.seed)
    step, final_loss = 0, None
    log_path = args.out / "train-log.jsonl"
    if resumed is None:
        args.out.mkdir(parents=True, exist_ok=True)
        write_run(args.out, report, None)
    else:
        step = resumed["step"]
        if step > total_steps or step % args.save_every != 0 or resumed["orders"] != orders:
            raise ValueError("RESUME_STEP: saved step or example order differs from this run")
        orders, final_loss = resumed["orders"], resumed["finalLoss"]
        optimizer.load_state_dict(resumed["optimizer"])
        restore_log(log_path, step)
        restore_random_states(resumed, args.device)

    with log_path.open("x" if resumed is None else "a", encoding="utf-8") as log:
        while step < total_steps:
            epoch, offset = divmod(step, per_epoch)
            start = offset * args.accumulate
            batch = [rows[i] for i in orders[epoch][start:start + args.accumulate]]
            started = time.perf_counter()
            optimizer.zero_grad(set_to_none=True)
            loss_sum, tokens = 0.0, 0
            for prompt, target in batch:
                loss = example_loss(model, head, prompt, target, args.device)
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
            if step % args.save_every == 0:
                save_checkpoint(args.out, model, optimizer, step, orders, final_loss, args.device)
    export_adapter(model, args.out)
    write_run(args.out, report, final_loss)


if __name__ == "__main__":
    main()
