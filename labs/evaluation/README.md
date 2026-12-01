# Evaluation Lab

Compare the prompted Qwen checkpoint with its LoRA adapter on the same 24 held-out support tickets. The player has a narrated walkthrough and a scorecard. The saved outputs are enough to run the evaluation on a CPU, with no model download or account.

## Score the saved outputs

From the repository root, run the scorer with [Bun](https://bun.sh/).

```sh
bun labs/evaluation/check.ts
```

Start with ticket 1. Both versions predict `billing`, and only the adapter returns raw JSON. Next compare ticket 18. The prompted model's fenced answer predicts `needs_review`. The adapter predicts `access` and misses the delivery request. Decide how many misses on the review cases your application could tolerate before you pick a model.

| Metric | Prompted checkpoint | With LoRA |
| --- | ---: | ---: |
| Valid JSON schema | 0/24 | 24/24 |
| Correct route, strict | 0/24 | 17/24 |
| Correct after removing one code fence | 12/24 | 17/24 |
| Review cases caught after removing one code fence | 4/12 | 5/12 |

Strict scoring counts malformed responses as misses. The diagnostic removes at most one surrounding Markdown fence and still requires a JSON object with exactly one `route` key and an allowed value. The 24 fictional tickets are a teaching sample.

## Reproduce the training run

Install [uv](https://docs.astral.sh/uv/getting-started/installation/). The lockfile pins the Python environment, and the script pins the checkpoint revision. The first run downloads the public model weights. The output directory must be new.

```sh
uv run --locked --script labs/evaluation/train.py --output .authoring/ticket-routing-run
bun labs/evaluation/check.ts .authoring/ticket-routing-run/results.json
```

The script selects CUDA, Apple Metal, or CPU based on availability. Pass `--device mps` to reproduce the tested backend. It saves `results.json` and the LoRA adapter in the output directory. The published run used Python 3.12.11 on Apple Metal on December 1, 2026. The 64 optimizer steps took 16 seconds on that Mac, excluding model loading and generation. The CUDA and CPU training paths still need an end-to-end run.

The prompt and all three splits are in [`data.json`](data.json). Four phrasings of each of 32 training tickets yield 128 training rows. The eight development tickets are used for loss checks. The script masks prompt and padding tokens in the loss, then generates once with the starting checkpoint and once with LoRA using the same token limit and greedy decoding. Consult [`results.json`](results.json) for the package versions, model revision, development losses and raw outputs. Keep the test split fixed when comparing runs. Use new test tickets to measure changes you make after inspecting this set. [Qwen model card](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct) · [PEFT LoRA reference](https://huggingface.co/docs/peft/package_reference/lora)
