// Renders the marketplace and avatar icon (DESIGN.md, "The icon"): the green
// `o` of public/favicon.svg on a square `--screen` plate.
//
//   node scripts/render-icon.mjs <size-px> <out.png>
import { readFileSync, writeFileSync } from "node:fs"
import { Resvg } from "@resvg/resvg-js"

// The social card's plate (src/pages/og.png.ts), as sRGB.
const SCREEN = "#0a0f0b"
// The glyph spans 80% of the favicon's box; 0.7 makes it 56% of the tile, so
// its corners stay well inside the circle GitHub crops an avatar to.
const MARK_SCALE = 0.7

const [sizeArg, out] = process.argv.slice(2)
const size = Number(sizeArg)
if (!Number.isInteger(size) || size < 16 || !out) {
  console.error("usage: node scripts/render-icon.mjs <size-px> <out.png>")
  process.exit(2)
}

const favicon = readFileSync(
  new URL("../public/favicon.svg", import.meta.url),
  "utf8"
)
const path = favicon.match(/<path[^>]*\/>/)?.[0]
if (!path) {
  console.error("public/favicon.svg: no <path> found")
  process.exit(1)
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
  <rect width="1000" height="1000" fill="${SCREEN}"/>
  <g transform="translate(500 500) scale(${MARK_SCALE}) translate(-500 -500)">${path}</g>
</svg>`

const png = new Resvg(svg, { fitTo: { mode: "width", value: size } })
  .render()
  .asPng()
writeFileSync(out, png)
console.log(`${out}: ${size}×${size}`)
