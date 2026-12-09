# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "torch==2.15.0", "transformers==5.12.1", "safetensors==0.8.0",
#   "tokenizers==0.22.2", "huggingface-hub==1.33.0",
# ]
# ///

"""Score and continue the same prompts at two immutable Olmicro revisions."""

import argparse
import hashlib
import json
import platform
import tempfile
import time
from pathlib import Path
from urllib.request import urlopen

import torch
import transformers
from safetensors.torch import load
from tokenizers import Tokenizer
from transformers import AutoConfig, AutoModelForCausalLM

MODEL = "allenai/olmicro-275m-base"
REVISIONS = (
    ("100k pretraining steps", "91d4dcc3bbdb4604bb1e2af21a4877f06f3743a6",
     "b86516e338d8020d88cca9f945603621641ad8030ebdcc47abbf3d7ff70198d7"),
    ("Released base model", "04437a6ce781aa9fbd3063f74d372cf7e1999c06",
     "bb77306893c698ce69e17d66c6eb855da8766147bf6ecff74f2b5afdbe31ff9d"),
)
CODE_DIGESTS = {
    "configuration_olmicro.py": "c02d1b5b3c9981464e3e35fe146f297cbf43be3c5406fa7858d645e648bac966",
    "modeling_olmicro.py": "52ca5783cbb2e2d0889dc0b09ab3629d83df81fb70b0f0da3d207f28112a06b1",
    "tokenizer.json": "18e309ad7f9c60037eaf26aca401a96128187cad2bdfa01a508dca7526bf6300",
}
NEW_TOKENS = 16


def fetch(revision, name):
    with urlopen(f"https://huggingface.co/{MODEL}/resolve/{revision}/{name}", timeout=120) as response:
        return response.read()


def verify(data, expected, name):
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"SHA-256 mismatch for {name}")
    return data


@torch.inference_mode()
def run_checkpoint(label, revision, weights_digest, cases):
    print(f"Loading {label} ({revision[:12]})", flush=True)
    with tempfile.TemporaryDirectory(prefix="topo-olmicro-") as temporary:
        directory = Path(temporary)
        for name in (*CODE_DIGESTS, "config.json"):
            data = fetch(revision, name)
            if name in CODE_DIGESTS:
                verify(data, CODE_DIGESTS[name], name)
            (directory / name).write_bytes(data)

        # The model card points to the two pinned, checksum-verified architecture files.
        config = AutoConfig.from_pretrained(directory, trust_remote_code=True, local_files_only=True)
        tokenizer = Tokenizer.from_file(str(directory / "tokenizer.json"))
        model = AutoModelForCausalLM.from_config(config, trust_remote_code=True, attn_implementation="eager")
        weights = load(verify(fetch(revision, "model.safetensors"), weights_digest, "model.safetensors"))
        keys = model.load_state_dict(weights, strict=False)
        if keys.missing_keys or any(not key.startswith("mtp.") for key in keys.unexpected_keys):
            raise ValueError(f"Checkpoint does not match the model: {keys}")
        del weights
        model.eval()

        start = time.perf_counter()
        outputs = []
        for case in cases:
            prompt_ids = tokenizer.encode(case["prompt"], add_special_tokens=False).ids
            joined_ids = tokenizer.encode(case["prompt"] + case["reference"], add_special_tokens=False).ids
            if not prompt_ids or joined_ids[:len(prompt_ids)] != prompt_ids or len(joined_ids) <= len(prompt_ids):
                raise ValueError(f"Reference does not begin on a token boundary: {case['id']}")

            targets = torch.tensor(joined_ids[len(prompt_ids):])
            logits = model(torch.tensor([joined_ids[:-1]]), use_cache=False).logits[0, len(prompt_ids) - 1:]
            nll = torch.nn.functional.cross_entropy(logits, targets, reduction="sum").item()
            inputs = torch.tensor([prompt_ids])
            sequence = model.generate(
                inputs, attention_mask=torch.ones_like(inputs), do_sample=False, use_cache=False,
                max_new_tokens=NEW_TOKENS, pad_token_id=config.pad_token_id, eos_token_id=config.eos_token_id,
            )[0, len(prompt_ids):]
            outputs.append({
                "id": case["id"], "continuation": tokenizer.decode(sequence.tolist(), skip_special_tokens=True),
                "referenceTokens": len(targets), "negativeLogLikelihood": nll,
            })
        seconds = time.perf_counter() - start
        print(f"Scored {len(outputs)} prompts in {seconds:.2f} seconds", flush=True)
        return {"label": label, "revision": revision, "weightSha256": weights_digest, "seconds": seconds, "outputs": outputs}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    torch.set_num_threads(4)
    cases = json.loads(Path(__file__).with_name("prompts.json").read_text())
    result = {
        "model": MODEL, "tokenizerSha256": CODE_DIGESTS["tokenizer.json"], "maxNewTokens": NEW_TOKENS,
        "decoding": "greedy", "device": "CPU", "dtype": "float32", "threads": torch.get_num_threads(),
        "platform": platform.platform(), "torch": torch.__version__, "transformers": transformers.__version__,
        "checkpoints": [run_checkpoint(*revision, cases) for revision in REVISIONS],
        "cases": cases,
    }
    output = json.dumps(result, indent="\t", allow_nan=False) + "\n"
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=args.output.parent, delete=False) as temporary:
        temporary.write(output)
    Path(temporary.name).replace(args.output)


if __name__ == "__main__":
    main()
