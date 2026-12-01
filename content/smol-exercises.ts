import type { SectionDef } from "@/lib/content/dsl"

const repo = "https://github.com/WellDunDun/fine-tune-along/tree/main/labs/post-training"
const resources = {
	sft: { label: "Run the pinned SFT recipe", url: `${repo}#1-supervised-fine-tuning` },
	dpo: { label: "Run the pinned DPO recipe", url: `${repo}#2-preference-tuning` },
	vision: { label: "Run the pinned vision recipe", url: `${repo}#3-vision-fine-tuning` },
	tools: { label: "Open the Tool Calling Lab", url: "/chapters/smol-tool-calling-lab" },
}

const sft = "uv run --locked --script labs/post-training/run.py sft --output .authoring/recipe-sft"
const dpo = [
	"uv run --locked --script labs/post-training/run.py dpo \\",
	"  --sft-adapter .authoring/recipe-sft/adapter --output .authoring/recipe-dpo",
].join("\n")
const vision = "uv run --locked --script labs/post-training/run.py vision --output .authoring/recipe-vision"

interface ExercisePatch {
	readonly resource?: (typeof resources)[keyof typeof resources]
	readonly replaceColab?: boolean
	readonly edits?: readonly (readonly [old: string, replacement: string])[]
	readonly command?: string
}

const patches: Readonly<Partial<Record<string, ExercisePatch>>> = {
	"chat-templates-01": { resource: resources.tools },
	"practical-exercises-01": { resource: resources.sft, replaceColab: true, command: sft },
	"practical-exercises-22": {
		resource: resources.sft,
		edits: [
			[", DataCollatorForCompletionOnlyLM", ""],
			[
				'import wandb  # Optional: for experiment tracking\n\n# Initialize Weights & Biases (optional)\n# wandb.init(project="smollm3-finetuning")\n',
				"",
			],
		],
	},
	"practical-exercises-26": {
		edits: [
			["group_by_length=True", 'train_sampling_strategy="group_by_length"'],
			['report_to=["trackio"],  # Use trackio for experiment tracking', 'report_to="none",'],
		],
	},
	"practical-exercises-29": {
		edits: [["args=config,", "args=training_config,\n    processing_class=tokenizer,"]],
	},
	"practical-exercises-33": {
		edits: [
			["group_by_length: true", "train_sampling_strategy: group_by_length"],
			[
				"eval_steps: 250\nsave_steps: 500\neval_strategy: steps\nload_best_model_at_end: true\nmetric_for_best_model: eval_loss",
				"save_steps: 500\neval_strategy: 'no'",
			],
		],
	},
	"submit-your-final-project-02": {
		resource: resources.sft,
		command: "bun labs/evaluation/check.ts .authoring/recipe-sft/results.json",
	},
	"direct-preference-optimization-dpo-04": {
		resource: resources.dpo,
		edits: [["    max_prompt_length=512,       # Maximum prompt length\n", ""]],
	},
	"advanced-dpo-techniques-01": { resource: resources.dpo, replaceColab: true, command: `${sft}\n\n${dpo}` },
	"advanced-dpo-techniques-05": {
		resource: resources.dpo,
		edits: [
			["# Load SmolLM3-3B-Instruct model", "# Load SmolLM3-3B"],
			["HuggingFaceTB/SmolLM3-3B-Instruct", "HuggingFaceTB/SmolLM3-3B"],
		],
	},
	"advanced-dpo-techniques-06": { resource: resources.dpo, command: dpo },
	"advanced-dpo-techniques-07": { resource: resources.dpo, command: dpo },
	"advanced-dpo-techniques-08": { resource: resources.dpo, command: dpo },
	"dpo-hands-on-implementation-02": { resource: resources.dpo, command: dpo },
	"dpo-hands-on-implementation-03": {
		resource: resources.dpo,
		command: "bun labs/evaluation/check.ts .authoring/recipe-dpo/results.json",
	},
	"fine-tuning-vlms-02": {
		resource: resources.vision,
		edits: [
			[
				"from trl import SFTTrainer\n\ntraining_args = SFTTrainer(",
				"from trl import SFTConfig\n\ntraining_args = SFTConfig(\n   max_length=None,",
			],
		],
	},
	"hands-on-fine-tuning-vlms-01": { resource: resources.vision, replaceColab: true, command: vision },
	"hands-on-fine-tuning-vlms-19": { resource: resources.vision, command: vision },
	"hands-on-fine-tuning-vlms-20": { resource: resources.vision, command: vision },
}

export function repairSmolExercise(id: string, data: Omit<SectionDef, "id">): Omit<SectionDef, "id"> {
	const patch = patches[id]
	if (!patch) return data
	let code = data.code
	for (const [old, replacement] of patch.edits ?? []) {
		if (typeof code !== "string" || !code.includes(old)) throw new Error(`Outdated exercise patch for ${id}`)
		code = code.replace(old, replacement)
	}
	const links = data.resources?.filter(({ label }) => !patch.replaceColab || label !== "Google Colab") ?? []
	return {
		...data,
		...(code !== undefined && { code }),
		...(patch.command && { code: patch.command, codeLanguage: "shellscript" }),
		...(patch.resource && { resources: [patch.resource, ...links] }),
	}
}
