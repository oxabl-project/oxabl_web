// Counts the tests and fuzz targets of an oxabl checkout for the install
// block's facts, and writes src/data/test-counts.json.
//
//   node scripts/generate-test-counts.mjs [--check] /path/to/oxabl
//
// A test is a `#[test]` or `#[tokio::test]` function under crates/ or xtask/.
// Generated cases (proptest, macros) are not counted, so the figure is a
// lower bound, and the page says "over". --check fails when the vendored
// figures no longer match the checkout to the hundred.
import { readdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const out = fileURLToPath(
  new URL("../src/data/test-counts.json", import.meta.url)
)
const TEST = /#\[(?:tokio::)?test\]/g

async function* rustFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === "target" || entry.name.startsWith(".")) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* rustFiles(path)
    else if (entry.name.endsWith(".rs")) yield path
  }
}

async function count(oxabl) {
  let tests = 0
  for (const top of ["crates", "xtask"]) {
    for await (const file of rustFiles(join(oxabl, top))) {
      tests += (await readFile(file, "utf8")).match(TEST)?.length ?? 0
    }
  }
  const fuzzTargets = (await readdir(join(oxabl, "fuzz/fuzz_targets"))).filter(
    (name) => name.endsWith(".rs")
  ).length
  if (tests < 1000 || fuzzTargets < 1) {
    throw new Error(
      `implausible counts: ${tests} tests, ${fuzzTargets} fuzz targets`
    )
  }
  return { tests, fuzzTargets }
}

const args = process.argv.slice(2).filter((argument) => argument !== "--")
const check = args[0] === "--check"
const oxabl = check ? args[1] : args[0]
if (!oxabl) {
  console.error("usage: generate-test-counts.mjs [--check] /path/to/oxabl")
  process.exit(2)
}
const found = await count(oxabl)
if (check) {
  const vendored = JSON.parse(await readFile(out, "utf8"))
  const hundreds = (n) => Math.floor(n / 100)
  if (
    hundreds(vendored.tests) !== hundreds(found.tests) ||
    vendored.fuzzTargets !== found.fuzzTargets
  ) {
    console.error(
      `test counts are stale: vendored ${JSON.stringify(vendored)}, checkout ${JSON.stringify(found)}`
    )
    process.exit(1)
  }
  console.log(`test counts match: ${JSON.stringify(found)}`)
} else {
  await writeFile(out, `${JSON.stringify(found, null, 2)}\n`)
  console.log(`wrote ${JSON.stringify(found)}`)
}
