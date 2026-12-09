import { useState } from "react"
import results from "../../../labs/checkpoints/results.json"
import resultsUrl from "../../../labs/checkpoints/results.json?url"

const { cases, checkpoints } = results

function meanLoss(outputs: (typeof checkpoints)[number]["outputs"]) {
	const tokens = outputs.reduce((sum, output) => sum + output.referenceTokens, 0)
	const loss = outputs.reduce((sum, output) => sum + output.negativeLogLikelihood, 0)
	return (loss / tokens).toFixed(3)
}

export function CheckpointLab() {
	const [current, setCurrent] = useState(cases[0])
	const [scored, setScored] = useState(false)

	return (
		<div className="mx-auto w-full max-w-2xl space-y-5 py-10 text-sm text-white/75">
			<p>Saved Olmicro 275M outputs · {results.maxNewTokens} new tokens maximum · greedy decoding</p>
			<label className="flex min-w-0 flex-col gap-1">
				<span>Prompt</span>
				<select
					className="w-full border border-white/25 bg-black p-2 text-white"
					value={current.id}
					onChange={({ currentTarget }) => setCurrent(cases.find(({ id }) => id === currentTarget.value) ?? cases[0])}
				>
					{cases.map(({ id, prompt }) => (
						<option key={id} value={id}>
							{prompt}
						</option>
					))}
				</select>
			</label>
			<p className="border-y border-white/15 py-3">
				Reference continuation <code className="text-white">{current.reference.trim()}</code>
			</p>
			<div className="grid gap-3 min-[1240px]:grid-cols-2">
				{checkpoints.map(({ label, revision, outputs }) => {
					const output = outputs.find(({ id }) => id === current.id)
					if (!output) return null
					return (
						<section key={revision} className="min-w-0 space-y-2 border border-white/15 p-3">
							<h3 className="font-semibold text-white">{label}</h3>
							<a
								className="block font-mono text-xs underline underline-offset-2"
								href={`https://huggingface.co/${results.model}/tree/${revision}`}
								target="_blank"
								rel="noreferrer"
							>
								{revision.slice(0, 12)}
							</a>
							<pre className="min-h-14 whitespace-pre-wrap break-words bg-white/5 p-2 font-mono text-xs text-white">
								{output.continuation.trim() || "(end of sequence)"}
							</pre>
							{scored && (
								<p>
									Reference loss <span className="text-white">{meanLoss([output])} nats/token</span>
								</p>
							)}
						</section>
					)
				})}
			</div>
			<input
				type="button"
				value="Score both checkpoints"
				className="cursor-pointer border border-white/35 bg-white/10 px-3 py-2 text-white hover:bg-white/20"
				onClick={() => setScored(true)}
			/>
			<div aria-live="polite">
				{scored && (
					<table className="w-full border-collapse text-left">
						<caption className="pb-2 text-left font-semibold text-white">Checkpoint comparison results</caption>
						<thead>
							<tr className="border-b border-white/25">
								<th scope="col" className="py-2 pr-2">
									Checkpoint
								</th>
								<th scope="col" className="py-2 pr-2">
									Reference loss (nats/token)
								</th>
								<th scope="col" className="py-2">
									Reference tokens
								</th>
							</tr>
						</thead>
						<tbody>
							{checkpoints.map(({ label, revision, outputs }) => (
								<tr key={revision} className="border-b border-white/15">
									<th scope="row" className="py-2 pr-2 font-normal text-white">
										{label}
									</th>
									<td className="py-2 pr-2">{meanLoss(outputs)}</td>
									<td className="py-2">{outputs.reduce((sum, output) => sum + output.referenceTokens, 0)}</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
			</div>
			<a
				href={resultsUrl}
				download="olmicro-checkpoint-results.json"
				className="inline-block underline underline-offset-2 hover:text-white"
			>
				Download raw outputs and run details
			</a>
		</div>
	)
}
