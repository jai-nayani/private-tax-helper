"""T-MOB-05c: greedy text-only validation, with or without the trained adapter."""
import argparse
import json
from pathlib import Path

from answer_end import AnswerEnd
from model import end_of_generation_tokens, examples, load_local, local_model_args, torch
from peft import PeftModel
from transformers import StoppingCriteria, StoppingCriteriaList


def bound_answer(tokenizer, tokens):
    # Decode the current suffix as a whole. A token can finish a character split
    # over the previous token, so decoding each token separately changes text.
    text = tokenizer.decode(tokens, skip_special_tokens=False, clean_up_tokenization_spaces=False)
    end = AnswerEnd()
    return end.keep(text), end.ended


class StopAtAnswerEnd(StoppingCriteria):
    def __init__(self, tokenizer, prompt_length):
        self.tokenizer = tokenizer
        self.prompt_length = prompt_length

    def __call__(self, input_ids, scores, **kwargs):
        ended = [bound_answer(self.tokenizer, row[self.prompt_length:].tolist())[1] for row in input_ids]
        return torch.tensor(ended, dtype=torch.bool, device=input_ids.device)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for name in ("base", "examples", "out"):
        p.add_argument(f"--{name}", type=Path, required=True)
    p.add_argument("--adapter", type=Path)
    local_model_args(p)
    args = p.parse_args()
    stops = Path(f"{args.out}.stops.jsonl")
    if args.out.exists() or stops.exists():
        p.error("Choose a new prediction path")
    rows = examples(args.examples)
    model, tokenizer = load_local(args.base, args.device, args.dtype)
    if args.adapter is not None:
        model = PeftModel.from_pretrained(model, args.adapter, local_files_only=True).to(args.device)
    model.eval()
    end_tokens = end_of_generation_tokens(tokenizer)
    # Keep the prediction schema stable. The scorer reads exact stopping reasons from the sidecar.
    with (args.out.open("x", encoding="utf-8") as output,
          stops.open("x", encoding="utf-8") as reasons, torch.inference_mode()):
        for row in rows:
            keys = {key: row[key] for key in ("document", "page", "form")}
            maximum = row["maxTokens"]
            if type(maximum) is not int or maximum < 1:
                raise ValueError(f"Invalid output token limit for {keys}")
            inputs = tokenizer(row["prompt"], add_special_tokens=False, return_tensors="pt").to(args.device)
            prompt_length = inputs.input_ids.shape[1]
            tokens = model.generate(
                **inputs, do_sample=False, num_beams=1, max_new_tokens=maximum,
                eos_token_id=end_tokens, pad_token_id=end_tokens[0], logits_to_keep=1,
                stopping_criteria=StoppingCriteriaList([StopAtAnswerEnd(tokenizer, prompt_length)]),
            )[0, prompt_length:].tolist()
            ended_on_token = bool(tokens and tokens[-1] in end_tokens)
            if ended_on_token:
                tokens.pop()
            text, ended_on_object = bound_answer(tokenizer, tokens)
            if ended_on_object:
                reason = "end-of-answer"
            elif ended_on_token:
                reason = "end-of-text"
            elif len(tokens) == maximum:
                reason = "max-tokens"
            else:
                raise RuntimeError(f"Unexpected generation stop for {keys}")
            output.write(json.dumps({**keys, "text": text}, ensure_ascii=False) + "\n")
            reasons.write(json.dumps({**keys, "stopReason": reason}) + "\n")


if __name__ == "__main__":
    main()
