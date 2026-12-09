import { type ImportedChapterData, importedChapter } from "./imported-course"
import { checkpointLab, evaluationLab, retrievalLab, toolCallingLab } from "./topo-labs"

const labsBySection: Readonly<Record<string, readonly (typeof evaluationLab)[] | undefined>> = {
	"evaluating-agents-01": [evaluationLab, retrievalLab],
	"anatomy-of-an-agent-trace-01": [toolCallingLab],
	"evaluate-against-the-baseline-01": [checkpointLab],
}

export function trainingAgentsChapter(data: ImportedChapterData) {
	return importedChapter(data, (id, section) => {
		const labs = labsBySection[id]
		return labs ? { ...section, resources: [...(section.resources ?? []), ...labs] } : section
	})
}
