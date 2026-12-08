import { type ImportedChapterData, importedChapter } from "./imported-course"
import { evaluationLab, toolCallingLab } from "./topo-labs"

const labsBySection: Readonly<Record<string, typeof evaluationLab | undefined>> = {
	"evaluating-agents-01": evaluationLab,
	"anatomy-of-an-agent-trace-01": toolCallingLab,
}

export function trainingAgentsChapter(data: ImportedChapterData) {
	return importedChapter(data, (id, section) => {
		const lab = labsBySection[id]
		return lab ? { ...section, resources: [...(section.resources ?? []), lab] } : section
	})
}
