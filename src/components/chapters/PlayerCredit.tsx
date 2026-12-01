import { useClickSound } from "@/hooks/useClickSound"
import { EFFECT_INSTITUTE_URL } from "@/lib/project"
import { cn } from "@/lib/utils"

interface PlayerCreditProps {
	className?: string
}

export function PlayerCredit({ className }: PlayerCreditProps) {
	const playClick = useClickSound()

	return (
		<a
			href={EFFECT_INSTITUTE_URL}
			target="_blank"
			rel="noopener noreferrer"
			onClick={playClick}
			className={cn(
				"flex items-center px-3 sm:px-4 h-full text-xs text-white/50 hover:text-white hover:bg-white/6 uppercase tracking-wide cursor-default",
				className,
			)}
		>
			Built on Kit Langton's Effect Institute
		</a>
	)
}
