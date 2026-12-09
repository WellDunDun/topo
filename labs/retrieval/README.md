# Retrieval and Evaluation Lab

Rank the same eight passages with BM25, cosine similarity, and reciprocal rank fusion. The 11 authored questions include eight with a labeled supporting passage and three that the corpus cannot answer. The browser computes the rankings directly with pinned BGE embeddings for the preset questions. A deterministic reader takes the first result's answer line when it clears the similarity threshold. That keeps the reader fixed across the three ranking methods.

Use the top-k evidence hit rate and mean reciprocal rank to check the retriever. Correct answers and correct abstentions measure the reader on answerable and unanswerable questions respectively. Supported citations count answers that cite their question's labeled passage, divided by the answers attempted. The sample has one labeled passage per answerable question, so evidence hit rate equals recall at the selected cutoff for this fixture.

## Reproduce and check

```sh
# Re-run scoring with the committed vectors and export two actual traces.
bun labs/retrieval/check.ts /tmp/topo-retrieval-traces.json

# Replay the recorded failure and the stricter threshold in Inspect AI.
uv run labs/retrieval/inspect_regression.py /tmp/topo-retrieval-traces.json --log-dir /tmp/topo-inspect-logs

# Re-embed the fixture on CPU. The first run downloads the pinned BGE weights.
uv run labs/retrieval/embed.py --output /tmp/topo-retrieval-embeddings.json
```

The export-limit question deliberately resembles the documented upload-limit question. The semantic retriever finds the upload limit. At a similarity floor of `0.60` the reader cites it incorrectly. At `0.75` the reader abstains on that question and can also withhold other correct answers. The Inspect run replays both traces offline and should show one miss and one pass. Compare the full scorecard before adopting a global threshold.

The example corpus and evaluation code are original to Topo. The Haystack tutorial is further reading for a cross-encoder reranker. The BGE model card documents the embedding settings and license. [Haystack hybrid retrieval tutorial](https://haystack.deepset.ai/tutorials/33_hybrid_retrieval) · [Inspect AI](https://inspect.aisi.org.uk/tutorial.html) · [Pinned BGE model card](https://huggingface.co/BAAI/bge-small-en-v1.5/tree/5c38ec7c405ec4b44b94cc5a9bb96e735b38267a)
