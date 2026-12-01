import type { ServerEntry } from "@tanstack/react-start/server-entry"
import { type AssetFetcher, serveContentAsset } from "./contentAssets"

declare module "@tanstack/react-router" {
	interface Register {
		server: {
			requestContext: { fetchContent?: typeof globalThis.fetch }
		}
	}
}

function installConsoleCreateTaskShim() {
	try {
		const descriptor = Object.getOwnPropertyDescriptor(console, "createTask")
		if (typeof descriptor?.value === "function") return
	} catch {
		// workerd exposes Console.createTask as an unimplemented native accessor.
	}

	Object.defineProperty(console, "createTask", {
		configurable: true,
		value: () => null,
	})
}

installConsoleCreateTaskShim()

let serverEntryPromise: Promise<ServerEntry> | undefined

function getServerEntry() {
	serverEntryPromise ??= import("@tanstack/react-start/server-entry").then((entry) => entry.default)
	return serverEntryPromise
}

function getAssets(env: unknown): AssetFetcher | undefined {
	if (typeof env !== "object" || env === null || !("ASSETS" in env)) return undefined
	return env.ASSETS as AssetFetcher
}

export default {
	async fetch(request: Request, env: unknown) {
		const url = new URL(request.url)
		const assets = getAssets(env)
		if (assets && url.pathname.startsWith("/content/")) {
			return serveContentAsset(request, assets)
		}

		const serverEntry = await getServerEntry()
		return serverEntry.fetch(request, {
			context: assets ? { fetchContent: (input, init) => assets.fetch(new Request(input, init)) } : {},
		})
	},
}
