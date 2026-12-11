import unittest
from types import SimpleNamespace

from model import torch
from torch.nn.functional import cross_entropy
from train import HeadLossOnCpu, example_loss


class FakeModel:
    """Hidden states that depend only on each input token, through one trainable table."""

    def __init__(self):
        self.table = torch.arange(6 * 3, dtype=torch.float32).reshape(6, 3).sin().requires_grad_(True)

    def get_base_model(self):
        return SimpleNamespace(model=self.inner)

    def inner(self, *, input_ids, use_cache):
        if use_cache:
            raise ValueError("Training must not use the cache")
        return (self.table[input_ids],)


HEAD = torch.arange(6 * 3, dtype=torch.float32).reshape(6, 3).cos()


class ExampleLossTests(unittest.TestCase):
    def test_matches_the_plain_head_and_loss_with_their_gradient(self):
        # D-130 (h): the head runs on the CPU and hands the gradient back; nothing else may change.
        prompt, target = [1, 2, 3], [4, 5, 0]
        model = FakeModel()
        loss = example_loss(model, HEAD, prompt, target, "cpu")
        loss.backward()
        got = model.table.grad.clone()

        plain = FakeModel()
        # Inputs are 1 2 3 4 5; the last three (3, 4, 5) predict 4, 5 and the end marker 0.
        expected = cross_entropy(plain.table[torch.tensor([3, 4, 5])] @ HEAD.T, torch.tensor(target))
        expected.backward()
        self.assertTrue(torch.allclose(loss, expected, rtol=0, atol=1e-7))
        self.assertTrue(torch.allclose(got, plain.table.grad, rtol=0, atol=1e-7))

    def test_scales_the_gradient_by_the_upstream_factor(self):
        hidden = torch.tensor([[0.5, -1.0, 2.0]], requires_grad=True)
        (HeadLossOnCpu.apply(hidden, HEAD, torch.tensor([2])) / 8).backward()
        once = hidden.grad.clone()
        hidden.grad = None
        HeadLossOnCpu.apply(hidden, HEAD, torch.tensor([2])).backward()
        self.assertTrue(torch.allclose(once * 8, hidden.grad, rtol=0, atol=1e-7))

    def test_rejects_hidden_states_for_the_wrong_number_of_positions(self):
        class Short(FakeModel):
            def inner(self, **kwargs):
                return (super().inner(**kwargs)[0][:, 1:],)

        with self.assertRaisesRegex(RuntimeError, "only for the target tokens"):
            example_loss(Short(), HEAD, [1, 2], [3, 0], "cpu")


if __name__ == "__main__":
    unittest.main()
