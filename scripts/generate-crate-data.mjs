// Vendors the oxabl workspace's crates for the engine sphere
// (src/components/EngineSphere.astro): name, description, lines of Rust under
// src/, and dependency depth, the longest chain of workspace crates beneath it.
//
//   node scripts/generate-crate-data.mjs <oxabl checkout>
//
// The `oxabl` crate is the core of the sphere, and crates with
// `publish = false` are left out.
import { execFileSync } from "node:child_process"
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"

const [checkout] = process.argv.slice(2)
if (!checkout) {
  console.error("usage: generate-crate-data.mjs <oxabl checkout>")
  process.exit(2)
}
const out = resolve(import.meta.dirname, "../src/data/crates.json")

const metadata = JSON.parse(
  execFileSync(
    "cargo",
    ["metadata", "--no-deps", "--format-version", "1", "--offline"],
    { cwd: checkout, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
  )
)
const packages = metadata.packages.filter(
  (p) => p.name.startsWith("oxabl") && p.publish?.length !== 0
)
const names = new Set(packages.map((p) => p.name))
const deps = new Map(
  packages.map((p) => [
    p.name,
    p.dependencies
      .filter((d) => d.kind === null && names.has(d.name))
      .map((d) => d.name),
  ])
)

const depth = new Map()
const depthOf = (name, seen = new Set()) => {
  if (depth.has(name)) return depth.get(name)
  if (seen.has(name)) throw new Error(`dependency cycle at ${name}`)
  seen.add(name)
  const value = Math.max(-1, ...deps.get(name).map((d) => depthOf(d, seen))) + 1
  depth.set(name, value)
  return value
}

const rustLines = (dir) => {
  let total = 0
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) total += rustLines(path)
    else if (entry.endsWith(".rs"))
      total += readFileSync(path, "utf8").split("\n").length - 1
  }
  return total
}

const sorted = packages
  .map((p) => ({
    name: p.name,
    description: p.description ?? "",
    lines: rustLines(join(dirname(p.manifest_path), "src")),
    depth: depthOf(p.name),
  }))
  .sort((a, b) => a.depth - b.depth || a.name.localeCompare(b.name))

const coreRaw = sorted.find((c) => c.name === "oxabl")
if (!coreRaw) throw new Error("no `oxabl` crate in the workspace")
const ringCrates = sorted.filter((c) => c !== coreRaw)
const indexByName = new Map(ringCrates.map((c, i) => [c.name, i]))
const depIndices = (name) =>
  [...new Set(deps.get(name))]
    .map((d) => indexByName.get(d))
    .filter((i) => i !== undefined)
    .sort((a, b) => a - b)

const data = {
  core: { ...coreRaw, deps: depIndices(coreRaw.name) },
  crates: ringCrates.map((c) => ({ ...c, deps: depIndices(c.name) })),
}
writeFileSync(out, `${JSON.stringify(data, null, 2)}\n`)
console.log(`${out}: core + ${data.crates.length} crates`)
