// Measures the engine sphere on the home page (src/components/EngineSphere.astro)
// per frame: script time, frame interval, main-thread and raster/GPU busy time
// from a Chrome trace, canvas draw calls and JS bytes allocated.
//
//   node scripts/bench-engine-sphere.mjs [--url http://localhost:4321/]
//     [--frames 120] [--throttle 4] [--gpu 1] [--only 1440|390]
//     [--quick 1|trace|names [--skia 1]] [--settle-ms 0] [--start wait]
//     [--shots <dir> --tag <name>]
//
// --quick 1 times frames only (no call counts, trace or heap sampling);
// --quick trace prints only the traced main-thread and raster/GPU time;
// --quick names prints the self time per thread and trace event, with
// --skia 1 down to Skia's own events (slow: it inflates small draws).
//
// Each timed run prints the device pixel ratio the canvas was drawn at and
// when it changed (the component lowers it when frames cost too much).
// --settle-ms waits that long after the page loads before measuring, so the
// numbers are those of the ratio it settles at.
//
// --shots writes screenshots of the canvas in both themes with time and
// angles frozen, so two versions of the component can be compared.
import { chromium } from "playwright"
import { mkdirSync } from "node:fs"
import { join } from "node:path"

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((arg, index, list) =>
      arg.startsWith("--") ? [arg.slice(2), list[index + 1]] : null
    )
    .filter(Boolean)
)
const url = args.url ?? "http://localhost:4321/"
const frameCount = Number(args.frames ?? 120)
const throttleRate = Number(args.throttle ?? 4)
const settleMs = Number(args["settle-ms"] ?? 0)
const VIEWPORTS = [
  { name: "1440x900@2", width: 1440, height: 900, deviceScaleFactor: 2 },
  { name: "390x844@3", width: 390, height: 844, deviceScaleFactor: 3 },
]
const WARMUP_FRAMES = 30
const HEAP_WARMUP_FRAMES = 300

// Runs in the page before any script: times each animation frame callback and
// the interval between frames, and optionally counts canvas calls on the
// engine's canvases only (those in the page; not its sprites).
const probe = (options) => {
  const state = {
    scriptMs: [],
    intervalMs: [],
    counts: [],
    current: null,
    ratios: [],
  }
  window.__sphereBench = state
  if (options.freeze) {
    // Every frame sees the same timestamp: dt is 0, so time and angles stay.
    window.requestAnimationFrame = (callback) =>
      setTimeout(() => callback(1000), 16)
    return
  }
  const raf = window.requestAnimationFrame.bind(window)
  let lastStart = 0
  let canvas = null
  // The ratio of the sky canvas, and the time it changed.
  const noteRatio = () => {
    canvas ??= document.getElementById("engine-sphere")
    if (!canvas || !canvas.clientWidth) return
    const ratio = Math.round((canvas.width / canvas.clientWidth) * 100) / 100
    if (state.ratios.at(-1)?.[1] !== ratio)
      state.ratios.push([Math.round(performance.now()), ratio])
  }
  window.requestAnimationFrame = (callback) =>
    raf((now) => {
      const start = performance.now()
      if (lastStart) state.intervalMs.push(start - lastStart)
      lastStart = start
      if (options.count) state.current = {}
      callback(now)
      state.scriptMs.push(performance.now() - start)
      if (options.count) state.counts.push(state.current)
      state.current = null
      noteRatio()
    })
  if (!options.count) return
  const proto = CanvasRenderingContext2D.prototype
  const names = [
    "fill",
    "stroke",
    "fillText",
    "drawImage",
    "fillRect",
    "rect",
    "setTransform",
    "beginPath",
  ]
  for (const name of names) {
    const original = proto[name]
    proto[name] = function (...rest) {
      if (state.current && this.canvas.isConnected)
        state.current[name] = (state.current[name] ?? 0) + 1
      return original.apply(this, rest)
    }
  }
}

