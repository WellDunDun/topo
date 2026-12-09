import { useId, useState } from "react"
import { cases } from "../../../labs/retrieval/corpus.json"
import { evaluate, type Method, methods, summarize } from "../../../labs/retrieval/score"

const control = "border border-white/25 bg-black px-2 py-2 text-white"
const cell = "py-2 pr-3 align-top"

export function RetrievalLab() {
	const thresholdId = useId()
	const [current, setCurrent] = useState(cases[0])
	const [method, setMethod] = useState<Method>("keyword")
	const [cutoff, setCutoff] = useState(3)
	const [floor, setFloor] = useState(0.6)
	const [scored, setScored] = useState(false)
	const result = evaluate(current, method, cutoff, floor)

	return (
		<div className="mx-auto w-full max-w-2xl space-y-5 py-10 text-sm text-white/75">
			<label className="flex flex-col gap-1">
				<span>Test question</span>
				<select
					className={`${control} min-w-0 w-full`}
					value={current.id}
					onChange={({ currentTarget }) => setCurrent(cases.find(({ id }) => id === currentTarget.value) ?? cases[0])}
				>
					{cases.map(({ id, question }) => (
						<option key={id} value={id}>
							{question}
						</option>
					))}
				</select>
			</label>
			<div className="grid grid-cols-2 gap-3">
				<label className="flex min-w-0 flex-col gap-1">
					<span>Retriever</span>
					<select
						className={control}
						value={method}
						onChange={({ currentTarget }) =>
							setMethod(methods.find(({ id }) => id === currentTarget.value)?.id ?? "keyword")
						}
					>
						{methods.map(({ id, label }) => (
							<option key={id} value={id}>
								{label}
							</option>
						))}
					</select>
				</label>
				<label className="flex min-w-0 flex-col gap-1">
					<span>Evidence cutoff</span>
					<select
						className={control}
						value={cutoff}
						onChange={({ currentTarget }) => setCutoff(Number(currentTarget.value))}
					>
						{[1, 2, 3, 5].map((k) => (
							<option key={k} value={k}>
								Top {k}
							</option>
						))}
					</select>
				</label>
			</div>
			<div className="space-y-2">
				<label htmlFor={thresholdId}>
					Minimum answer similarity <output className="text-white">{floor.toFixed(2)}</output>
				</label>
				<input
					id={thresholdId}
					className="block w-full accent-[#c9a77c]"
					type="range"
					value={floor}
					min="0.3"
					max="0.9"
					step="0.01"
					onChange={({ currentTarget }) => setFloor(currentTarget.valueAsNumber)}
				/>
				<p>
					The reader quotes the answer from the first result if its cosine similarity meets this threshold. Otherwise it
					abstains.
				</p>
			</div>
			<div className="space-y-2 border-y border-white/15 py-3">
				<p>
					Expected <strong className="font-medium text-white">{current.expected?.answer ?? "Abstain"}</strong>
				</p>
				<p>
					Reader response <strong className="font-medium text-white">{result.answer?.answer ?? "Abstain"}</strong>
				</p>
				{result.answer && (
					<p>
						Cites {result.answer.title} · {result.supported ? "Supports the answer" : "Wrong source for this question"}
					</p>
				)}
			</div>
			<ol className="space-y-2">
				{result.results.map(({ document, similarity }, index) => (
					<li key={document.id} className="border border-white/15 p-3">
						<details>
							<summary className="cursor-pointer text-white">
								{index + 1}. {document.title}{" "}
								<span className="text-white/65">
									· {similarity.toFixed(2)} cosine
									{document.id === current.expected?.document ? " · Correct evidence" : ""}
								</span>
							</summary>
							<p className="pt-2">{document.text}</p>
						</details>
					</li>
				))}
			</ol>
			{result.results.length === 0 && <p>No matching passages.</p>}
			<input
				type="button"
				value={`Score all ${cases.length} questions`}
				className={`${control} cursor-pointer hover:bg-white/10`}
				onClick={() => setScored(true)}
			/>
			<div aria-live="polite">
				{scored && (
					<div className="overflow-x-auto">
						<table className="w-full border-collapse text-left">
							<caption className="pb-2 text-left font-semibold text-white">Retrieval evaluation results</caption>
							<thead>
								<tr className="border-b border-white/25">
									{[
										"Retriever",
										`Evidence in top ${cutoff}`,
										"Mean reciprocal rank",
										"Correct answers",
										"Supported citations",
										"Correct abstentions",
									].map((heading) => (
										<th key={heading} scope="col" className={cell}>
											{heading}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{methods.map(({ id, label }) => {
									const score = summarize(id, cutoff, floor)
									return (
										<tr key={id} className="border-b border-white/15">
											<th scope="row" className={`${cell} font-normal text-white`}>
												{label}
											</th>
											<td className={cell}>
												{score.evidence}/{score.answerable}
											</td>
											<td className={cell}>{score.mrr.toFixed(2)}</td>
											<td className={cell}>
												{score.correct}/{score.answerable}
											</td>
											<td className={cell}>
												{score.attempted ? `${score.supported}/${score.attempted}` : "No answers"}
											</td>
											<td className={cell}>
												{score.abstained}/{score.unanswerable}
											</td>
										</tr>
									)
								})}
							</tbody>
						</table>
					</div>
				)}
			</div>
		</div>
	)
}
