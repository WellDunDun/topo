import { describe, expect, it } from "vitest"
import worker from "./worker"

describe("former Topo hostname", () => {
	it.each([
		"/",
		"/chapters/smol-welcome-to-the-fine-tuning-course?section=welcome-to-the-fine-tuning-course-02",
		"//example.com/lesson?section=01",
	])("redirects %s to the same URL on Topo", async (path) => {
		const response = await worker.fetch(new Request(`https://fine-tune-along.danielpetro.dev${path}`), {})

		expect(response.status).toBe(308)
		expect(response.headers.get("location")).toBe(`https://topo.danielpetro.dev${path}`)
	})

	it("still serves course assets for tabs open on the former hostname", async () => {
		const request = new Request("https://fine-tune-along.danielpetro.dev/content/manifest.json")
		const response = await worker.fetch(request, { ASSETS: { fetch: async () => Response.json({ chapters: [] }) } })

		expect(response.status).toBe(200)
		expect(await response.json()).toEqual({ chapters: [] })
	})
})
