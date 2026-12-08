import { chapter, group, section } from "@/lib/content"
import type { SectionDef } from "@/lib/content/dsl"

type SectionData = Omit<SectionDef, "id">

export interface ImportedChapterData {
	readonly id: string
	readonly title: string
	readonly description?: string
	readonly order: number
	readonly comingSoon: boolean
	readonly groups: ReadonlyArray<{
		readonly id: string
		readonly title: string
		readonly sections: ReadonlyArray<SectionData & { readonly id: string }>
	}>
}

export function importedChapter(
	{ id, title, description, order, comingSoon, groups }: ImportedChapterData,
	adaptSection: (id: string, data: SectionData) => SectionData = (_, data) => data,
) {
	return chapter(
		id,
		title,
		groups.map((lesson) =>
			group(
				lesson.id,
				lesson.title,
				lesson.sections.map(({ id, ...data }) => section(id, adaptSection(id, data))),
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
