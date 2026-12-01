import { readFileSync } from "node:fs"
import { scoreTickets, summarize } from "../evaluation/score"
import { scoreToolCases } from "./score-tools"

const path = process.argv[2]
if (!path) throw new Error("Usage: bun labs/post-training/check.ts PATH/results.json")

const run: unknown = JSON.parse(readFileSync(path, "utf-8"))
if (!run || typeof run !== "object" || !("track" in run) || !("predictions" in run)) {
	throw new Error("Expected a results.json from run.py")
}

if (run.track === "sft" || run.track === "dpo") {
	console.table(summarize(scoreTickets(run.predictions)))
} else if (run.track === "tools") {
	const cases = scoreToolCases(run.predictions)
	console.table(
		(["baseline", "tuned"] as const).map((variant) => ({
			variant,
			total: cases.length,
			tool: cases.filter((item) => item[variant].tool).length,
			arguments: cases.filter((item) => item[variant].argumentsMatch).length,
			outcome: cases.filter((item) => item[variant].outcome).length,
		})),
	)
} else if (run.track === "vision") {
	if (!Array.isArray(run.predictions) || run.predictions.length === 0)
		throw new Error("Expected held-out chart outputs")
	const cases = run.predictions.map((item: unknown) => {
		if (
			!item ||
			typeof item !== "object" ||
			!("baseline" in item) ||
			typeof item.baseline !== "string" ||
			!("tuned" in item) ||
			typeof item.tuned !== "string" ||
			!("expected" in item) ||
			(item.expected !== "blue" && item.expected !== "orange")
		) {
			throw new Error("Expected a baseline output, a tuned output, and the taller bar’s color for each chart")
		}
		return { baseline: item.baseline, tuned: item.tuned, expected: item.expected }
	})
	console.table(
		(["baseline", "tuned"] as const).map((variant) => ({
			variant,
			total: cases.length,
			correct: cases.filter((item) => item[variant].trim().toLowerCase() === item.expected).length,
		})),
	)
} else {
	throw new Error("Expected a result from the SFT, DPO, vision, or tool-calling recipe")
}
