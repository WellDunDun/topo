import { writeFile } from "node:fs/promises"
import { cases } from "./corpus.json"
import { evaluate, methods, summarize } from "./score"

const outputPath = process.argv[2]
console.table(methods.map(({ id, label }) => ({ retriever: label, ...summarize(id, 3, 0.6) })))

if (outputPath) {
	const studyCase = cases.find(({ id }) => id === "export-limit")
	if (!studyCase || studyCase.expected !== null) throw new Error("The export limit regression must be unanswerable")
	const traces = [
		{ id: "baseline", threshold: 0.6 },
		{ id: "stricter-threshold", threshold: 0.75 },
	].map(({ id, threshold }) => {
		const { answer } = evaluate(studyCase, "semantic", 3, threshold)
		return {
			id,
			question: studyCase.question,
			threshold,
			answer: answer?.answer ?? null,
			citation: answer?.id ?? null,
		}
	})
	await writeFile(outputPath, `${JSON.stringify(traces, null, "\t")}\n`)
}
