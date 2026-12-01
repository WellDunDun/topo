import { PulsingDotGrid } from "@/components/chapters/backgrounds/PulsingDotGrid"
import { COURSE_REPO_URL, PROJECT_NAME } from "@/lib/project"

export function HeroBadge() {
	return (
		<section className="relative isolate px-6 py-16 text-center sm:py-20">
			<PulsingDotGrid className="absolute inset-0 -z-10 opacity-60" baseOpacity={0.085} />
			<div aria-hidden="true" className="mx-auto mb-6 h-0.5 w-10 bg-[#cfaa72]" />
			<h1 className="text-[clamp(1.875rem,8.4vw,3.5rem)] leading-none font-bold tracking-[-0.06em] text-[#f4eee1]">
				{PROJECT_NAME}
			</h1>
			<p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-pretty text-white/70">
				An independent edition of Hugging Face's{" "}
				<a
					href={COURSE_REPO_URL}
					className="whitespace-nowrap text-[#e5c596] underline underline-offset-4 hover:text-white"
				>
					smol-course
				</a>
				, with narration, synced code, and <span className="whitespace-nowrap">hands-on labs.</span>
			</p>
			<p className="mt-4 text-xs text-white/50">Desktop player. Progress is saved in your browser.</p>
		</section>
	)
}
