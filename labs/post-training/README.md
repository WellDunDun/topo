# Tested post-training exercises

Run these from the repository root with [uv](https://docs.astral.sh/uv/getting-started/installation/) and [Bun](https://bun.sh/). Each run needs a new output directory and a first download of a pinned public checkpoint. It saves a LoRA adapter, loads it again, and records the original and tuned model's raw outputs on held-out examples. The recipes use TRL 1.19.0 and Transformers 5.24.1. The lockfile pins the dependencies.

The full runs below use Apple Metal. All four recipes also passed one-step runs with `--cpu --steps 1` on the same Mac, including adapter reload and evaluation. The fixtures are small enough to explore how the score changes and where the model fails. Use a larger fresh test set for a deployment decision.

## Verified runs

Each run trained, saved a LoRA adapter, and loaded it again before writing the tuned outputs. The raw outputs include the exact model revision, seed, training step count, and backend.

| Run | Steps | Held-out score | Starting model | Reloaded adapter |
| --- | ---: | --- | ---: | ---: |
| [SFT](results/sft.json) | 48 | Correct route in strict JSON | 0/24 | 15/24 |
| [DPO](results/dpo.json) | 24 | Correct route in strict JSON | 15/24 | 16/24 |
| [Vision](results/vision.json) | 24 | Correct single-word color | 4/8 | 6/8 |
| [Tool calling](results/tools.json) | 56 | Correct tool result or review | 5/12 | 9/12 |

The SFT baseline got 12 of 24 routes right after removing surrounding Markdown fences. The strict score measures whether an application expecting bare JSON could consume the response. The DPO baseline is the saved SFT adapter.

## 1. Supervised fine-tuning

Train a LoRA adapter with `SFTTrainer` on the ticket-routing dataset from the Evaluation Lab. Records keep the prompt and completion in separate fields, and `completion_only_loss=True` masks the prompt. The saved adapter is the starting point for DPO.

```sh
uv run --locked --script labs/post-training/run.py sft --output .authoring/recipe-sft
bun labs/post-training/check.ts .authoring/recipe-sft/results.json
```

Try a held-out request that should go to review. Inspect whether the adapter changes the label, the response format, or both. [Current SFT API](https://huggingface.co/docs/trl/v1.19.0/sft_trainer)

## 2. Preference tuning

Run the SFT exercise first. DPO reuses its adapter. TRL and PEFT copy the adapter to a frozen reference, so the two versions start from the same policy. The training rows contain a prompt and two legal JSON answers with different routes. The score compares the SFT adapter to the result after DPO on the same held-out tickets.

```sh
uv run --locked --script labs/post-training/run.py dpo \
  --sft-adapter .authoring/recipe-sft/adapter --output .authoring/recipe-dpo
bun labs/post-training/check.ts .authoring/recipe-dpo/results.json
```

Preference tuning changes what the model favors. Inspect the outputs for individual regressions, even when training loss falls. [Current DPO API](https://huggingface.co/docs/trl/v1.19.0/dpo_trainer)

## 3. Vision fine-tuning

Use the 256M SmolVLM2 to read synthetic two-bar charts. The image travels with the chat prompt, and `SFTConfig(max_length=None)` avoids dropping image tokens. Each chart fits in one 512-pixel tile. The held-out charts change bar heights, positions, and background color. The scorer requires a single color word and compares it with the taller bar.

```sh
uv run --locked --script labs/post-training/run.py vision --output .authoring/recipe-vision
bun labs/post-training/check.ts .authoring/recipe-vision/results.json
```

Open the held-out images in `.authoring/recipe-vision/charts/` and match their filenames to the predictions in `results.json`. Compare easy and nearly tied bars. Check whether the change is in following the output format or reading the image. [SmolVLM2 model card](https://huggingface.co/HuggingFaceTB/SmolVLM2-256M-Video-Instruct) · [TRL vision training](https://huggingface.co/docs/trl/v1.19.0/sft_trainer#training-vision-language-models)

## 4. Tool calling

The model proposes a JSON call to a deliberately small interface. The player runs the proposals against fictional read-only lookups. The score checks the tool, the arguments, and the returned record, with a separate expected review outcome for requests the tools cannot handle. Training and held-out requests use disjoint identifiers.

```sh
uv run --locked --script labs/post-training/run.py tools --output .authoring/recipe-tools
bun labs/post-training/check.ts .authoring/recipe-tools/results.json
```

Choose a failed request from the lab and write a different training example that teaches the desired call. Set aside fresh test inputs before you rerun your experiment. [Data curation](https://huggingface.co/learn/llm-course/en/chapter10/1)

## Advanced electives

Work through distillation once you have a teacher model and a way to judge its outputs. Use the reinforcement-learning exercise when you can compute a reward from the actual task outcome. These Hugging Face lessons cover training from teacher traces, verifiable rewards, and tool use across multiple turns. [Post-training curriculum](https://huggingface.co/blog/huggingface/train-agents)
