import { describe, expect, it } from "vitest"
import { scoreToolCall } from "./score-tools"

describe("tool calling scorecard", () => {
	const expected = { tool: "lookup_order", arguments: { order_id: "O-2301" } }

	it("checks the record identity after selecting the correct tool", () => {
		expect(scoreToolCall('{"tool":"lookup_order","arguments":{"order_id":"O-2302"}}', expected)).toMatchObject({
			tool: true,
			argumentsMatch: false,
			outcome: false,
			message: "O-2302 · Packing",
		})
	})

	it("rejects write actions and extra arguments before dispatch", () => {
		for (const call of [
			'{"tool":"cancel_order","arguments":{"order_id":"O-2301"}}',
			'{"tool":"lookup_order","arguments":{"order_id":"O-2301","action":"cancel"}}',
		]) {
			expect(scoreToolCall(call, expected)).toMatchObject({ outcome: false, message: "Invalid call. No tool ran." })
		}
	})

	it("compares calls after peeling one surrounding JSON fence", () => {
		expect(
			scoreToolCall('```json\n{"tool":"needs_review","arguments":{}}\n```', {
				tool: "needs_review",
				arguments: {},
			}),
		).toMatchObject({ tool: true, argumentsMatch: true, outcome: true, message: "Sent to review." })
	})
})
