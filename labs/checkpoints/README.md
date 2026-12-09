# Checkpoint Comparison Lab

Compare a 100,000-step checkpoint and the released base checkpoint of the same 275M-parameter Olmicro model. Eight authored prompts use identical tokenization and decoding. The app displays the actual greedy continuations and computes token-weighted reference loss in nats per reference token from the saved outputs. A lower loss on this small set means that checkpoint assigned higher probability to the chosen reference tokens. The checkpoints span multiple training changes. This comparison cannot attribute a difference to any one change or estimate general model quality.

## Reproduce the CPU run

```sh
uv run labs/checkpoints/run.py --output /tmp/olmicro-checkpoint-results.json
```

The script uses CPU float32, four Torch threads, and at most 16 new tokens per prompt. It downloads roughly 550 MB per revision into memory, verifies the weight, architecture file, and tokenizer checksums, and writes results after both revisions finish. Olmicro's custom architecture is loaded from the pinned, checksum-verified files. The saved outputs include weights and tokenizer checksums, immutable revision IDs, software versions, and model execution time. The measurements exclude downloads and model loading.

On the recorded Mac run, eight prompts took 62.6 seconds for the earlier checkpoint and 64.4 seconds for the released checkpoint. Teacher-forced loss on the 22 scored reference tokens was 1.603 and 1.612 nats per token respectively. Read a few raw continuations alongside the aggregate before interpreting the small difference. [Raw run data](results.json) · [Olmicro release](https://allenai.org/blog/olmicro) · [Olmicro model card and license](https://huggingface.co/allenai/olmicro-275m-base)
