import { BookOpenIcon, GithubLogoIcon, KeyboardIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import { useClickSound } from "@/hooks/useClickSound"
import { COURSE_REPO_URL, PROJECT_NAME, PROJECT_REPO_URL } from "@/lib/project"
import { NavBarLink } from "../NavBarLink"
import { NavBarRow } from "../NavBarRow"

export function IndexNavBar() {
	const playClick = useClickSound()

	return (
		<NavBarRow className="border-b border-[var(--border-subtle)]">
			<NavBarLink to="/" className="gap-2">
				<img src="/topo-mark-small.svg" alt="" width={20} height={20} />
				{PROJECT_NAME}
			</NavBarLink>
			<div className="flex items-center h-full border-l border-[var(--border-subtle)]">
				<Link
					to="/hotkeys"
					onClick={playClick}
					aria-label="Keyboard shortcuts"
					className="flex items-center gap-1.5 px-3 h-full text-xs text-white/50 hover:text-white hover:bg-white/6 uppercase tracking-wide"
				>
					<KeyboardIcon size={14} weight="fill" />
					<span className="hidden sm:inline">Hotkeys</span>
				</Link>
				<a
					href={PROJECT_REPO_URL}
					target="_blank"
					rel="noopener noreferrer"
					onClick={playClick}
					aria-label={`${PROJECT_NAME} on GitHub`}
					className="flex items-center gap-1.5 px-3 h-full border-l border-[var(--border-subtle)] text-xs text-white/50 hover:text-white hover:bg-white/6 uppercase tracking-wide"
				>
					<GithubLogoIcon size={14} weight="fill" />
					<span className="hidden sm:inline">Player code</span>
				</a>
				<a
					href={COURSE_REPO_URL}
					target="_blank"
					rel="noopener noreferrer"
					onClick={playClick}
					aria-label="Original smol-course on GitHub"
					className="flex items-center gap-1.5 px-3 h-full border-l border-[var(--border-subtle)] text-xs text-white/50 hover:text-white hover:bg-white/6 uppercase tracking-wide"
				>
					<BookOpenIcon size={14} weight="fill" />
					<span className="hidden sm:inline">Course source</span>
				</a>
			</div>
		</NavBarRow>
	)
}
