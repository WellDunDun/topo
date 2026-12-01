import { chapter, group, section } from "@/lib/content"
import type { SectionDef } from "@/lib/content/dsl"
import { repairSmolExercise } from "./smol-exercises"
import { smolNotes } from "./smol-notes"

interface SmolChapterData {
	readonly id: string
	readonly title: string
	readonly description?: string
	readonly order: number
	readonly comingSoon: boolean
	readonly groups: ReadonlyArray<{
		readonly id: string
		readonly title: string
		readonly sections: ReadonlyArray<Omit<SectionDef, "id"> & { readonly id: string }>
	}>
}

export function smolChapter({ id, title, description, order, comingSoon, groups }: SmolChapterData) {
	return chapter(
		id,
		title,
		groups.map((lesson) =>
			group(
				lesson.id,
				lesson.title,
				lesson.sections.map(({ id, ...data }) => {
					const note = smolNotes[id]
					return section(id, { ...repairSmolExercise(id, data), ...(note && { note }) })
				}),
			),
		),
		{
			order,
			comingSoon,
			...(description && { description }),
			...(comingSoon && { description: "Coming soon in the upstream course." }),
		},
	)
}
