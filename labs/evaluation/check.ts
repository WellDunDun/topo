import { readFileSync } from "node:fs"
import savedRun from "./results.json"
import { scoreTickets, summarize } from "./score"

const path = process.argv[2]
const run: unknown = path ? JSON.parse(readFileSync(path, "utf-8")) : savedRun
if (!run || typeof run !== "object" || !("predictions" in run)) throw new Error("Expected a results.json from train.py")

console.table(summarize(scoreTickets(run.predictions)))
