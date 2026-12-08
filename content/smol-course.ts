import { type ImportedChapterData, importedChapter } from "./imported-course"
import { repairSmolExercise } from "./smol-exercises"
import { smolNotes } from "./smol-notes"
import { evaluationLab } from "./topo-labs"

export function smolChapter(data: ImportedChapterData) {
	return importedChapter(data, (id, section) => {
		const note = smolNotes[id]
		const repaired = repairSmolExercise(id, section)
		const lab = id === "practical-exercises-01" ? { resources: [...(repaired.resources ?? []), evaluationLab] } : {}
		return { ...repaired, ...lab, ...(note && { note }) }
	})
}
