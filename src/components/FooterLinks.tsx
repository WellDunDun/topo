import { DiscordLogoIcon } from "@phosphor-icons/react"
import { useClickSound } from "@/hooks/useClickSound"
import { COURSE_DISCORD_URL } from "@/lib/project"

export function FooterLinks() {
	const playClick = useClickSound()
	return (
		<a
			href={COURSE_DISCORD_URL}
			target="_blank"
			rel="noopener noreferrer"
			onClick={playClick}
			className="flex items-center gap-1.5 px-3 sm:px-4 h-full whitespace-nowrap text-xs text-white/50 hover:text-white hover:bg-white/6 uppercase tracking-wide cursor-default"
		>
			<DiscordLogoIcon size={14} weight="fill" className="text-white/30" />
			<span>Course Discord</span>
		</a>
	)
}
