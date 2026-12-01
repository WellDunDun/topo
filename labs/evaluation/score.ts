import { test } from "./data.json"

const routes = ["billing", "access", "delivery", "needs_review"]

function parseRoute(raw: string): string | null {
	try {
		const value: unknown = JSON.parse(raw)
		if (
			value !== null &&
			typeof value === "object" &&
			"route" in value &&
			Object.keys(value).length === 1 &&
			typeof value.route === "string" &&
			routes.includes(value.route)
		) {
			return value.route
		}
	} catch {
		// Invalid JSON is a failed response.
	}
	return null
}

function scoreOutput(raw: string, expected: string) {
	const route = parseRoute(raw)
	const unfenced = /^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/i.exec(raw.trim())
	const diagnosticRoute = route ?? (unfenced ? parseRoute(unfenced[1]) : null)
	return { raw, route, diagnosticRoute, correct: route === expected, diagnosticCorrect: diagnosticRoute === expected }
}

export function scoreTickets(predictions: unknown) {
	if (!Array.isArray(predictions) || predictions.length !== test.length) {
		throw new Error(`Expected one prediction pair for every one of the ${test.length} held-out tickets`)
	}
	return test.map((ticket, index) => {
		const pair: unknown = predictions[index]
		if (
			!pair ||
			typeof pair !== "object" ||
			!("id" in pair) ||
			pair.id !== ticket.id ||
			!("baseline" in pair) ||
			typeof pair.baseline !== "string" ||
			!("tuned" in pair) ||
			typeof pair.tuned !== "string"
		) {
			throw new Error(`Expected raw baseline and tuned outputs for ${ticket.id}`)
		}
		return {
			...ticket,
			baseline: scoreOutput(pair.baseline, ticket.expected),
			tuned: scoreOutput(pair.tuned, ticket.expected),
		}
	})
}

export function summarize(tickets: ReturnType<typeof scoreTickets>) {
	return (["baseline", "tuned"] as const).map((model) => ({
		model,
		valid: tickets.filter((ticket) => ticket[model].route !== null).length,
		correct: tickets.filter((ticket) => ticket[model].correct).length,
		unfencedCorrect: tickets.filter((ticket) => ticket[model].diagnosticCorrect).length,
		reviewCorrect: tickets.filter((ticket) => ticket.expected === "needs_review" && ticket[model].diagnosticCorrect)
			.length,
	}))
}
