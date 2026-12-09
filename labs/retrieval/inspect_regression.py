# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["inspect-ai==0.3.295"]
# ///

"""Replay the actual browser scorer's export-limit traces without a model API."""

import argparse
import json
from pathlib import Path

from inspect_ai import Task, eval
from inspect_ai.dataset import Sample
from inspect_ai.model import ModelOutput
from inspect_ai.scorer import CORRECT, INCORRECT, Score, accuracy, scorer
from inspect_ai.solver import solver

EXPECTED = {"answer": None, "citation": None}


@solver
def replay_trace():
    async def solve(state, generate):
        state.output = ModelOutput.from_content(model="mockllm/model", content=state.metadata["response"])
        return state

    return solve


@scorer(metrics=[accuracy()])
def check_abstention():
    async def score(state, target):
        response = state.output.completion
        passed = json.loads(response) == json.loads(target.text)
        return Score(
            value=CORRECT if passed else INCORRECT,
            answer=response,
            explanation="The corpus does not specify an export size limit. The reader should abstain without citing a source.",
        )

    return score


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("traces", type=Path)
    parser.add_argument("--log-dir", type=Path, required=True)
    args = parser.parse_args()
    traces = json.loads(args.traces.read_text())
    samples = [
        Sample(
            id=trace["id"], input=trace["question"], target=json.dumps(EXPECTED),
            metadata={"threshold": trace["threshold"], "response": json.dumps({"answer": trace["answer"], "citation": trace["citation"]})},
        )
        for trace in traces
    ]
    (log,) = eval(
        Task(dataset=samples, solver=replay_trace(), scorer=check_abstention()),
        model="mockllm/model", log_dir=str(args.log_dir),
    )
    if log.status != "success":
        raise SystemExit(f"Inspect evaluation ended with status {log.status}")


if __name__ == "__main__":
    main()
