"""Local model loading and input helpers shared by T-MOB-05c training and prediction."""
import json
import os

# Make unsupported MPS operations fail instead of silently changing devices.
os.environ["PYTORCH_ENABLE_MPS_FALLBACK"] = "0"
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"

import torch
import transformers


STOP = "<|im_end|>"


def local_model_args(parser):
    parser.add_argument("--device", choices=("mps", "cpu"), default="mps")
    # float32: in bfloat16 the loss became NaN after two steps on the Mac's GPU, where Qwen3.5's
    # linear attention runs in its plain PyTorch form (D-130 e).
    parser.add_argument("--dtype", choices=("bfloat16", "float32"), default="float32")


def load_local(base, device, dtype):
    if device == "mps" and not torch.backends.mps.is_available():
        raise RuntimeError("MPS is unavailable. Pass --device cpu only for an explicit CPU run.")
    config = json.loads((base / "config.json").read_text(encoding="utf-8"))
    architectures = config["architectures"]
    if len(architectures) != 1 or config["model_type"] != "qwen3_5":
        raise ValueError("Expected a Qwen3.5 checkpoint with one architecture")
    architecture = architectures[0]
    model_class = getattr(transformers, architecture, None)
    if model_class is None:
        raise RuntimeError(
            f"Transformers {transformers.__version__} does not supply {architecture}; "
            "the architect must confirm a compatible training pin."
        )
    tokenizer = transformers.AutoTokenizer.from_pretrained(base, local_files_only=True)
    model = model_class.from_pretrained(
        base, local_files_only=True, dtype=getattr(torch, dtype), use_safetensors=True
    ).to(device)
    return model, tokenizer


def examples(path):
    with path.open(encoding="utf-8") as source:
        rows = [json.loads(line) for line in source]
    if not rows:
        raise ValueError(f"No examples: {path}")
    return rows


def stop_token(tokenizer, marker=STOP):
    ids = tokenizer.encode(marker, add_special_tokens=False)
    if len(ids) != 1 or tokenizer.convert_ids_to_tokens(ids[0]) != marker:
        raise ValueError(f"The pinned tokenizer must encode {marker} as one token")
    return ids[0]


def end_of_generation_tokens(tokenizer):
    return [stop_token(tokenizer, marker) for marker in (STOP, "<|endoftext|>")]
