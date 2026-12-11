import json
import random
import unittest
from argparse import Namespace
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import numpy as np
from checkpoints import (
    example_orders, load_checkpoint, restore_log, restore_random_states, save_checkpoint,
    saved_arguments, write_run,
)
from model import torch
from train import arguments, lr_factor


class FakeAdapter:
    def save_pretrained(self, folder, *, safe_serialization, save_embedding_layers):
        if not safe_serialization or save_embedding_layers:
            raise ValueError("Expected only the adapter to be saved")
        folder.mkdir()
        (folder / "adapter_config.json").write_text("{}", encoding="utf-8")


class CheckpointTests(unittest.TestCase):
    def test_defaults_to_one_epoch_and_fifty_steps_between_saves(self):
        with patch("sys.argv", ["train.py", "--base", "base", "--train", "example.jsonl", "--out", "out"]):
            args = arguments()
        self.assertEqual((args.epochs, args.save_every, args.dtype, args.resume), (1, 50, "float32", None))

    def test_restores_order_rng_optimizer_and_discards_only_unsaved_log_tail(self):
        with TemporaryDirectory() as folder:
            out = Path(folder)
            report = {"arguments": saved_arguments(Namespace(out=out, epochs=1, resume=None)),
                      "examplesSha256": "synthetic-data"}
            write_run(out, report, None)
            log = out / "train-log.jsonl"
            log.write_text('{"step":1}\n{"step":2}\n{"step":', encoding="utf-8")
            orders = example_orders(8, 1, 61)
            random.seed(61)
            np.random.seed(61)
            torch.manual_seed(61)
            param = torch.nn.Parameter(torch.tensor(1.0))
            optimizer = torch.optim.AdamW([param], lr=0.01)
            (param ** 2).backward()
            optimizer.step()
            saved_weight = param.detach().clone()
            save_checkpoint(out, FakeAdapter(), optimizer, 1, orders, 1.0, "cpu")

            expected_rng = (random.random(), np.random.random(), torch.rand(()).item())
            optimizer.zero_grad(set_to_none=True)
            (param ** 2).backward()
            optimizer.step()
            expected_weight = param.detach().clone()
            checkpoint = out / "step-0001"
            self.assertTrue((checkpoint / "adapter_config.json").is_file())
            saved = load_checkpoint(out, checkpoint, report)
            self.assertEqual(saved["orders"], orders)
            self.assertEqual(saved["step"], 1)
            self.assertEqual(lr_factor(saved["step"], 8, 4), 0.5)
            restore_random_states(saved, "cpu")
            self.assertEqual((random.random(), np.random.random(), torch.rand(()).item()), expected_rng)

            resumed = torch.nn.Parameter(saved_weight)
            resumed_optimizer = torch.optim.AdamW([resumed], lr=0.01)
            resumed_optimizer.load_state_dict(saved["optimizer"])
            (resumed ** 2).backward()
            resumed_optimizer.step()
            self.assertTrue(torch.equal(resumed.detach(), expected_weight))
            restore_log(log, saved["step"])
            with log.open("a", encoding="utf-8") as stream:
                stream.write('{"step":2}\n')
            self.assertEqual([json.loads(line)["step"] for line in log.read_text().splitlines()], [1, 2])

    def test_rejects_different_args_and_keeps_an_existing_later_save(self):
        with TemporaryDirectory() as folder:
            out = Path(folder)
            checkpoint = out / "step-0050"
            checkpoint.mkdir()
            report = {"arguments": saved_arguments(Namespace(out=out, epochs=1, resume=None))}
            write_run(out, report, None)
            equivalent = saved_arguments(Namespace(out=out, epochs=1, resume=checkpoint))
            self.assertEqual(equivalent, report["arguments"])
            with self.assertRaisesRegex(ValueError, "RESUME_MISMATCH.*arguments"):
                load_checkpoint(out, checkpoint, {"arguments": {**equivalent, "epochs": 2}})
            torch.save({"step": 50}, checkpoint / "state.pt")
            (out / "step-0100").mkdir()
            with self.assertRaisesRegex(ValueError, "later checkpoint"):
                load_checkpoint(out, checkpoint, report)


if __name__ == "__main__":
    unittest.main()
