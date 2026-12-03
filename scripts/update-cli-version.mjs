// Sets CLI_VERSION in src/lib/install.ts to the newest oxabl CLI release.
//
// The CI snippet on the home page pins this version. A release counts only
// when it has the Linux binary and its checksum, because the snippet
// downloads both. GitHub's "latest" release is no use here: the extension and
// the crates release from the same repository under other tags.
//
//   node scripts/update-cli-version.mjs          rewrite install.ts if needed
//   node scripts/update-cli-version.mjs --check  exit 1 if it is out of date
//
// Prints "unchanged <v>" or "updated <old> -> <new>". Any failure to read the
// releases exits non-zero and leaves the file alone.
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const file = join(import.meta.dirname, "..", "src", "lib", "install.ts")
const repo = "oxabl-project/oxabl"
const asset = "oxabl-x86_64-unknown-linux-musl"
const check = process.argv.includes("--check")

const headers = { accept: "application/vnd.github+json" }
if (process.env.GITHUB_TOKEN)
  headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`

const releases = []
for (let page = 1; page <= 10; page++) {
  const response = await fetch(
    `https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`,
    { headers }
  )
  if (!response.ok) {
    console.error(`GitHub answered ${response.status} for page ${page}`)
    process.exit(2)
  }
  const batch = await response.json()
  releases.push(...batch)
  if (batch.length < 100) break
}

const parse = (tag) => {
  const match = /^oxabl-v(\d+)\.(\d+)\.(\d+)$/.exec(tag)
  return match ? match.slice(1).map(Number) : null
}
const newer = (a, b) => {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]
  return false
}

let best = null
for (const release of releases) {
  if (release.draft || release.prerelease) continue
  const version = parse(release.tag_name)
  if (!version) continue
  const names = new Set(release.assets.map((a) => a.name))
  if (!names.has(asset) || !names.has(`${asset}.sha256`)) continue
  if (!best || newer(version, best)) best = version
}
if (!best) {
  console.error(`no oxabl-v* release with ${asset} and its checksum`)
  process.exit(2)
}

const latest = best.join(".")
const source = readFileSync(file, "utf8")
const line = /^export const CLI_VERSION = "([^"]+)"$/m
const current = line.exec(source)?.[1]
if (!current) {
  console.error(`no CLI_VERSION line in ${file}`)
  process.exit(2)
}
if (current === latest) {
  console.log(`unchanged ${current}`)
  process.exit(0)
}
if (check) {
  console.error(`CLI_VERSION is ${current}; the newest release is ${latest}`)
  process.exit(1)
}
writeFileSync(
  file,
  source.replace(line, `export const CLI_VERSION = "${latest}"`)
)
console.log(`updated ${current} -> ${latest}`)
