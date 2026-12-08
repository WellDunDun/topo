# Training Agents source and narration

This directory pins the released English lessons of Hugging Face's [Training Agents course](https://github.com/huggingface/training-agents-course), by Sergio Paniego and Ben Burtenshaw. The source files under `units/en/` are an unmodified snapshot at [REVISION](REVISION). The upstream terms are in [LICENSE](LICENSE).

The snapshot contains units 0 through 2. Topo presents the prose as narrated lessons and the fenced examples in its code panel. External figures, interactive quizzes, and exercises link to Hugging Face. The exercises run through [Hugging Face Jobs](https://huggingface.co/docs/hub/jobs).

## Regenerate the import

From the repository root, run these commands with Bun, uv, and FFmpeg installed.

```sh
uv run scripts/smol-course/import.py training-agents
bun scripts/smol-course/narration.ts training-agents
bun run build
```

The audio uses the `af_heart` voice from [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M). The narration script writes audio under `assets/audio/training-agents-*/` and word timings under `public/content/training-agents-*/`.