const percentile = (values, fraction) => {
  if (values.length === 0) return NaN
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[
    Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))
  ]
}

const openPage = async (browser, viewport, options, colorScheme = "light") => {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: viewport.deviceScaleFactor,
    colorScheme,
  })
  const page = await context.newPage()
  await page.addInitScript(probe, options)
  await page.goto(url, { waitUntil: "load" })
  await page.evaluate(() => document.fonts.ready)
  // Keep the pointer off the canvas so the shells keep turning.
  await page.mouse.move(0, 0)
  // A key press is the first input, which starts the shells at once rather
  // than after the component's delay (--start wait keeps the delay).
  if (args.start !== "wait") await page.keyboard.press("Shift")
  return { context, page }
}

// Waits for a frame count, or until no frame has come for 6 s: the loop
// has stopped (the component stops the shells where frames cost too much).
const waitFrames = (page, count) =>
  page.waitForFunction(
    (n) => {
      const state = window.__sphereBench
      const length = state.scriptMs.length
      if (length !== state.seenLength || !state.seenAt) {
        state.seenLength = length
        state.seenAt = performance.now()
      }
      return length >= n || performance.now() - state.seenAt > 6000
    },
    count,
    { timeout: 600_000, polling: 100 }
  )

const countCalls = async (browser, viewport) => {
  const { context, page } = await openPage(browser, viewport, { count: true })
  await waitFrames(page, WARMUP_FRAMES + 60)
  const counts = await page.evaluate(() =>
    window.__sphereBench.counts.slice(-60)
  )
  await context.close()
  const keys = [...new Set(counts.flatMap((c) => Object.keys(c)))].sort()
  return Object.fromEntries(
    keys.map((key) => [
      key,
      percentile(
        counts.map((c) => c[key] ?? 0),
        0.5
      ),
    ])
  )
}

// Busy time per thread from the trace's top-level task events.
const busyByThread = (trace) => {
  const names = new Map()
  for (const event of trace.traceEvents) {
    if (event.ph === "M" && event.name === "thread_name")
      names.set(`${event.pid}:${event.tid}`, event.args.name)
  }
  const busy = {}
  for (const event of trace.traceEvents) {
    if (event.ph !== "X" || !event.dur) continue
    if (!event.cat.split(",").includes("toplevel")) continue
    const thread = names.get(`${event.pid}:${event.tid}`) ?? "unknown"
    const group = /CrRendererMain/.test(thread)
      ? "main"
      : /Compositor|Raster|TileWorker|Gpu|Viz|ThreadPool/i.test(thread)
        ? "rasterGpu"
        : null
    if (!group) continue
    // Thread CPU time where the trace has it: wall time grows with the load
    // of other processes on the machine, CPU time much less.
    busy[group] = (busy[group] ?? 0) + event.dur / 1000
    const cpu = `${group}Cpu`
    busy[cpu] = (busy[cpu] ?? 0) + (event.tdur ?? event.dur) / 1000
  }
  return busy
}

// Self time per event name and thread group: each complete event's time
// less the time of the events nested in it on the same thread.
const selfByName = (trace) => {
  const names = new Map()
  for (const event of trace.traceEvents) {
    if (event.ph === "M" && event.name === "thread_name")
      names.set(`${event.pid}:${event.tid}`, event.args.name)
  }
  const byThread = new Map()
  for (const event of trace.traceEvents) {
    if (event.ph !== "X" || !event.dur) continue
    const key = `${event.pid}:${event.tid}`
    if (!byThread.has(key)) byThread.set(key, [])
    byThread.get(key).push(event)
  }
  const self = {}
  for (const [key, events] of byThread) {
    const thread = names.get(key) ?? "unknown"
    const group = /CrRendererMain/.test(thread)
      ? "main"
      : /Compositor|Raster|TileWorker|Gpu|Viz|ThreadPool/i.test(thread)
        ? thread.replace(/\d+$/, "")
        : null
    if (!group) continue
    events.sort((a, b) => a.ts - b.ts || b.dur - a.dur)
    const stack = []
    for (const event of events) {
      while (stack.length && stack.at(-1).ts + stack.at(-1).dur <= event.ts)
        stack.pop()
      // Thread CPU time where the trace has it, as in busyByThread.
      const ms = (event.tdur ?? event.dur) / 1000
      const name = `${group} ${event.name}`
      self[name] = (self[name] ?? 0) + ms
      if (stack.length) {
        const parent = `${group} ${stack.at(-1).name}`
        self[parent] -= ms
      }
      stack.push(event)
    }
  }
  return self
}

