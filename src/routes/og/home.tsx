import { createFileRoute } from "@tanstack/react-router"
import { PROJECT_DESCRIPTION, PROJECT_NAME } from "@/lib/project"

export const Route = createFileRoute("/og/home")({
	component: HomeOGTemplate,
})

function HomeOGTemplate() {
	return (
		<section className="flex h-[630px] w-[1200px] bg-[#090909] p-10 text-[#f4eee1]">
			<div className="relative isolate flex w-full flex-col justify-center overflow-hidden border border-white/20 px-[72px]">
				<div className="absolute inset-0 -z-10 bg-[radial-gradient(circle,white_1px,transparent_1.2px)] bg-size-[16px_16px] opacity-[0.12] [mask-image:linear-gradient(to_left,black,transparent_72%)]" />
				<div aria-hidden="true" className="mb-10 h-1 w-16 bg-[#cfaa72]" />
				<h1 className="text-[94px] leading-[1.12] font-bold tracking-[-0.06em]">{PROJECT_NAME}</h1>
				<p className="mt-8 max-w-[760px] text-[27px] leading-snug text-pretty text-white/70">{PROJECT_DESCRIPTION}</p>
			</div>
		</section>
	)
}
