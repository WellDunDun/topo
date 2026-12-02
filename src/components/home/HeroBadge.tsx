import { PulsingDotGrid } from "@/components/chapters/backgrounds/PulsingDotGrid"
import { COURSE_REPO_URL, PROJECT_DESCRIPTION, PROJECT_NAME } from "@/lib/project"

export function HeroBadge() {
	return (
		<section className="relative isolate px-6 py-16 text-center sm:py-20">
			<PulsingDotGrid className="absolute inset-0 -z-10 opacity-60" baseOpacity={0.085} />
			<h1 className="inline-flex items-center gap-4 text-5xl leading-none font-bold tracking-[-0.06em] text-[#f1efe8] sm:text-6xl">
				<img src="/topo-mark.svg" alt="" width={96} height={96} className="size-20 sm:size-24" />
				{PROJECT_NAME}
			</h1>
			<p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-pretty text-white/70">{PROJECT_DESCRIPTION}</p>
			<p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-pretty text-white/70">
				Learn to fine-tune models in the first course, Hugging Face's{" "}
				<a
					href={COURSE_REPO_URL}
					className="whitespace-nowrap text-[#e5c596] underline underline-offset-4 hover:text-white"
				>
					smol-course
				</a>
				.
			</p>
			<p className="mt-4 text-xs text-white/50">Desktop player. Progress is saved in your browser.</p>
		</section>
	)
}
