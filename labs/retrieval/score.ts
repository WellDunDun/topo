import { cases, documents } from "./corpus.json"
import embeddings from "./embeddings.json"

export const methods = [
	{ id: "keyword", label: "Keyword (BM25)" },
	{ id: "semantic", label: "Semantic (BGE)" },
	{ id: "hybrid", label: "Hybrid (rank fusion)" },
] as const

export type Method = (typeof methods)[number]["id"]
type StudyCase = (typeof cases)[number]

const documentVectors: Readonly<Record<string, number[]>> = embeddings.documents
const queryVectors: Readonly<Record<string, number[]>> = embeddings.queries
const stopWords = new Set("a an and are can do from how i is it my of on the to when with you".split(" "))
const terms = (text: string) => (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((term) => !stopWords.has(term))

const index = documents.map((document) => {
	const tokens = terms(`${document.title} ${document.text}`)
	const counts = new Map<string, number>()
	for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1)
	return { document, counts, length: tokens.length }
})

const averageLength = index.reduce((sum, document) => sum + document.length, 0) / index.length

const dot = (left: number[], right: number[]) => left.reduce((sum, value, i) => sum + value * right[i], 0)

function bm25(query: Iterable<string>, document: (typeof index)[number]) {
	let score = 0
	const k1 = 1.2
	const b = 0.75
	for (const term of query) {
		const frequency = document.counts.get(term) ?? 0
		if (frequency === 0) continue
		const matching = index.filter(({ counts }) => counts.has(term)).length
		const inverseFrequency = Math.log1p((index.length - matching + 0.5) / (matching + 0.5))
		const normalizer = k1 * (1 - b + (b * document.length) / averageLength)
		score += (inverseFrequency * frequency * (k1 + 1)) / (frequency + normalizer)
	}
	return score
}

export function rank(studyCase: StudyCase, method: Method) {
	const queryTerms = new Set(terms(studyCase.question))
	const matches = index.map((entry) => ({
		document: entry.document,
		keywordScore: bm25(queryTerms, entry),
		similarity: dot(queryVectors[studyCase.id], documentVectors[entry.document.id]),
	}))
	const keyword = matches.filter(({ keywordScore }) => keywordScore > 0).sort((a, b) => b.keywordScore - a.keywordScore)
	const semantic = [...matches].sort((a, b) => b.similarity - a.similarity)
	if (method === "keyword") return keyword
	if (method === "semantic") return semantic

	// A document can earn a contribution from either ranking, regardless of score scale.
	const reciprocalRank = (position: number) => (position < 0 ? 0 : 1 / (60 + position + 1))
	const fusion = (match: (typeof matches)[number]) =>
		reciprocalRank(keyword.indexOf(match)) + reciprocalRank(semantic.indexOf(match))
	return matches.sort((a, b) => fusion(b) - fusion(a))
}

export function evaluate(studyCase: StudyCase, method: Method, cutoff: number, similarityFloor: number) {
	const results = rank(studyCase, method).slice(0, cutoff)
	const top = results[0]
	const answer = top && top.similarity >= similarityFloor ? top.document : null
	const relevantRank = results.findIndex(({ document }) => document.id === studyCase.expected?.document) + 1
	return {
		results,
		answer,
		relevantRank,
		correct: studyCase.expected ? answer?.answer === studyCase.expected.answer : answer === null,
		supported: answer !== null && answer.id === studyCase.expected?.document,
	}
}

export function summarize(method: Method, cutoff: number, similarityFloor: number) {
	const results = cases.map((studyCase) => ({
		expected: studyCase.expected,
		...evaluate(studyCase, method, cutoff, similarityFloor),
	}))
	const answerable = results.filter(({ expected }) => expected !== null)
	const unanswerable = results.filter(({ expected }) => expected === null)
	const attempted = results.filter(({ answer }) => answer !== null)
	return {
		evidence: answerable.filter(({ relevantRank }) => relevantRank > 0).length,
		mrr:
			answerable.reduce((sum, { relevantRank }) => sum + (relevantRank ? 1 / relevantRank : 0), 0) / answerable.length,
		answerable: answerable.length,
		correct: answerable.filter(({ correct }) => correct).length,
		supported: attempted.filter(({ supported }) => supported).length,
		attempted: attempted.length,
		abstained: unanswerable.filter(({ answer }) => answer === null).length,
		unanswerable: unanswerable.length,
	}
}
