import { orders, refunds, test } from "./tools.json"

type Call = { tool: "lookup_order"; id: string } | { tool: "refund_status"; id: string } | { tool: "needs_review" }

function readCall(value: unknown): Call | null {
	if (
		!value ||
		typeof value !== "object" ||
		Object.keys(value).length !== 2 ||
		!("tool" in value) ||
		!("arguments" in value)
	)
		return null
	const args = value.arguments
	if (!args || typeof args !== "object" || Array.isArray(args)) return null
	const count = Object.keys(args).length
	if (value.tool === "needs_review" && count === 0) return { tool: value.tool }
	if (count !== 1) return null
	if (
		value.tool === "lookup_order" &&
		"order_id" in args &&
		typeof args.order_id === "string" &&
		/^O-\d+$/.test(args.order_id)
	) {
		return { tool: value.tool, id: args.order_id }
	}
	if (
		value.tool === "refund_status" &&
		"refund_id" in args &&
		typeof args.refund_id === "string" &&
		/^R-\d+$/.test(args.refund_id)
	) {
		return { tool: value.tool, id: args.refund_id }
	}
	return null
}

function parseCall(raw: string) {
	const text = raw.trim()
	const fence = /^```(?:json)?\s*\n([\s\S]*?)\n```$/i.exec(text)
	try {
		return readCall(JSON.parse(fence?.[1] ?? text))
	} catch {
		return null
	}
}

const orderRecords = new Map(Object.entries(orders))
const refundRecords = new Map(Object.entries(refunds))

function run(call: Call | null) {
	if (!call) return { ok: false, message: "Invalid call. No tool ran." }
	if (call.tool === "needs_review") return { ok: true, message: "Sent to review." }
	const status = (call.tool === "lookup_order" ? orderRecords : refundRecords).get(call.id)
	return status ? { ok: true, message: `${call.id} · ${status}` } : { ok: false, message: `No record for ${call.id}.` }
}

export function scoreToolCall(raw: string, expected: unknown) {
	const target = readCall(expected)
	if (!target) throw new Error("Invalid tool-call fixture")
	const actual = parseCall(raw)
	const tool = actual?.tool === target.tool
	const argumentsMatch = tool && ("id" in target ? actual && "id" in actual && actual.id === target.id : true)
	const outcome = run(actual)
	return {
		raw,
		tool,
		argumentsMatch: Boolean(argumentsMatch),
		outcome: Boolean(argumentsMatch && outcome.ok),
		message: outcome.message,
	}
}

export function scoreToolCases(predictions: unknown) {
	if (!Array.isArray(predictions) || predictions.length !== test.length) {
		throw new Error("Expected an output pair for every held-out tool case")
	}
	return test.map((item, index) => {
		const pair: unknown = predictions[index]
		if (
			!pair ||
			typeof pair !== "object" ||
			!("id" in pair) ||
			pair.id !== item.id ||
			!("baseline" in pair) ||
			typeof pair.baseline !== "string" ||
			!("tuned" in pair) ||
			typeof pair.tuned !== "string"
		) {
			throw new Error(`Expected raw baseline and tuned outputs for ${item.id}`)
		}
		return {
			...item,
			baseline: scoreToolCall(pair.baseline, item.expected),
			tuned: scoreToolCall(pair.tuned, item.expected),
		}
	})
}
