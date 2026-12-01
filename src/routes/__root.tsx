import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router"
import { useAudioUnlock } from "@/hooks/useAudioUnlock"
import { PROJECT_DESCRIPTION, PROJECT_NAME, SITE_ORIGIN } from "@/lib/project"
import { DefaultNotFoundComponent } from "../router"

import "../styles.css"

const criticalCss = `html,body{background:#000;margin:0;color:#f1efe8}`

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ name: "theme-color", content: "#000000" },
			{ title: PROJECT_NAME },
			{ name: "description", content: PROJECT_DESCRIPTION },
			{ property: "og:title", content: PROJECT_NAME },
			{ property: "og:description", content: PROJECT_DESCRIPTION },
			{ property: "og:site_name", content: PROJECT_NAME },
			{ property: "og:type", content: "website" },
			{ name: "twitter:title", content: PROJECT_NAME },
			{ name: "twitter:description", content: PROJECT_DESCRIPTION },
			...(SITE_ORIGIN
				? [
						{ property: "og:image", content: `${SITE_ORIGIN}/og/home.png` },
						{ property: "og:image:width", content: "1200" },
						{ property: "og:image:height", content: "630" },
						{ property: "og:image:alt", content: PROJECT_NAME },
						{ name: "twitter:card", content: "summary_large_image" },
						{ name: "twitter:image", content: `${SITE_ORIGIN}/og/home.png` },
					]
				: []),
		],
		links: [
			{
				rel: "icon",
				href: "/favicon.ico",
				sizes: "any",
			},
			{
				rel: "icon",
				type: "image/png",
				sizes: "32x32",
				href: "/favicon-32x32.png",
			},
			{
				rel: "icon",
				type: "image/png",
				sizes: "16x16",
				href: "/favicon-16x16.png",
			},
			{
				rel: "apple-touch-icon",
				sizes: "180x180",
				href: "/apple-touch-icon.png",
			},
			{
				rel: "manifest",
				href: "/site.webmanifest",
			},
			{
				rel: "preload",
				as: "font",
				type: "font/woff2",
				href: "/fonts/CommitMono-Variable.woff2",
				crossOrigin: "anonymous",
			},
		],
	}),

	shellComponent: RootDocument,
	notFoundComponent: DefaultNotFoundComponent,
})

function RootDocument({ children }: { children: React.ReactNode }) {
	useAudioUnlock()

	return (
		<html lang="en" style={{ backgroundColor: "#000000" }} suppressHydrationWarning>
			<head>
				<style dangerouslySetInnerHTML={{ __html: criticalCss }} suppressHydrationWarning />
				<HeadContent />
			</head>
			<body style={{ backgroundColor: "#000000", color: "#f1efe8" }} suppressHydrationWarning>
				{children}
				<Scripts />
			</body>
		</html>
	)
}