// One run per measurement, so a profiler never slows the frames another
// run times: plain timing, then a trace, then heap sampling.
const measure = async (browser, viewport, mode) => {
  const { context, page } = await openPage(browser, viewport, {})
  const cdp = await context.newCDPSession(page)
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttleRate })
  // Heap sampling waits until the frame loop is optimised: unoptimised code
  // boxes every intermediate number and would count as allocation.
  await waitFrames(page, mode === "heap" ? HEAP_WARMUP_FRAMES : WARMUP_FRAMES)
  if (settleMs) await page.waitForTimeout(settleMs)
  if (mode === "heap") {
    await cdp.send("HeapProfiler.enable")
    await cdp.send("HeapProfiler.startSampling", {
      samplingInterval: 256,
      includeObjectsCollectedByMajorGC: true,
      includeObjectsCollectedByMinorGC: true,
    })
  }
  if (mode === "trace" || mode === "names")
    await browser.startTracing(page, {
      categories: [
        "toplevel",
        "devtools.timeline",
        "gpu",
        "cc",
        "viz",
        ...(mode === "names" && args.skia
          ? [
              "blink",
              "skia",
              "disabled-by-default-skia",
              "disabled-by-default-skia.gpu",
            ]
          : []),
      ],
    })
  const start = await page.evaluate(() => window.__sphereBench.scriptMs.length)
  await waitFrames(page, start + frameCount)
  const stats = await page.evaluate(
    (s) => ({
      scriptMs: window.__sphereBench.scriptMs.slice(s),
      intervalMs: window.__sphereBench.intervalMs.slice(s),
      ratios: window.__sphereBench.ratios,
      loadedMs: Math.round(
        performance.getEntriesByType("navigation")[0]?.loadEventEnd ?? NaN
      ),
    }),
    start
  )
  const frames = stats.scriptMs.length
  const result = { frames, stopped: frames < frameCount }
  if (mode === "time") {
    result.ratios = stats.ratios
    result.loadedMs = stats.loadedMs
    result.scriptMedian = percentile(stats.scriptMs, 0.5)
    result.scriptP95 = percentile(stats.scriptMs, 0.95)
    result.intervalMedian = percentile(stats.intervalMs, 0.5)
    result.intervalP95 = percentile(stats.intervalMs, 0.95)
  }
  if (mode === "trace") {
    const busy = busyByThread(
      JSON.parse((await browser.stopTracing()).toString())
    )
    result.mainPerFrame = (busy.main ?? 0) / frames
    result.rasterGpuPerFrame = (busy.rasterGpu ?? 0) / frames
    result.mainCpuPerFrame = (busy.mainCpu ?? 0) / frames
    result.rasterGpuCpuPerFrame = (busy.rasterGpuCpu ?? 0) / frames
  }
  if (mode === "names") {
    const self = selfByName(
      JSON.parse((await browser.stopTracing()).toString())
    )
    result.top = Object.entries(self)
      .map(([name, ms]) => [name, ms / frames])
      .filter(([, ms]) => ms >= 0.05)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
  }
  if (mode === "heap") {
    const { profile } = await cdp.send("HeapProfiler.stopSampling")
    let allocatedBytes = 0
    const stack = [profile.head]
    for (let guard = 0; stack.length && guard < 1_000_000; guard += 1) {
      const node = stack.pop()
      if (/EngineSphere/.test(node.callFrame.url))
        allocatedBytes += node.selfSize
      stack.push(...node.children)
    }
    result.allocatedBytesPerFrame = allocatedBytes / frames
  }
  await context.close()
  return result
}

