/**
 * Deploy targets and the checks that guard them.
 *
 * The Cloudflare Vite plugin writes the resolved Wrangler config into dist/server/wrangler.json.
 * These checks run against the built config that Wrangler will actually upload, so a mismatched
 * build can never reach the production Worker by accident.
 */

import { LEGACY_HOSTNAME, PRODUCTION_HOSTNAME } from "../../src/lib/site-domain"

export type TargetName = "dev" | "production"

export interface DeployTarget {
	/** Value of CLOUDFLARE_ENV at build time; undefined builds the top-level config. */
	readonly cloudflareEnv: string | undefined
	readonly workerName: string
	readonly routePatterns: readonly string[]
}

export const PRODUCTION_WORKER = "fine-tune-along"
export const PRODUCTION_CONFIRMATION = PRODUCTION_WORKER

export const TARGETS: Record<TargetName, DeployTarget> = {
	dev: {
		cloudflareEnv: undefined,
		workerName: "fine-tune-along-dev",
		routePatterns: [],
	},
	production: {
		cloudflareEnv: "production",
		workerName: PRODUCTION_WORKER,
		routePatterns: [PRODUCTION_HOSTNAME, LEGACY_HOSTNAME],
	},
}

/** The subset of a resolved Wrangler config these checks read. */
export interface DeployConfig {
	readonly name?: string | undefined
	readonly targetEnvironment?: string | null | undefined
	readonly route?: unknown
	readonly routes?: readonly unknown[] | undefined
}

const routePattern = (route: unknown): string => {
	if (typeof route === "string") return route
	if (route && typeof route === "object" && "pattern" in route && typeof route.pattern === "string")
		return route.pattern
	return JSON.stringify(route) ?? String(route)
}

const isCustomDomain = (route: unknown): boolean =>
	typeof route === "object" && route !== null && "custom_domain" in route && route.custom_domain === true

/** Every reason `config` must not be deployed as `target`. Empty means safe. */
export const checkDeployConfig = (targetName: TargetName, config: DeployConfig): string[] => {
	const target = TARGETS[targetName]
	const problems: string[] = []

	if (config.name !== target.workerName) {
		problems.push(`Worker name is "${config.name}", expected "${target.workerName}"`)
	}
	if (targetName !== "production" && config.name === PRODUCTION_WORKER) {
		problems.push(`a ${targetName} deploy would replace the production Worker "${PRODUCTION_WORKER}"`)
	}

	const expectedEnv = target.cloudflareEnv ?? null
	const builtEnv = config.targetEnvironment ?? null
	if (builtEnv !== expectedEnv) {
		problems.push(`build targets environment ${JSON.stringify(builtEnv)}, expected ${JSON.stringify(expectedEnv)}`)
	}

	const routes = [...(config.routes ?? []), ...(config.route === undefined ? [] : [config.route])]
	const patterns = routes.map(routePattern).sort()
	const expected = [...target.routePatterns].sort()
	if (JSON.stringify(patterns) !== JSON.stringify(expected)) {
		problems.push(`routes are ${JSON.stringify(patterns)}, expected ${JSON.stringify(expected)}`)
	}
	if (targetName === "production" && routes.some((route) => !isCustomDomain(route))) {
		problems.push("production requires a custom domain")
	}
	if (targetName === "dev" && routes.some(isCustomDomain))
		problems.push("custom domains are not allowed in this config")
	if (patterns.some((p) => p.includes("effect.institute"))) {
		problems.push("the config claims an upstream effect.institute route")
	}

	return problems
}

/** Production needs an explicit confirmation; dry runs upload nothing and are always allowed. */
export const productionRefusal = (
	targetName: TargetName,
	env: Record<string, string | undefined>,
	dryRun: boolean,
): string | null => {
	if (targetName !== "production" || dryRun) return null
	if (env.CONFIRM_PRODUCTION_DEPLOY === PRODUCTION_CONFIRMATION) return null
	return `Refusing to deploy the production Worker "${PRODUCTION_WORKER}". Set CONFIRM_PRODUCTION_DEPLOY=${PRODUCTION_CONFIRMATION} to deploy production on purpose.`
}
