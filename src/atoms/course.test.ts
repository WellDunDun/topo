import { describe, expect, it, vi } from "@effect/vitest"
import { Schema } from "effect"
import { AsyncResult, AtomRegistry } from "effect/reactivity"
import { ChapterId, ChapterMetadata } from "@/lib/tooling/types"
import { courseChaptersAtom, courseManifestLoadedAtom, fetchCourseManifestAtom, nextChapterAtom } from "./course"
import { narrationAtom } from "./narration"

describe("fetchCourseManifestAtom", () => {
	it("fetches, sorts, caches, and recovers on failure", async () => {
		const originalFetch = globalThis.fetch
		const registry = AtomRegistry.make()
		try {
			registry.set(courseChaptersAtom, null)
			expect(registry.get(courseManifestLoadedAtom)).toBe(false)

			// First attempt fails -> stays unloaded so retry works
			globalThis.fetch = vi.fn(async () => new Response(null, { status: 500 })) as typeof fetch
			await new Promise<void>((resolve) => {
				const unsub = registry.subscribe(fetchCourseManifestAtom, (result) => {
					if (AsyncResult.isSuccess(result) && !result.waiting) {
						unsub()
						resolve()
					}
				})
				registry.set(fetchCourseManifestAtom, undefined)
			})
			expect(registry.get(courseChaptersAtom)).toBeNull()
			expect(registry.get(courseManifestLoadedAtom)).toBe(false)

			// Second attempt succeeds -> sorted by order
			globalThis.fetch = vi.fn(
				async () =>
					new Response(
						JSON.stringify({
							chapters: [
								{ id: "basics", title: "Basics", order: 2 },
								{ id: "intro", title: "Intro", order: 1 },
							],
						}),
						{ status: 200, headers: { "Content-Type": "application/json" } },
					),
			) as typeof fetch

			await new Promise<void>((resolve) => {
				const unsub = registry.subscribe(fetchCourseManifestAtom, (result) => {
					if (AsyncResult.isSuccess(result) && !result.waiting) {
						unsub()
						resolve()
					}
				})
				registry.set(fetchCourseManifestAtom, undefined)
			})

			expect(registry.get(courseManifestLoadedAtom)).toBe(true)
			expect(registry.get(courseChaptersAtom)?.map((c) => c.id)).toEqual(["intro", "basics"])
		} finally {
			registry.set(courseChaptersAtom, null)
			registry.dispose()
			globalThis.fetch = originalFetch
		}
	})
})

describe("nextChapterAtom", () => {
	it("continues within the current course or shared labs", () => {
		const registry = AtomRegistry.make()
		try {
			const chapterId = Schema.decodeSync(ChapterId)
			const chapters = [
				["smol-welcome", "Welcome", 0],
				["training-agents-welcome", "Welcome", 0],
				["smol-evaluation-lab", "Evaluation Lab", 1],
				["smol-instruction-tuning", "Instruction Tuning", 1],
				["training-agents-foundations", "Foundations", 1],
				["smol-tool-calling-lab", "Tool Calling Lab", 2],
				["topo-lab-retrieval", "Retrieval and Evaluation Lab", 3],
				["topo-lab-checkpoints", "Checkpoint Comparison Lab", 4],
			] as const
			registry.set(
				courseChaptersAtom,
				chapters.map(([id, title, order]) => new ChapterMetadata({ id: chapterId(id), title, order })),
			)
			for (const [chapter, expected] of [
				["smol-welcome", "smol-instruction-tuning"],
				["smol-instruction-tuning", null],
				["training-agents-welcome", "training-agents-foundations"],
				["training-agents-foundations", null],
				["smol-evaluation-lab", "smol-tool-calling-lab"],
				["smol-tool-calling-lab", "topo-lab-retrieval"],
				["topo-lab-retrieval", "topo-lab-checkpoints"],
				["topo-lab-checkpoints", null],
			]) {
				registry.set(narrationAtom, { ...registry.get(narrationAtom), chapter })
				expect(registry.get(nextChapterAtom)?.id ?? null).toBe(expected)
			}
		} finally {
			registry.dispose()
		}
	})
})
