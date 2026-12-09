export const CATALOG = {
	"smol-course": {
		title: "Fine-tuning foundations",
		description: "Chat templates, LoRA, DPO, and vision fine-tuning from Hugging Face's smol-course.",
		sourceLabel: "Hugging Face smol-course",
		sourceUrl: "https://github.com/huggingface/smol-course",
		readerUrl: "https://huggingface.co/learn/smol-course/unit0/1",
	},
	"training-agents": {
		title: "Training Agents",
		description: "Agent traces, tool calls, and evaluating and fine-tuning a coding agent.",
		sourceLabel: "Hugging Face Training Agents",
		sourceUrl: "https://github.com/huggingface/training-agents-course",
		readerUrl: "https://huggingface.co/learn/training-agents-course/unit0/introduction",
	},
	labs: {
		title: "Topo Labs",
		description: "Evaluate predictions, tool calls, retrieval, and model checkpoints in your browser.",
		sourceLabel: "Topo lab code",
		sourceUrl: "https://github.com/WellDunDun/topo/tree/main/labs",
		readerUrl: "https://github.com/WellDunDun/topo/tree/main/labs",
	},
} as const

export type CatalogId = keyof typeof CATALOG
export const DEFAULT_CATALOG_ID: CatalogId = "smol-course"

export function isCatalogId(value: unknown): value is CatalogId {
	return typeof value === "string" && Object.hasOwn(CATALOG, value)
}

export function catalogIdForChapter(id: string): CatalogId | undefined {
	if (id.startsWith("topo-lab-") || id === "smol-evaluation-lab" || id === "smol-tool-calling-lab") return "labs"
	if (id.startsWith("smol-")) return "smol-course"
	if (id.startsWith("training-agents-")) return "training-agents"
	return undefined
}

export function homeSearchForChapter(id: string): { course?: CatalogId } {
	const course = catalogIdForChapter(id)
	return course && course !== DEFAULT_CATALOG_ID ? { course } : {}
}
