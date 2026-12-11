"""T-MOB-05e: save complete optimizer steps and resume the same run."""
import json
import random
import re
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from model import torch


def saved_arguments(args):
    return {key: str(value.resolve()) if isinstance(value, Path) else value
            for key, value in vars(args).items() if key != "resume"}


def example_orders(count, epochs, seed):
    rng = random.Random(seed)
    orders = []
    for _ in range(epochs):
        order = list(range(count))
        rng.shuffle(order)
        orders.append(order)
    return orders


def write_run(out, report, loss):
    with TemporaryDirectory(prefix=".run-", dir=out) as staging:
        path = Path(staging) / "run.json"
        path.write_text(json.dumps({**report, "finalLoss": loss}, indent=2) + "\n", encoding="utf-8")
        path.replace(out / "run.json")


def export_adapter(model, folder):
    model.save_pretrained(folder, safe_serialization=True, save_embedding_layers=False)


def save_checkpoint(out, model, optimizer, step, orders, loss, device):
    algorithm, numbers, index, has_gauss, cached = np.random.get_state()
    state = {
        "step": step, "orders": orders, "finalLoss": loss, "optimizer": optimizer.state_dict(),
        "python": random.getstate(),
        # Store a plain list so weights_only=True needs no NumPy pickle classes.
        "numpy": (algorithm, numbers.tolist(), index, has_gauss, cached),
        "torch": torch.get_rng_state(),
        "mps": torch.mps.get_rng_state() if device == "mps" else None,
    }
    target = out / f"step-{step:04d}"
    if target.exists():
        raise ValueError(f"RESUME_SAVE_EXISTS: {target}")
    with TemporaryDirectory(prefix=".checkpoint-", dir=out) as staging:
        folder = Path(staging) / "checkpoint"
        export_adapter(model, folder)
        torch.save(state, folder / "state.pt")
        folder.rename(target)


def load_checkpoint(out, checkpoint, report):
    if checkpoint.resolve().parent != out.resolve():
        raise ValueError("RESUME_FOLDER: checkpoint must be inside --out")
    saved = json.loads((out / "run.json").read_text(encoding="utf-8"))
    for key, value in report.items():
        if saved.get(key) != value:
            raise ValueError(f"RESUME_MISMATCH: {key} differs from run.json")
    state = torch.load(checkpoint / "state.pt", map_location="cpu", weights_only=True)
    step = state["step"]
    if type(step) is not int or step < 1 or checkpoint.name != f"step-{step:04d}":
        raise ValueError("RESUME_STEP: checkpoint name and saved step differ")
    for entry in out.iterdir():
        match = re.fullmatch(r"step-(\d+)", entry.name)
        if match and entry.is_dir() and int(match[1]) > step:
            raise ValueError("RESUME_STEP: a later checkpoint exists; resume it to preserve both saves")
    return state


def restore_random_states(state, device):
    random.setstate(state["python"])
    algorithm, numbers, index, has_gauss, cached = state["numpy"]
    np.random.set_state((algorithm, np.array(numbers, dtype=np.uint32), index, has_gauss, cached))
    torch.set_rng_state(state["torch"])
    if device == "mps":
        torch.mps.set_rng_state(state["mps"])


def restore_log(path, step):
    # A crash may leave logged steps whose weights were never saved. Keep the
    # durable prefix and append new steps to that same log from the checkpoint.
    with path.open("r+b") as log:
        for expected in range(1, step + 1):
            line = log.readline()
            if not line.endswith(b"\n") or json.loads(line)["step"] != expected:
                raise ValueError(f"RESUME_LOG: expected saved step {expected}")
        log.truncate()
