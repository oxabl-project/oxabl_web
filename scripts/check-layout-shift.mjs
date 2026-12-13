// Fails when a page moves while it loads (DESIGN.md, "Fonts").
//
// Two checks for each page and width. Any movement fails: a figure that jumps
// down under a reader's thumb is a defect, whatever Lighthouse's threshold
// says.
//
// 1. Fonts: the page loads with every web font held back, and the browser's
//    layout-shift entries must stay empty. A font that swaps in late fails.
// 2. Scripts: the page is laid out with JavaScript off and with it on, and no
//    section, figure or heading may sit elsewhere. Astro inlines small
//    scripts, so a fast machine runs them before the first paint and would
//    never report the shift that a slow phone sees; comparing the two
//    layouts catches it on any machine.
//
// Usage: pnpm build && pnpm layout:check
// It serves dist/ with `astro preview` on OXABL_LAYOUT_PORT (default 4323).
import { spawn } from "node:child_process"
import { join } from "node:path"
import { chromium } from "playwright"

const root = join(import.meta.dirname, "..")
const port = Number(process.env.OXABL_LAYOUT_PORT ?? 4323)
const base = `http://127.0.0.1:${port}`
const PAGES = ["/", "/vscode/", "/benchmarks/"]
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]
// How long a font is held back.
const DELAY_MS = 1500

async function startPreview() {
  try {
    await fetch(base, { signal: AbortSignal.timeout(1000) })
    console.error(`port ${port} is already serving something: stop it first`)
    process.exit(1)
  } catch {
    // Nothing listens: good.
  }
  const server = spawn(
    "pnpm",
    ["exec", "astro", "preview", "--host", "127.0.0.1", "--port", String(port)],
    { cwd: root, stdio: "ignore" }
  )
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    try {
      const res = await fetch(base, { signal: AbortSignal.timeout(1000) })
      if (res.ok) return server
    } catch {
      await new Promise((r) => setTimeout(r, 250))
    }
  }
  server.kill()
  console.error("astro preview did not start")
  process.exit(1)
}

async function shiftsOf(browser, path, viewport) {
  const page = await browser.newPage({ viewport })
  await page.route(/\.woff2?(\?|$)/, async (route) => {
    await new Promise((r) => setTimeout(r, DELAY_MS))
    await route.continue()
  })
  await page.addInitScript(() => {
    window.__shifts = []
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue
        window.__shifts.push({
          value: entry.value,
          nodes: entry.sources.map((s) => {
            const n = s.node
            if (!(n instanceof Element)) return n?.nodeName ?? "?"
            return `${n.tagName.toLowerCase()}.${[...n.classList].slice(0, 3).join(".")}`
          }),
        })
      }
    }).observe({ type: "layout-shift", buffered: true })
  })
  await page.goto(base + path, { waitUntil: "load" })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
  const shifts = await page.evaluate(() => window.__shifts)
  await page.close()
  return shifts
}

// Where each block of the page sits, keyed by its place in the document.
const BLOCKS = "main section, main figure, h1, h2, h3, footer"

async function layoutOf(browser, path, viewport, javaScriptEnabled) {
  const context = await browser.newContext({ viewport, javaScriptEnabled })
  const page = await context.newPage()
  await page.goto(base + path, { waitUntil: "load" })
  // A browser that runs scripts never renders <noscript>, so it is not part
  // of the layout a reader can see move. Lazy images load at once without
  // JavaScript; both layouts measure them loaded.
  await page.evaluate(async () => {
    for (const element of document.querySelectorAll("noscript"))
      element.remove()
    const images = [...document.images]
    for (const image of images) image.loading = "eager"
    await Promise.all(
      images.map((image) =>
        image.complete
          ? null
          : new Promise((r) => (image.onload = image.onerror = r))
      )
    )
    await document.fonts.ready
  })
  await page.waitForTimeout(500)
  const blocks = await page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)].map((element, index) => {
        const box = element.getBoundingClientRect()
        const text = element.textContent?.trim().slice(0, 40) ?? ""
        return {
          key: `${index} ${element.tagName.toLowerCase()} "${text}"`,
          top: box.top + window.scrollY,
          height: box.height,
        }
      }),
    BLOCKS
  )
  await context.close()
  return blocks
}

async function movedByScripts(browser, path, viewport) {
  const before = await layoutOf(browser, path, viewport, false)
  const after = await layoutOf(browser, path, viewport, true)
  const moved = []
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    const a = before[i]
    const b = after[i]
    if (!a || !b || a.key !== b.key) {
      moved.push(`block ${i} differs: ${a?.key} / ${b?.key}`)
      break
    }
    if (Math.abs(a.top - b.top) > 0.5 || Math.abs(a.height - b.height) > 0.5)
      moved.push(
        `${a.key}: top ${a.top.toFixed(1)} -> ${b.top.toFixed(1)}, height ${a.height.toFixed(1)} -> ${b.height.toFixed(1)}`
      )
  }
  return moved
}

// The name is always lowercase (DESIGN.md, "Naming"), so it never appears in
// text that CSS sets in capitals, such as the chrome labels.
async function capitalisedName(browser, path, viewport) {
  const page = await browser.newPage({ viewport })
  await page.goto(base + path, { waitUntil: "load" })
  const found = await page.evaluate(() => {
    const out = []
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT
    )
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!/oxabl/i.test(node.data)) continue
      const element = node.parentElement
      if (
        getComputedStyle(element).textTransform === "uppercase" &&
        element.getClientRects().length > 0
      )
        out.push(node.data.trim().slice(0, 60))
    }
    return out
  })
  await page.close()
  return found
}

const server = await startPreview()
const browser = await chromium.launch(
  process.env.OXABL_BROWSER ? { executablePath: process.env.OXABL_BROWSER } : {}
)
let failed = false
try {
  for (const path of PAGES) {
    for (const viewport of VIEWPORTS) {
      const where = `${path} at ${viewport.width}px`
      const shifts = await shiftsOf(browser, path, viewport)
      const total = shifts.reduce((sum, s) => sum + s.value, 0)
      if (shifts.length === 0) {
        console.log(`ok   ${where}: no shift while fonts load`)
      } else {
        failed = true
        console.log(
          `FAIL ${where}: layout shift ${total.toFixed(4)} while fonts load`
        )
        for (const s of shifts)
          console.log(`       ${s.value.toFixed(4)} ${s.nodes.join(", ")}`)
      }
      const capitals = await capitalisedName(browser, path, viewport)
      if (capitals.length === 0) {
        console.log(`ok   ${where}: the name is never set in capitals`)
      } else {
        failed = true
        console.log(`FAIL ${where}: uppercase text names oxabl`)
        for (const text of capitals) console.log(`       ${text}`)
      }
      const moved = await movedByScripts(browser, path, viewport)
      if (moved.length === 0) {
        console.log(`ok   ${where}: scripts move nothing`)
      } else {
        failed = true
        console.log(`FAIL ${where}: scripts move ${moved.length} blocks`)
        for (const line of moved.slice(0, 8)) console.log(`       ${line}`)
      }
    }
  }
} finally {
  await browser.close()
  server.kill()
}
if (failed) process.exit(1)
console.log("\nlayout shift check passed")
