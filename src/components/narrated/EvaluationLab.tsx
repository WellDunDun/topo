import { useState } from "react"
import { predictions } from "../../../labs/evaluation/results.json"
import resultsUrl from "../../../labs/evaluation/results.json?url"
import { scoreTickets, summarize } from "../../../labs/evaluation/score"

const tickets = scoreTickets(predictions)
const reviewCount = tickets.filter(({ expected }) => expected === "needs_review").length
const [baseline, tuned] = summarize(tickets)
const metrics = [
	{ label: "Valid JSON schema", before: baseline.valid, after: tuned.valid, total: tickets.length },
	{ label: "Correct route, strict", before: baseline.correct, after: tuned.correct, total: tickets.length },
	{
		label: "Correct after removing fences",
		before: baseline.unfencedCorrect,
		after: tuned.unfencedCorrect,
		total: tickets.length,
	},
	{
		label: "Review cases caught after removing fences",
		before: baseline.reviewCorrect,
		after: tuned.reviewCorrect,
		total: reviewCount,
	},
]

export function EvaluationLab() {
	const [index, setIndex] = useState(0)
	const [scored, setScored] = useState(false)
	const current = tickets[index]

	return (
		<div className="mx-auto w-full max-w-xl space-y-5 py-10 text-sm text-white/75">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<label className="flex min-w-32 flex-col gap-1">
					<span>Held-out ticket</span>
					<select
						value={index}
						onChange={(event) => setIndex(Number(event.currentTarget.value))}
						className="border border-white/25 bg-black px-3 py-2 text-white"
					>
						{tickets.map((ticket, position) => (
							<option key={ticket.id} value={position}>
								Ticket {position + 1}
							</option>
						))}
					</select>
				</label>
				<input
					type="button"
					value={`Score all ${tickets.length} tickets`}
					className="cursor-pointer border border-white/35 bg-white/10 px-3 py-2 text-white hover:bg-white/20"
					onClick={() => setScored(true)}
				/>
			</div>
			<div className="space-y-2 border-y border-white/15 py-3">
				<p className="text-white">{current.ticket}</p>
				<p>
					Expected route <code className="text-white">{current.expected}</code>
				</p>
			</div>
			<div className="grid gap-4 min-[1240px]:grid-cols-2">
				{[
					{ label: "Prompted baseline", output: current.baseline },
					{ label: "LoRA adapter", output: current.tuned },
				].map(({ label, output }) => (
					<section key={label} className="min-w-0 space-y-2">
						<h3 className="font-semibold text-white">{label}</h3>
						<pre className="min-h-12 whitespace-pre-wrap break-all border border-white/15 bg-white/5 p-2 font-mono text-xs text-white">
							{output.raw || "(empty output)"}
						</pre>
						{scored && (
							<p>
								{output.correct ? "Correct route" : output.route ? "Wrong route" : "Invalid JSON schema"}
								{output.route === null && output.diagnosticCorrect && " · Correct after removing fences"}
							</p>
						)}
					</section>
				))}
			</div>
			<div aria-live="polite">
				{scored && (
					<table className="w-full border-collapse text-left">
						<caption className="pb-2 text-left font-semibold text-white">Evaluation results</caption>
						<thead>
							<tr className="border-b border-white/25">
								<th scope="col" className="py-2">
									Metric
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
							{metrics.map(({ label, before, after, total }) => (
								<tr key={label} className="border-b border-white/15">
									<th scope="row" className="py-2 font-normal">
										{label}
									</th>
									<td className="whitespace-nowrap px-2">
										{before}/{total}
									</td>
									<td className="whitespace-nowrap px-2 text-white">
										{after}/{total}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
			</div>
			<a
				href={resultsUrl}
				download="evaluation-results.json"
				className="inline-block underline underline-offset-2 hover:text-white"
			>
				Download raw outputs and run details
			</a>
		</div>
	)
}
