/**
 * Build-time highlighting with Shiki (fine-grained core, JS regex engine, github-dark).
 *
 * @module
 */

import { createHighlighterCore, type HighlighterCore, type LanguageRegistration } from "shiki/core"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"
import json from "shiki/langs/json.mjs"
import python from "shiki/langs/python.mjs"
import shellscript from "shiki/langs/shellscript.mjs"
import typescript from "shiki/langs/typescript.mjs"
import xml from "shiki/langs/xml.mjs"
import yaml from "shiki/langs/yaml.mjs"
import githubDark from "shiki/themes/github-dark.mjs"
import type { Token } from "@/lib/animated-code/slideshow"

/** Tokens for one line of code */
export type Highlight = (code: string) => readonly Token[]

/** No highlighting: the whole text as one uncolored token */
export const plainText: Highlight = (code) => [{ text: code, type: "default" }]

const grammars: Readonly<Record<string, LanguageRegistration[]>> = { typescript, python, shellscript, json, xml, yaml }
const highlighters = new Map<string, Promise<HighlighterCore>>()

/** Load Shiki once, then highlight synchronously. Results are cached by text. */
export async function codeHighlighter(language = "typescript"): Promise<Highlight> {
	const grammar = Object.hasOwn(grammars, language) ? grammars[language] : undefined
	if (!grammar) return plainText
	let pending = highlighters.get(language)
	if (!pending) {
		pending = createHighlighterCore({ themes: [githubDark], langs: [grammar], engine: createJavaScriptRegexEngine() })
		highlighters.set(language, pending)
	}
	const highlighter = await pending
	const cache = new Map<string, readonly Token[]>()
	return (code) => {
		const cached = cache.get(code)
		if (cached) return cached
		const tokens: Token[] = []
		const lines = highlighter.codeToTokens(code, { lang: language, theme: "github-dark" }).tokens
		for (const [index, line] of lines.entries()) {
			for (const token of line) {
				tokens.push(
					token.color
						? { text: token.content, type: "default", color: token.color }
						: { text: token.content, type: "default" },
				)
			}
			if (index < lines.length - 1) tokens.push({ text: "\n", type: "default" })
		}
		cache.set(code, tokens)
		return tokens
	}
}
