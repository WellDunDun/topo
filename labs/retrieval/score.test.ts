import { describe, expect, it } from "vitest"
import { cases } from "./corpus.json"
import { evaluate, summarize } from "./score"

function question(id: string) {
	const studyCase = cases.find((entry) => entry.id === id)
	if (!studyCase) throw new Error(`Missing fixture ${id}`)
	return studyCase
}

describe("retrieval lab", () => {
	it("distinguishes finding the evidence from citing the right source", () => {
		const studyCase = question("earlier-drafts")
		expect(evaluate(studyCase, "keyword", 3, 0.6)).toMatchObject({
			relevantRank: 2,
			correct: false,
			supported: false,
		})
		expect(evaluate(studyCase, "hybrid", 3, 0.6)).toMatchObject({
			relevantRank: 1,
			correct: true,
			supported: true,
		})
	})

	it("records a quoted upload limit as unsupported and gives credit for abstaining", () => {
		const studyCase = question("export-limit")
		expect(evaluate(studyCase, "semantic", 3, 0.6)).toMatchObject({
			answer: { id: "import-limit" },
			correct: false,
			supported: false,
		})
		expect(evaluate(studyCase, "semantic", 3, 0.75)).toMatchObject({ answer: null, correct: true })
		expect(summarize("semantic", 3, 0.75)).toMatchObject({ evidence: 8, abstained: 3, unanswerable: 3 })
	})
})
