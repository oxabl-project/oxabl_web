// The scenes of /vscode/. The window is 1440x900 CSS px at a scale of 2. A crop
// leaves out the title bar (the VS Code logo) and the status bar.
const FULL = { x: 8, y: 40, width: 1432, height: 834 }
const EDITOR = { x: 360, y: 40, width: 1080, height: 834 }
const only = process.env.ONLY ? process.env.ONLY.split(",") : null
const want = (n) => !only || only.includes(n)
async function explorerFolders(open) {
  await page.keyboard.press("Control+Shift+Alt+F4")
  await wait(400)
  const hdr = page
    .locator(".pane-header")
    .filter({ hasText: "sports2000" })
    .first()
  if (((await hdr.getAttribute("aria-expanded")) === "true") !== open) {
    await hdr.click()
    await wait(400)
  }
}
if (want("completion")) {
  await reset()
  await explorerFolders(true)
  await open("credit-review.p", 14, 1)
  await page.keyboard.type(
    "    FIND FIRST Order WHERE Order.CustNum = Customer.CustNum AND Order.Ord",
    { delay: 20 }
  )
  await wait(2500)
  await page.keyboard.press("Control+Space")
  await wait(1500)
  if (
    !(await page
      .locator(".suggest-details-container .suggest-details")
      .first()
      .isVisible()
      .catch(() => false))
  ) {
    await page.keyboard.press("Control+Space")
    await wait(1500)
  }
  await both("completion", FULL)
  await esc(2)
  await page.keyboard.press("Control+Alt+F3")
  await wait(500)
}
if (want("hover")) {
  await reset()
  await open("order-fulfillment.p", 26, 10)
  await wait(1500)
  await page.keyboard.press("Control+Alt+F2")
  await wait(2500)
  await both("hover", { x: 360, y: 310, width: 760, height: 242 })
}
if (want("inlay")) {
  await reset()
  await open("order-fulfillment.p", 125, 1)
  await open("order-fulfillment.p", 84, 1)
  await wait(1500)
  await both("inlay", { x: 360, y: 400, width: 960, height: 470 })
}
if (want("fix")) {
  await reset()
  await page.keyboard.press("Control+Alt+F9")
  await wait(800)
  await open("order-fulfillment.p", 110, 21)
  await wait(2000)
  await page.keyboard.press("Control+Period")
  await wait(1500)
  await both("fix", { x: 360, y: 190, width: 1080, height: 690 })
  await esc(2)
}
if (want("impl")) {
  await reset()
  await open("ICreditPolicy.cls", 5, 30)
  await wait(3000)
  await page.keyboard.press("Control+Alt+F7")
  await wait(4000)
  await both("impl", { x: 360, y: 150, width: 1080, height: 500 })
  await esc(2)
}
if (want("docs")) {
  await reset()
  await explorerFolders(true)
  await open("order-fulfillment.p", 94, 10)
  await wait(1000)
  await page.keyboard.press("Control+Alt+F12")
  await wait(6000)
  await both("docs", EDITOR)
}
if (want("schema")) {
  await reset()
  await explorerFolders(false)
  const sh = page
    .locator(".pane-header")
    .filter({ hasText: "ABL Schema" })
    .first()
  if ((await sh.getAttribute("aria-expanded")) !== "true") await sh.click()
  await wait(800)
  const row = page
    .locator(".monaco-list-row")
    .filter({ hasText: /^Customer$/ })
    .first()
  await row.click()
  await wait(300)
  if ((await row.getAttribute("aria-expanded")) !== "true")
    await page.keyboard.press("ArrowRight")
  await wait(800)
  await row.hover()
  await wait(300)
  await row.locator('a[aria-label="Show Table Details"]').click()
  await wait(2500)
  await page.mouse.move(900, 880)
  await both("schema", FULL)
  await explorerFolders(true)
}
if (want("debug")) {
  await reset()
  await explorerFolders(true)
  await page.keyboard.press("Control+Shift+Alt+F8")
  await wait(300)
  await open("credit-review.p", 16, 9)
  await wait(1000)
  await page.keyboard.press("F9")
  await wait(500)
  await page.keyboard.press("F5")
  await wait(3000)
  const dlg = page
    .locator(".monaco-dialog-box .monaco-button")
    .filter({ hasText: /^Debug$/ })
  if (await dlg.count()) {
    await dlg.click()
    await wait(3000)
  }
  await wait(5000)
  await page.keyboard.press("F5")
  await wait(4000)
  const watch = page
    .locator(".pane-header")
    .filter({ hasText: /^Watch/ })
    .first()
  if ((await watch.getAttribute("aria-expanded")) === "true")
    await watch.click()
  for (const name of ["Locals", "Buffers"]) {
    const r = page
      .locator(".debug-variables .monaco-list-row")
      .filter({ hasText: new RegExp("^" + name + "$") })
      .first()
    if ((await r.getAttribute("aria-expanded")) !== "true") {
      await r.click()
      await wait(1200)
    }
  }
  const c = page
    .locator(".debug-variables .monaco-list-row")
    .filter({ hasText: /^Customer/ })
    .first()
  if ((await c.getAttribute("aria-expanded")) !== "true") {
    await c.click()
    await wait(1500)
  }
  await esc(1)
  await page.mouse.click(1100, 650)
  await wait(300)
  if (
    !(await page
      .locator(".repl")
      .first()
      .isVisible()
      .catch(() => false))
  ) {
    await page.keyboard.press("Control+Shift+Y")
    await wait(1000)
  }
  await page.mouse.move(900, 880)
  await both("debug", FULL)
  await page.keyboard.press("Shift+F5")
  await wait(2000)
  await page.keyboard.press("Control+Shift+Alt+F8")
}
