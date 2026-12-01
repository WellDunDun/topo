import { useState } from "react"
import { predictions } from "../../../labs/post-training/results/tools.json"
import resultsUrl from "../../../labs/post-training/results/tools.json?url"
import { scoreToolCases } from "../../../labs/post-training/score-tools"
import { test as requests } from "../../../labs/post-training/tools.json"

const variants = [
	{ label: "Prompted baseline", key: "baseline" },
	{ label: "LoRA adapter", key: "tuned" },
] as const

const metrics = [
	["tool", "Correct tool or review"],
	["argumentsMatch", "Correct tool and arguments"],
	["outcome", "Correct result"],
] as const

export function ToolCallingLab() {
	const [index, setIndex] = useState(0)
	const [results, setResults] = useState<ReturnType<typeof scoreToolCases> | null>(null)
	const current = requests[index]
	const proposals = predictions[index]
	const selectedResult = results?.[index]
	return (
		<div className="mx-auto w-full max-w-xl space-y-5 py-10 text-sm text-white/75">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<label className="flex flex-col gap-1">
					Held-out request
					<select
						className="border border-white/25 bg-black px-3 py-2 text-white"
						value={index}
						onChange={(event) => {
							setIndex(Number(event.currentTarget.value))
							setResults(null)
						}}
					>
						{requests.map((item, position) => (
							<option key={item.id} value={position}>
								Request {position + 1}
							</option>
						))}
					</select>
				</label>
				<input
					type="button"
					value="Run both proposals"
					onClick={() => setResults(scoreToolCases(predictions))}
					className="cursor-pointer border border-white/35 bg-white/10 px-3 py-2 text-white hover:bg-white/20"
				/>
			</div>
			<p className="border-y border-white/15 py-3 text-white">{current.prompt}</p>
			<div className="grid gap-4 min-[1240px]:grid-cols-2">
				{variants.map(({ label, key }) => {
					const score = selectedResult?.[key]
					return (
						<section key={key} className="min-w-0 space-y-2">
							<h3 className="font-semibold text-white">{label}</h3>
							<pre className="whitespace-pre-wrap break-all border border-white/15 bg-white/5 p-2 font-mono text-xs text-white">
								{proposals[key] || "(empty output)"}
							</pre>
							{score && (
								<p>
									{score.outcome ? "Correct result" : "Failed case"} · {score.message}
								</p>
							)}
						</section>
					)
				})}
			</div>
			<div aria-live="polite">
				{results && (
					<>
						<p className="mb-4">
							Expected <code className="break-all text-white">{JSON.stringify(current.expected)}</code>
						</p>
						<table className="w-full border-collapse text-left">
							<caption className="pb-2 text-left font-semibold text-white">
								Results across {results.length} held-out requests
							</caption>
							<thead>
								<tr className="border-b border-white/25">
									<th scope="col" className="py-2">
										Check
									</th>
									<th scope="col" className="px-2">
										Baseline
									</th>
									<th scope="col" className="px-2">
										LoRA
									</th>
								</tr>
							</thead>
							<tbody>
								{metrics.map(([field, label]) => (
									<tr key={field} className="border-b border-white/15">
										<th scope="row" className="py-2 font-normal">
											{label}
										</th>
										<td className="whitespace-nowrap px-2">
											{results.filter((item) => item.baseline[field]).length}/{results.length}
										</td>
										<td className="whitespace-nowrap px-2 text-white">
											{results.filter((item) => item.tuned[field]).length}/{results.length}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</>
				)}
			</div>
			<a
				href={resultsUrl}
				download="tool-calling-results.json"
				className="inline-block underline underline-offset-2 hover:text-white"
			>
				Download raw outputs and run details
			</a>
		</div>
	)
}
