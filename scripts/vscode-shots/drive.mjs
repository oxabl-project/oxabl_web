// node drive.mjs scenes.js: drives a running VS Code over the Chrome DevTools
// protocol and runs the script body with `page` and the helpers below in scope.
// See README.md. The settings file is written inside the shot environment, so a
// theme switch goes through `docker exec`.
import { chromium } from "playwright"
import fs from "node:fs"
import { execSync } from "node:child_process"
const CDP = process.env.SHOTS_CDP ?? "http://127.0.0.1:9339"
const CONTAINER = process.env.SHOTS_CONTAINER ?? "oxabl-web-shots"
const SETTINGS = process.env.SHOTS_SETTINGS ?? "/tmp/ud/User/settings.json"
const OUT = process.env.SHOTS_OUT ?? "out"
fs.mkdirSync(OUT, { recursive: true })
const b = await chromium.connectOverCDP(CDP)
let page
for (let i = 0; i < 50 && !page; i++) {
  page = b
    .contexts()
    .flatMap((c) => c.pages())
    .find((p) => p.url().includes("workbench"))
  if (!page) await new Promise((r) => setTimeout(r, 200))
}
const wait = (ms) => page.waitForTimeout(ms)
async function cmd(name, ms = 600) {
  await page.keyboard.press("F1")
  await wait(300)
  await page.keyboard.type(name, { delay: 5 })
  await wait(500)
  await page.keyboard.press("Enter")
  await wait(ms)
}
async function open(file, line, col) {
  await page.keyboard.press("Control+P")
  await wait(300)
  await page.keyboard.type(file, { delay: 5 })
  await wait(600)
  await page.keyboard.press("Enter")
  await wait(800)
  if (line) {
    await page.keyboard.press("Control+G")
    await wait(200)
    await page.keyboard.type(`${line}:${col ?? 1}`)
    await page.keyboard.press("Enter")
    await wait(300)
  }
}
async function shot(name, clip) {
  await page.screenshot({ path: `${OUT}/${name}.png`, clip })
  console.log("shot", name)
}
async function focus() {
  await page.mouse.click(84, 47)
  await wait(200)
}
async function esc(n = 2) {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press("Escape")
    await wait(100)
  }
}

async function theme(dark) {
  const name = dark ? "oxabl paper dark" : "oxabl paper"
  execSync(
    `docker exec ${CONTAINER} sed -i 's/"workbench.colorTheme": "[^"]*"/"workbench.colorTheme": "${name}"/' ${SETTINGS}`
  )
  await wait(1500)
}
async function both(name, clip) {
  await theme(false)
  await shot(name + "-light", clip)
  await theme(true)
  await shot(name + "-dark", clip)
  await theme(false)
}
async function reset() {
  await focus()
  await esc(3)
  await page.keyboard.press("Control+Alt+F5")
  await wait(300)
  await page.keyboard.press("Control+Alt+F1")
  await wait(300)
  await page.keyboard.press("Control+Alt+F8")
  await wait(200)
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Control+Shift+Alt+F7")
    await wait(300)
  }
  await page.keyboard.press("Control+Alt+F4")
  await wait(400)
  await page.keyboard.press("Control+Shift+Alt+F4")
  await wait(300)
  await esc(2)
}
const body = fs.readFileSync(process.argv[2], "utf8")
const fn = new Function(
  "page",
  "wait",
  "cmd",
  "open",
  "shot",
  "esc",
  "OUT",
  "focus",
  "theme",
  "both",
  "reset",
  `return (async () => { ${body} })()`
)
try {
  const r = await fn(
    page,
    wait,
    cmd,
    open,
    shot,
    esc,
    OUT,
    focus,
    theme,
    both,
    reset
  )
  if (r !== undefined) console.log(r)
} finally {
  await b.close().catch(() => {})
}
