import type { SectionNote } from "@/lib/tooling/types"

const evaluationLab = { label: "Open the Evaluation Lab", url: "/chapters/smol-evaluation-lab" }
const dpoCompatibility: SectionNote = {
	title: "Updated preference-tuning exercise",
	body: "The pinned recipe uses TRL 1.19 and starts from the adapter you saved in the text SFT exercise. It compares outputs on the same held-out tickets after DPO. The original lesson records the course-era cloud setup.",
	links: [
		{ label: "TRL 1.19 DPO configuration", url: "https://huggingface.co/docs/trl/v1.19.0/dpo_trainer#trl.DPOConfig" },
	],
}

const benchmarkCompatibility: SectionNote = {
	title: "Score your saved model outputs",
	body: "The command scores the saved outputs on the Evaluation Lab’s held-out tickets. The recorded lesson describes the original cohort benchmark and leaderboard.",
	links: [evaluationLab],
}

const visionRecipe: SectionNote = {
	title: "Updated vision exercise",
	body: "The pinned recipe uses the 256 million parameter SmolVLM2 and synthetic bar charts. Its SFT configuration keeps max_length set to None so the processor can keep the image tokens. It saves each held-out chart and paired outputs from the original model and the reloaded adapter.",
	links: [
		{
			label: "Current vision trainer",
			url: "https://huggingface.co/docs/trl/v1.19.0/sft_trainer#training-vision-language-models",
		},
	],
}

export const smolNotes: Readonly<Partial<Record<string, SectionNote>>> = {
	"welcome-to-the-fine-tuning-course-01": {
		title: "About this edition",
		body: "The narration follows Hugging Face’s smol-course v2, released in September 2025. The dates, submissions and certificates described here belong to the original cohort. Chapters four and five add hands-on evaluation and tool calling.",
		links: [evaluationLab, { label: "Open the Tool Calling Lab", url: "/chapters/smol-tool-calling-lab" }],
	},
	"practical-exercises-01": {
		title: "Updated SFT exercise",
		body: "Run the locked recipe from the project checkout. It uses a half-billion parameter Qwen checkpoint, saves a LoRA adapter, and checks it on the Evaluation Lab’s held-out tickets. The recorded lesson walks through the original SmolLM3 experiment.",
		links: [
			evaluationLab,
			{ label: "Current SFT trainer", url: "https://huggingface.co/docs/trl/v1.19.0/sft_trainer" },
		],
	},
	"submit-your-final-project-02": benchmarkCompatibility,
	"direct-preference-optimization-dpo-04": dpoCompatibility,
	"advanced-dpo-techniques-01": dpoCompatibility,
	"advanced-dpo-techniques-06": dpoCompatibility,
	"advanced-dpo-techniques-07": dpoCompatibility,
	"advanced-dpo-techniques-08": dpoCompatibility,
	"dpo-hands-on-implementation-02": dpoCompatibility,
	"dpo-hands-on-implementation-03": benchmarkCompatibility,
	"hands-on-fine-tuning-vlms-01": visionRecipe,
	"hands-on-fine-tuning-vlms-19": visionRecipe,
	"hands-on-fine-tuning-vlms-20": visionRecipe,
}
