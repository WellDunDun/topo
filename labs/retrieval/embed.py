# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["torch==2.15.0", "transformers==5.27.0"]
# ///

"""Encode the lab's own documents and questions with pinned BGE weights."""

import argparse
import json
from pathlib import Path

import torch
from transformers import AutoModel, AutoTokenizer

MODEL = "BAAI/bge-small-en-v1.5"
REVISION = "5c38ec7c405ec4b44b94cc5a9bb96e735b38267a"
INSTRUCTION = "Represent this sentence for searching relevant passages: "


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    torch.set_num_threads(4)
    corpus = json.loads(Path(__file__).with_name("corpus.json").read_text())
    tokenizer = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
    model = AutoModel.from_pretrained(MODEL, revision=REVISION).eval()
    passages = {doc["id"]: doc["title"] + "\n" + doc["text"] for doc in corpus["documents"]}
    queries = {case["id"]: INSTRUCTION + case["question"] for case in corpus["cases"]}

    def encode(texts):
        batch = tokenizer(list(texts.values()), padding=True, truncation=True, return_tensors="pt")
        with torch.inference_mode():
            vectors = torch.nn.functional.normalize(model(**batch).last_hidden_state[:, 0], dim=1)
        return dict(zip(texts, [[round(value, 7) for value in vector] for vector in vectors.tolist()], strict=True))

    results = {"model": MODEL, "revision": REVISION, "documents": encode(passages), "queries": encode(queries)}
    # Preserve readable diffs without writing one line per individual float.
    output = ['{', f'\t"model": {json.dumps(MODEL)},', f'\t"revision": {json.dumps(REVISION)},']
    for name in ("documents", "queries"):
        output.append(f'\t"{name}": {{')
        entries = [f'\t\t{json.dumps(key)}: {json.dumps(vector)}' for key, vector in results[name].items()]
        output.extend(line + ("," if index < len(entries) - 1 else "") for index, line in enumerate(entries))
        output.append("\t}," if name == "documents" else "\t}")
    args.output.write_text("\n".join([*output, "}", ""]))


if __name__ == "__main__":
    main()
