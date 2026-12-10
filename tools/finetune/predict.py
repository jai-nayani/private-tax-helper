"""T-MOB-05c: greedy text-only validation, with or without the trained adapter."""
import argparse
import json
from pathlib import Path

from model import examples, load_local, local_model_args, stop_token, torch
from peft import PeftModel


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
    stop = stop_token(tokenizer)
    # Keep the prediction schema stable. The scorer reads exact stopping reasons from the sidecar.
    with (args.out.open("x", encoding="utf-8") as output,
          stops.open("x", encoding="utf-8") as reasons, torch.inference_mode()):
        for row in rows:
            keys = {key: row[key] for key in ("document", "page", "form")}
            maximum = row["maxTokens"]
            if type(maximum) is not int or maximum < 1:
                raise ValueError(f"Invalid output token limit for {keys}")
            inputs = tokenizer(row["prompt"], add_special_tokens=False, return_tensors="pt").to(args.device)
            tokens = model.generate(
                **inputs, do_sample=False, num_beams=1, max_new_tokens=maximum,
                eos_token_id=stop, pad_token_id=stop, logits_to_keep=1,
            )[0, inputs.input_ids.shape[1]:].tolist()
            if tokens and tokens[-1] == stop:
                tokens.pop()
                reason = "end-of-text"
            elif len(tokens) == maximum:
                reason = "max-tokens"
            else:
                raise RuntimeError(f"Unexpected generation stop for {keys}")
            text = tokenizer.decode(tokens, skip_special_tokens=False, clean_up_tokenization_spaces=False)
            output.write(json.dumps({**keys, "text": text}, ensure_ascii=False) + "\n")
            reasons.write(json.dumps({**keys, "stopReason": reason}) + "\n")


if __name__ == "__main__":
    main()