const timeFrames = async (browser, viewport) => ({
  ...(await measure(browser, viewport, "time")),
  ...(args.quick === "1" ? {} : await measure(browser, viewport, "trace")),
  ...(args.quick ? {} : await measure(browser, viewport, "heap")),
})

const shoot = async (browser, viewport, directory, tag) => {
  mkdirSync(directory, { recursive: true })
  for (const scheme of ["light", "dark"]) {
    const { context, page } = await openPage(
      browser,
      viewport,
      { freeze: true },
      scheme
    )
    await page.waitForTimeout(800)
    const path = join(directory, `${tag}-${viewport.name}-${scheme}.png`)
    await page.locator("#engine-sphere").screenshot({ path })
    console.log(`shot ${path}`)
    await context.close()
  }
}

// --gpu 1 runs canvas on the machine's GPU through ANGLE on Vulkan, which
// stands in for a laptop's integrated GPU; without it Chromium rasterises the
// canvas in software (SwiftShader), like a reader with no GPU.
const browser = await chromium.launch({
  args: [
    ...(args.gpu
      ? [
          "--enable-gpu",
          "--ignore-gpu-blocklist",
          "--use-angle=vulkan",
          "--enable-features=Vulkan",
        ]
      : []),
  ],
})
const format = (n) => (Number.isFinite(n) ? n.toFixed(2) : "n/a")
for (const viewport of VIEWPORTS) {
  if (args.only && !viewport.name.startsWith(args.only)) continue
  if (args.shots) {
    await shoot(browser, viewport, args.shots, args.tag ?? "shot")
    continue
  }
  const counts = args.quick ? {} : await countCalls(browser, viewport)
  if (args.quick === "names") {
    const { top } = await measure(browser, viewport, "names")
    console.log(`${viewport.name} self ms per frame by thread and event:`)
    for (const [name, ms] of top)
      console.log(`  ${ms.toFixed(2).padStart(7)}  ${name}`)
    continue
  }
  if (args.quick === "trace") {
    const traced = await measure(browser, viewport, "trace")
    console.log(
      `${viewport.name} main ${format(traced.mainPerFrame)} ms (cpu ${format(traced.mainCpuPerFrame)}), raster+GPU ${format(traced.rasterGpuPerFrame)} ms (cpu ${format(traced.rasterGpuCpuPerFrame)}) per frame`
    )
    continue
  }
  const timing = await timeFrames(browser, viewport)
  console.log(
    `\n${viewport.name}, ${args.gpu ? "GPU" : "software"}, CPU throttle ${throttleRate}x, ${timing.frames} frames${timing.stopped ? " (the loop stopped: still frame)" : ""}`
  )
  console.log(
    `  ratio (ms after navigation: ratio) ${timing.ratios.map(([ms, r]) => `${ms}: ${r}`).join(", ")}; load ${timing.loadedMs} ms`
  )
  console.log(
    `  script ms/frame     median ${format(timing.scriptMedian)}  p95 ${format(timing.scriptP95)}`
  )
  console.log(
    `  frame interval ms   median ${format(timing.intervalMedian)}  p95 ${format(timing.intervalP95)}`
  )
  console.log(
    `  main thread ms/frame (trace)       ${format(timing.mainPerFrame)} (cpu ${format(timing.mainCpuPerFrame)})`
  )
  console.log(
    `  raster+GPU threads ms/frame (trace) ${format(timing.rasterGpuPerFrame)} (cpu ${format(timing.rasterGpuCpuPerFrame)})`
  )
  console.log(
    `  JS bytes allocated/frame (sampled)  ${Math.round(timing.allocatedBytesPerFrame)}`
  )
  console.log(`  canvas calls/frame (median)         ${JSON.stringify(counts)}`)
}
await browser.close()
