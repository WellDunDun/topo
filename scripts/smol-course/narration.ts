import { constants } from "node:fs"
import { copyFile, mkdir } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import {
	estimateTimings,
	interpolateTimings,
	makeTimingsFile,
	mapAlignedToSource,
	type TimedWord,
} from "@/authoring/core/timings"
import { hash, parseTranscript } from "@/lib/content/compile"

const root = resolve(import.meta.dir, "../..")
const chapterFilter = process.argv[2]
const course =
	chapterFilter === "training-agents" || chapterFilter?.startsWith("training-agents-")
		? "training-agents"
		: chapterFilter === "topo-labs" || chapterFilter?.startsWith("topo-lab-")
			? "topo-labs"
			: "smol-course"
const scratch = join(root, ".authoring", course)
const voice = "kokoro-0.9.4-af-heart-v1"
const emoji = /\p{RGI_Emoji}|\p{Extended_Pictographic}[\ufe0e\ufe0f]?/gv
const contentPatterns = {
	"training-agents": "training-agents-*/data.json",
	"topo-labs": "topo-lab-*/data.json",
	"smol-course": "smol-*/data.json",
}
const chapterData = new Bun.Glob(contentPatterns[course])
const paths = Array.from(chapterData.scanSync({ cwd: join(root, "content") })).sort()
const jobs = []

function spokenWord(word: string): string {
	const plain = word.replace(emoji, "")
	return plain !== word && !/[\p{L}\p{N}]/u.test(plain) ? "" : plain
}

for (const path of paths) {
	const chapter: {
		id: string
		groups: { sections: { id: string; transcript: string }[] }[]
	} = await Bun.file(join(root, "content", path)).json()
	if (chapterFilter && chapterFilter !== course && chapter.id !== chapterFilter) continue

	for (const section of chapter.groups.flatMap(({ sections }) => sections)) {
		const phrases: { word: string }[][] = []
		let phrase: { word: string }[] = []
		let length = 0
		for (const word of parseTranscript(section.transcript).words) {
			if (phrase.length && (word.paragraphBreak || length + word.word.length > 240)) {
				phrases.push(phrase)
				phrase = []
				length = 0
			}
			phrase.push(word)
			length += word.word.length + 1
		}
		if (phrase.length) phrases.push(phrase)

		const spokenPhrases = phrases.map((words) =>
			words.map(({ word }, sourceIndex) => ({ word: spokenWord(word), sourceIndex })).filter(({ word }) => word),
		)
		const speech = spokenPhrases.map((words) => words.map(({ word }) => word).join(" "))
		const speechChanged = phrases.some((words, index) => words.map(({ word }) => word).join(" ") !== speech[index])
		const cacheKey = voice + section.transcript + (speechChanged ? JSON.stringify(speech) : "")
		const url = join(scratch, chapter.id, `${section.id}.${hash(cacheKey)}`)

		jobs.push({
			id: section.id,
			chapter: chapter.id,
			audioPath: `${url}.webm`,
			alignmentPath: `${url}.json`,
			sourcePhrases: phrases,
			spokenPhrases,
			phrases: speech,
		})
	}
}

if (!jobs.length) throw new Error(`No narrated sections matched ${chapterFilter ?? course}`)
await mkdir(scratch, { recursive: true })
const input = join(scratch, "jobs.json")
await Bun.write(input, JSON.stringify(jobs.map(({ sourcePhrases: _, spokenPhrases: __, ...job }) => job)))
const renderer = Bun.spawn(["uv", "run", join(import.meta.dir, "narrate.py"), input], {
	stdout: "inherit",
	stderr: "inherit",
})
if ((await renderer.exited) !== 0) throw new Error("Narration generation failed")

let directlyTimed = 0
let spokenWords = 0
for (const job of jobs) {
	const alignment: { start: number; end: number; words: TimedWord[] }[] = await Bun.file(job.alignmentPath).json()
	if (alignment.length !== job.sourcePhrases.length) throw new Error(`Timing phrase count differs for ${job.id}`)
	const spans = alignment.flatMap(({ start, end, words }, index) => {
		const phrase = job.spokenPhrases[index]
		const mapped = mapAlignedToSource(words, phrase)
		directlyTimed += mapped.length
		spokenWords += phrase.length
		const estimated = mapped.length === 0
		const timing = estimated ? estimateTimings(phrase, end - start) : interpolateTimings(mapped, phrase.length)
		const spokenTimings = timing.map((span) => ({
			start: Math.max(start, Math.min(end, span.start + (estimated ? start : 0))),
			end: Math.max(start, Math.min(end, span.end + (estimated ? start : 0))),
		}))
		let spokenIndex = 0
		return job.sourcePhrases[index].map((_, sourceIndex) => {
			if (phrase[spokenIndex]?.sourceIndex === sourceIndex) return spokenTimings[spokenIndex++]
			const point = spokenTimings[spokenIndex]?.start ?? end
			return { start: point, end: point }
		})
	})
	const words = job.sourcePhrases.flat()
	const audio = join(root, "assets", "audio", job.chapter, `${job.id}.webm`)
	const timing = join(root, "public", "content", job.chapter, `${job.id}.timings.json`)
	await mkdir(dirname(audio), { recursive: true })
	await copyFile(job.audioPath, audio, constants.COPYFILE_FICLONE)
	await Bun.write(timing, `${JSON.stringify(makeTimingsFile(words, spans, "generated"), null, "\t")}\n`, {
		createPath: true,
	})
}

console.log(
	`Wrote ${jobs.length} audio files and timing sidecars. Kokoro timestamps matched ${directlyTimed}/${spokenWords} spoken words.`,
)
