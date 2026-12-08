# smol-course source and narration

The English v2 source under `units/en/` is an unmodified snapshot of Hugging Face's [smol-course](https://github.com/huggingface/smol-course/tree/b712705327d1204353a1209e991334d441b4de7e/units/en). The snapshot revision is in [REVISION](REVISION) and the upstream terms are in [LICENSE](LICENSE).

The import converts the original Markdown and MDX into Effect Institute chapter data. Prose becomes narrated sections and fenced blocks appear in the code panel. Tables become lists. Images, notebooks, and embeds open from resource links. The player also links back to each original lesson.

[Compatibility notes](../../content/smol-notes.ts) and [exercise corrections](../../content/smol-exercises.ts) are applied when the player builds its chapters. The source snapshot records the original code. The [Evaluation Lab](../../labs/evaluation/README.md) and [Tool Calling Lab](../../labs/post-training/README.md#4-tool-calling) are under Topo Labs, with links from relevant lessons.

The audio uses the `af_heart` voice from [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M). Its word timestamps drive transcript highlighting. The generator interpolates timings for words it cannot match. It skips emoji, code blocks, and link destinations when speaking. Emoji remain visible in the transcript.

## Regenerate the import

From the repository root, run these commands with Bun, uv, and FFmpeg installed. The narration step downloads Kokoro and its Python dependencies the first time. It reuses unchanged renders from `.authoring/smol-course/`.

```sh
uv run scripts/smol-course/import.py
bun scripts/smol-course/narration.ts
bun run build
```

Pass a chapter ID to `narration.ts` to render only that chapter. Source audio lives in `assets/audio/smol-*/` and the player reads the compiled files in `public/content/smol-*/`.
