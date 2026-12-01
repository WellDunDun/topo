import { describe, expect, it } from "vitest"
import { predictions } from "./results.json"
import { scoreTickets, summarize } from "./score"

describe("ticket routing scorecard", () => {
	it("scores the saved outputs without grading fenced JSON as valid", () => {
		const tickets = scoreTickets(predictions)
		expect(summarize(tickets)).toEqual([
			{ model: "baseline", valid: 0, correct: 0, unfencedCorrect: 12, reviewCorrect: 4 },
			{ model: "tuned", valid: 24, correct: 17, unfencedCorrect: 17, reviewCorrect: 5 },
		])
		expect(tickets[17].baseline.diagnosticCorrect).toBe(true)
		expect(tickets[17].tuned.correct).toBe(false)
	})

	it("rejects invalid routes, extra fields and prose around a fenced answer", () => {
		const altered = structuredClone(predictions)
		altered[0].baseline = 'Note\n```json\n{"route":"billing"}\n```'
		altered[0].tuned = '{"route":"billing","reason":"invoice"}'
		altered[1].tuned = '{"route":"login"}'
		const tickets = scoreTickets(altered)
		expect(tickets[0].baseline.diagnosticRoute).toBeNull()
		expect(tickets[0].tuned.route).toBeNull()
		expect(tickets[1].tuned.route).toBeNull()
	})

	it("requires aligned outputs for every held-out ticket", () => {
		expect(() => scoreTickets(predictions.slice(1))).toThrow("24 held-out tickets")
		expect(() => scoreTickets([...predictions].reverse())).toThrow("ticket-01")
	})
})
