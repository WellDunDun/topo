export const PROJECT_NAME = "Topo"
export const PROJECT_DESCRIPTION =
	"An open-source library for learning technical topics through narrated lessons, synced code, and hands-on labs."
export const PROJECT_REPO_URL = "https://github.com/WellDunDun/topo"
export const COURSE_REPO_URL = "https://github.com/huggingface/smol-course"
export const COURSE_START_URL = "https://huggingface.co/learn/smol-course/unit0/1"
export const COURSE_DISCORD_URL = "https://discord.gg/hugging-face-879548962464493619"
export const EFFECT_INSTITUTE_URL = "https://github.com/kitlangton/effect-institute"
const configuredSiteUrl = import.meta.env.VITE_SITE_URL?.trim()
export const SITE_ORIGIN = configuredSiteUrl ? new URL(configuredSiteUrl).origin : undefined
