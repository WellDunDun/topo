import { Link } from "@tanstack/react-router"
import { CATALOG, type CatalogId } from "@/lib/content/catalog"

const courses = ["smol-course", "training-agents"] as const

export function CoursePicker({ selected }: { selected: CatalogId }) {
	return (
		<nav aria-label="Course catalog" className="border-t border-[var(--border-subtle)] px-5 py-5">
			<div className="mb-3 flex items-center justify-between gap-3">
				<h2 className="text-xs tracking-[0.25em] text-white/55 uppercase">Courses</h2>
				<Link
					to="/"
					search={{ course: "labs" }}
					aria-current={selected === "labs" ? "page" : undefined}
					className="border border-white/20 px-3 py-2 text-xs text-white/75 hover:text-white aria-[current=page]:border-[#c9a77c] aria-[current=page]:text-[#f1efe8]"
				>
					Topo Labs
				</Link>
			</div>
			<div className="grid gap-2 sm:grid-cols-2">
				{courses.map((course) => (
					<Link
						key={course}
						to="/"
						search={{ course }}
						aria-current={selected === course ? "page" : undefined}
						className="block border border-white/15 px-3 py-3 hover:bg-white/5 aria-[current=page]:border-[#c9a77c] aria-[current=page]:bg-white/5"
					>
						<span className="block text-sm text-[#f1efe8]">{CATALOG[course].title}</span>
						<span className="mt-1 block text-xs leading-relaxed text-white/65">{CATALOG[course].description}</span>
					</Link>
				))}
			</div>
		</nav>
	)
}
