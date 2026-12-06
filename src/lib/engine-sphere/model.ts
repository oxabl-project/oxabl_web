import data from "@/data/crates.json"

export type Vec3 = readonly [number, number, number]

export type CrateInfo = {
  readonly name: string
  readonly description: string
  readonly lines: number
  readonly depth: number
  readonly deps: readonly number[]
}

export type ShellSpec = {
  readonly width: number
  readonly thickness: number
  readonly spin: number
  readonly axis: Vec3
  readonly bands: readonly Vec3[]
  readonly style: "truss" | "collector" | "telemetry"
}

export const TAU = Math.PI * 2

// The favicon's `o` (public/favicon.svg), in a 1000-unit box.
export const O_PATH =
  "M500 839.29Q390.5 839.29 313.9 828.23Q237.3 817.16 190.21 782.84Q143.12 748.51 121.56 679.86Q100 611.21 100 496.6Q100 385.39 121.56 318.44Q143.12 251.49 190.21 217.45Q237.3 183.4 313.9 172.06Q390.5 160.71 500 160.71Q610.07 160.71 686.38 172.06Q762.7 183.4 809.79 217.45Q856.88 251.49 878.44 318.44Q900 385.39 900 496.6Q900 611.21 878.44 679.86Q856.88 748.51 809.79 782.84Q762.7 817.16 686.38 828.23Q610.07 839.29 500 839.29ZM791.06 496.6Q791.06 415.46 782.84 366.67Q774.61 317.87 746.81 293.19Q719.01 268.51 660.28 260Q601.56 251.49 500 251.49Q399.01 251.49 340 260Q280.99 268.51 253.19 293.19Q225.39 317.87 217.16 366.67Q208.94 415.46 208.94 496.6Q208.94 580.57 217.16 631.06Q225.39 681.56 253.19 706.81Q280.99 732.06 340 740.28Q399.01 748.51 500 748.51Q601.56 748.51 660.28 740.28Q719.01 732.06 746.81 706.81Q774.61 681.56 782.84 631.06Q791.06 580.57 791.06 496.6Z"

// Three concentric megastructure shells ordered by dependency depth:
// inner containment trusses, middle collector arrays, outer telemetry rings.
export const SHELLS: readonly ShellSpec[] = [
  {
    width: 0.108,
    thickness: 0.036,
    spin: 0.145,
    axis: [0.3, 1, 0.2],
    style: "truss",
    bands: [
      [0.2, 1, 0.3],
      [1, -0.2, 0.4],
    ],
  },
  {
    width: 0.078,
    thickness: 0.026,
    spin: -0.095,
    axis: [-0.4, 1, 0.5],
    style: "collector",
    bands: [
      [-0.6, 0.5, 1],
      [0.7, 0.8, -0.3],
    ],
  },
  {
    width: 0.056,
    thickness: 0.019,
    spin: 0.058,
    axis: [0.2, 1, -0.3],
    style: "telemetry",
    bands: [
      [0, 1, -0.15],
      [1, 0.3, 0.6],
      [-0.5, 0.4, -1],
    ],
  },
]

export const INNER = 0.44
export const BAND_COUNT = SHELLS.reduce((n, s) => n + s.bands.length, 0)
export const CRATES: readonly CrateInfo[] = data.crates
export const CORE_CRATE: CrateInfo = data.core
export const CRATE_COUNT = CRATES.length

export const FONT_PX = 14.5
export const ADVANCE_PX = FONT_PX * 0.92
export const CELL_WIDTH_PX = Math.ceil(FONT_PX * 1.25)
export const CELL_HEIGHT_PX = Math.ceil(FONT_PX * 1.75)
export const ATLAS_OVERSAMPLE = 2
export const CELL_BLANK = 0xff

export const PERSPECTIVE = 0.17
export const PITCH_LIMIT = 1.2
export const FRICTION = 0.94
export const DRIFT = 0.036
export const EASE = 4.2
export const STAR_SIZE = 0.255
export const CORONA_SIZE = 1.38
export const HOVER_PX = 36
export const WIDE_MIN_PX = 1024
export const WIDE_CENTRE_X = 0.675
export const SKY_STARS = 1500
export const SKY_PARALLAX = 0.25
export const FRAME_MS_MIN = 10.5
export const SPIN_DELAY_MS = 4000
export const START_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "wheel",
  "scroll",
  "touchstart",
] as const

// Scalar state indices (zero heap boxing in animation loop).
export const S_TIME_S = 0
export const S_PULSE = 1
export const S_YAW = 2
export const S_PITCH = 3
export const S_YAW_VEL = 4
export const S_PITCH_VEL = 5
export const S_CLOCK_S = 6
export const S_PACE = 7
export const S_LAST_MS = 8
export const S_DRAWN_AT_MS = 9
export const S_DRAG_X = 10
export const S_DRAG_Y = 11
export const S_POINTER_X = 12
export const S_POINTER_Y = 13
export const S_RADIUS_PX = 14
export const S_CENTRE_X = 15
export const S_CENTRE_Y = 16
export const S_COS_YAW = 17
export const S_SIN_YAW = 18
export const S_COS_PITCH = 19
export const S_SIN_PITCH = 20
export const S_HOVER_BLEND = 21
export const S_PARALLAX_X = 22
export const S_PARALLAX_Y = 23
export const S_IGNITE_S = 24
export const S_EXPLODE = 25
export const S_EXPLODE_TARGET = 26
export const S_COUNT = 27

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error("EngineSphere: " + message)
}

export function normalize(v: Vec3): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2])
  return [v[0] / len, v[1] / len, v[2] / len]
}

export function cross(a: Vec3, b: Vec3): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

export function crateShortLabel(crate: CrateInfo): string {
  return crate.name
    .replace(/^oxabl_/, "")
    .replace(/_/g, " ")
    .toUpperCase()
}

const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ",")
const dependentCounts = new Uint8Array(CRATE_COUNT)
for (let c = 0; c < CRATE_COUNT; c += 1) {
  for (const dep of CRATES[c].deps) {
    if (dep >= 0 && dep < CRATE_COUNT) dependentCounts[dep] += 1
  }
}

export const formatReadout = (crate: CrateInfo, dependents = 0) => {
  const base = `${crate.name}: ${crate.description} / ${grouped(crate.lines)} lines`
  return dependents > 0
    ? `${base} · ${dependents} ${dependents === 1 ? "dependent" : "dependents"}`
    : base
}

export const CRATE_READOUTS = CRATES.map((c, i) =>
  formatReadout(c, dependentCounts[i])
)
export const CORE_READOUT = formatReadout(CORE_CRATE)

// Band geometry (constant for lifetime of page).
export const bandShell = new Uint8Array(BAND_COUNT)
export const bandRadius = new Float64Array(BAND_COUNT)
export const bandWidth = new Float64Array(BAND_COUNT)
export const bandThickness = new Float64Array(BAND_COUNT)
// Band basis vectors [ux, uy, uz, vx, vy, vz, nx, ny, nz] per band.
export const bandFrame = new Float64Array(BAND_COUNT * 9)
export const bandCrateFirst = new Uint8Array(BAND_COUNT)
export const bandCrateCount = new Uint8Array(BAND_COUNT)
export const shellAxis = new Float64Array(SHELLS.length * 3)

// Proportional crate angular spans along each band (weighted by log10(lines)).
export const crateBand = new Uint8Array(CRATE_COUNT)
export const crateShell = new Uint8Array(CRATE_COUNT)
export const crateStartAngle = new Float64Array(CRATE_COUNT)
export const crateEndAngle = new Float64Array(CRATE_COUNT)
export const crateMidAngle = new Float64Array(CRATE_COUNT)
// Band-local 3D midpoint of each crate (used for fast dependency conduit endpoints).
export const crateLocalMid = new Float32Array(CRATE_COUNT * 3)
// Band-local outward unit direction & deterministic stagger for disassembly animation.
export const crateOutDir = new Float32Array(CRATE_COUNT * 3)
export const crateExplodeStagger = new Float32Array(CRATE_COUNT)
export const crateExplodeAmp = new Float32Array(CRATE_COUNT)
export const crateExplodeAxial = new Float32Array(CRATE_COUNT)

// Expansion gap between neighbouring crate modules on a band (radians).
export const CRATE_GAP_RAD = 0.042

{
  let band = 0
  let dealt = 0
  for (let shell = 0; shell < SHELLS.length; shell += 1) {
    shellAxis.set(normalize(SHELLS[shell].axis), shell * 3)
    for (const raw of SHELLS[shell].bands) {
      const normal = normalize(raw)
      const u = normalize(
        cross(normal, Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])
      )
      const v = cross(normal, u)
      const take = Math.round(((band + 1) * CRATE_COUNT) / BAND_COUNT - dealt)
      assert(take > 0, "every band holds at least one crate")
      const r = INNER + (band * (1 - INNER)) / (BAND_COUNT - 1)
      bandShell[band] = shell
      bandRadius[band] = r
      bandWidth[band] = SHELLS[shell].width
      bandThickness[band] = SHELLS[shell].thickness
      bandFrame.set(u, band * 9)
      bandFrame.set(v, band * 9 + 3)
      bandFrame.set(normal, band * 9 + 6)
      bandCrateFirst[band] = dealt
      bandCrateCount[band] = take

      // Proportional angular span from real Rust LOC: log10 scale clamped with
      // a generous minimum so small crates like STYLE stay crisp & legible.
      const weights = new Float64Array(take)
      let weightSum = 0
      for (let i = 0; i < take; i += 1) {
        const c = CRATES[dealt + i]
        const w = Math.max(
          0.95,
          Math.min(2.35, Math.log10(Math.max(100, c.lines)) - 1.75)
        )
        weights[i] = w
        weightSum += w
      }
      let cursor = 0
      for (let i = 0; i < take; i += 1) {
        const idx = dealt + i
        const span = (weights[i] / weightSum) * TAU
        const start = cursor
        const end = i === take - 1 ? TAU : cursor + span
        const mid = (start + end) * 0.5
        crateBand[idx] = band
        crateShell[idx] = shell
        crateStartAngle[idx] = start
        crateEndAngle[idx] = end
        crateMidAngle[idx] = mid
        const cosM = Math.cos(mid)
        const sinM = Math.sin(mid)
        const ox = u[0] * cosM + v[0] * sinM
        const oy = u[1] * cosM + v[1] * sinM
        const oz = u[2] * cosM + v[2] * sinM
        crateLocalMid[idx * 3] = ox * r
        crateLocalMid[idx * 3 + 1] = oy * r
        crateLocalMid[idx * 3 + 2] = oz * r
        crateOutDir[idx * 3] = ox
        crateOutDir[idx * 3 + 1] = oy
        crateOutDir[idx * 3 + 2] = oz
        // Stagger by shell (outer detaches first / snaps back last!) + crate micro-offset.
        const fracInBand = take > 1 ? i / (take - 1) : 0.5
        // Normalized start delay in [0..0.46]: shell 2 starts earliest on disassemble
        // and finishes latest on reassemble so shells visibly build inside-out!
        crateExplodeStagger[idx] = (2 - shell) * 0.16 + fracInBand * 0.14
        crateExplodeAmp[idx] = 0.42 + shell * 0.22 + ((idx * 37) % 11) * 0.014
        crateExplodeAxial[idx] =
          (idx % 2 === 0 ? 1 : -1) * (0.09 + (idx % 3) * 0.035)
        cursor = end
      }

      dealt += take
      band += 1
    }
  }
  assert(band === BAND_COUNT, "every band initialized")
  assert(dealt === CRATE_COUNT, "every crate placed")
}

// Compute outer screen reach (for Canvas 2D layer sizing).
let maxReach = 0
for (let band = 0; band < BAND_COUNT; band += 1) {
  const outerR = bandRadius[band] + bandThickness[band] * 0.5
  maxReach = Math.max(maxReach, outerR * Math.hypot(1, bandWidth[band]))
}
export const SCREEN_REACH =
  maxReach / Math.sqrt(1 - (maxReach * PERSPECTIVE) ** 2)

// Workspace dependency graph (both upstream deps and downstream dependents).
export type DepEdge = readonly [number, number] // [dependency, consumer]
export const ALL_DEP_EDGES: readonly DepEdge[] = (() => {
  const edges: DepEdge[] = []
  for (let consumer = 0; consumer < CRATE_COUNT; consumer += 1) {
    for (const dep of CRATES[consumer].deps) {
      if (dep >= 0 && dep < CRATE_COUNT && dep !== consumer) {
        edges.push([dep, consumer])
      }
    }
  }
  return edges
})()

// Precomputed per-crate connected edges (both directions) for zero-alloc hover.
export const crateEdges: readonly (readonly DepEdge[])[] = Array.from(
  { length: CRATE_COUNT },
  (_, idx) => ALL_DEP_EDGES.filter(([d, c]) => d === idx || c === idx)
)

// Curated cross-shell pipeline edges for quiet idle pulses (foundation -> analysis -> surfaces).
export const IDLE_PULSE_EDGES: readonly DepEdge[] = ALL_DEP_EDGES.filter(
  ([d, c]) => crateShell[d] !== crateShell[c]
).filter((_, i, arr) => i % Math.max(1, Math.floor(arr.length / 8)) === 0)

// Find crate index on a band for any angle in [0, TAU).
export function crateAtAngle(band: number, angle: number): number {
  const a = ((angle % TAU) + TAU) % TAU
  const first = bandCrateFirst[band]
  const count = bandCrateCount[band]
  for (let i = 0; i < count; i += 1) {
    const idx = first + i
    if (a < crateEndAngle[idx]) return idx
  }
  return first + count - 1
}

// Glyph atlas metadata.
export const CRATE_LETTERS = CRATES.map((c) => [...crateShortLabel(c)])
export const GLYPH_COUNT_MAX = CRATE_LETTERS.reduce((n, l) => n + l.length, 0)
export const ATLAS_LETTERS = [...new Set(CRATE_LETTERS.flat())]
  .filter((ch) => ch !== " ")
  .sort()
export const CRATE_CELLS = CRATE_LETTERS.map((letters) =>
  Uint8Array.from(letters, (ch) =>
    ch === " " ? CELL_BLANK : ATLAS_LETTERS.indexOf(ch)
  )
)

// Seeded sky starfield split across 3 parallax depth layers (0.12x, 0.28x, 0.55x).
export const skyX = new Float32Array(SKY_STARS)
export const skyY = new Float32Array(SKY_STARS)
export const skyZ = new Float32Array(SKY_STARS)
export const skySize = new Float32Array(SKY_STARS)
export const skyAlpha = new Float32Array(SKY_STARS)
export const skyGreen = new Uint8Array(SKY_STARS)
export const skyTwinkle = new Float32Array(SKY_STARS)
export const skyDepth = new Float32Array(SKY_STARS)

{
  let seed = 0x0ab1
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  for (let i = 0; i < SKY_STARS; i += 1) {
    const y = rand() * 2 - 1
    const r = Math.sqrt(1 - y * y)
    const theta = rand() * TAU
    const dim = rand()
    const layerRoll = rand()
    const parallax = layerRoll > 0.88 ? 0.55 : layerRoll > 0.48 ? 0.28 : 0.12
    skyX[i] = Math.cos(theta) * r
    skyY[i] = y
    skyZ[i] = Math.sin(theta) * r
    skySize[i] = dim > 0.93 ? 2.5 : dim > 0.64 ? 1.6 : 1.05
    skyAlpha[i] =
      (0.18 + dim * dim * 0.64) *
      (parallax > 0.4 ? 1.15 : parallax < 0.2 ? 0.78 : 1.0)
    skyGreen[i] = rand() < 0.1 ? 1 : 0
    skyTwinkle[i] = rand() < 0.24 ? rand() * TAU : -1
    skyDepth[i] = parallax
  }
}

export type ThemePalette = {
  dark: boolean
  version: number
  ink: string
  muted: string
  rule: string
  strong: string
  paper: string
  paperSunk: string
  markHex: string
  font400: string
  font500: string
  // Normalized RGB [0..1] for WebGL2 and fast sRGB math.
  inkRgb: [number, number, number]
  mutedRgb: [number, number, number]
  ruleRgb: [number, number, number]
  strongRgb: [number, number, number]
  paperRgb: [number, number, number]
  paperSunkRgb: [number, number, number]
  markRgb: [number, number, number]
  warnRgb: [number, number, number]
  // Byte RGB [0..255] for Canvas 2D color LUTs.
  markBytes: [number, number, number]
  paperBytes: [number, number, number]
  ruleBytes: [number, number, number]
  strongBytes: [number, number, number]
}

export function createPaletteReader(canvas: HTMLCanvasElement) {
  const probe = document.createElement("canvas")
  probe.width = 1
  probe.height = 1
  const probeCtx = probe.getContext("2d", { willReadFrequently: true })!

  const toBytes = (cssColor: string): [number, number, number] => {
    probeCtx.clearRect(0, 0, 1, 1)
    probeCtx.fillStyle = cssColor
    probeCtx.fillRect(0, 0, 1, 1)
    const d = probeCtx.getImageData(0, 0, 1, 1).data
    return [d[0], d[1], d[2]]
  }
  const toNorm = (b: [number, number, number]): [number, number, number] => [
    b[0] / 255,
    b[1] / 255,
    b[2] / 255,
  ]

  const palette: ThemePalette = {
    dark: false,
    version: 0,
    ink: "",
    muted: "",
    rule: "",
    strong: "",
    paper: "",
    paperSunk: "",
    markHex: "#3f9142",
    font400: "",
    font500: "",
    inkRgb: [0.2, 0.2, 0.2],
    mutedRgb: [0.48, 0.48, 0.48],
    ruleRgb: [0.86, 0.86, 0.86],
    strongRgb: [0.72, 0.72, 0.72],
    paperRgb: [0.985, 0.985, 0.98],
    paperSunkRgb: [0.965, 0.965, 0.96],
    markRgb: [63 / 255, 145 / 255, 66 / 255],
    warnRgb: [0.88, 0.66, 0.24],
    markBytes: [63, 145, 66],
    paperBytes: [251, 251, 250],
    ruleBytes: [219, 219, 217],
    strongBytes: [184, 184, 181],
  }

  const refresh = (): ThemePalette => {
    const style = getComputedStyle(document.documentElement)
    const get = (name: string) => style.getPropertyValue(name).trim()
    palette.ink = get("--ink")
    palette.muted = get("--ink-muted")
    palette.rule = get("--rule")
    palette.strong = get("--rule-strong")
    palette.paper = get("--paper")
    palette.paperSunk = get("--paper-sunk") || palette.paper
    const font = getComputedStyle(canvas).fontFamily
    palette.font400 = `400 ${FONT_PX}px ${font}`
    palette.font500 = `500 ${FONT_PX}px ${font}`
    const hex = get("--mark").replace("#", "")
    if (/^[0-9a-f]{6}$/i.test(hex)) {
      palette.markHex = `#${hex}`
      palette.markBytes = [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ]
    }
    palette.dark = document.documentElement.classList.contains("dark")
    palette.paperBytes = toBytes(palette.paper)
    palette.ruleBytes = toBytes(palette.rule)
    palette.strongBytes = toBytes(palette.strong)
    palette.inkRgb = toNorm(toBytes(palette.ink))
    palette.mutedRgb = toNorm(toBytes(palette.muted))
    palette.ruleRgb = toNorm(palette.ruleBytes)
    palette.strongRgb = toNorm(palette.strongBytes)
    palette.paperRgb = toNorm(palette.paperBytes)
    palette.paperSunkRgb = toNorm(toBytes(palette.paperSunk))
    palette.markRgb = toNorm(palette.markBytes)
    const warnCss = get("--warn")
    palette.warnRgb = warnCss ? toNorm(toBytes(warnCss)) : [0.88, 0.66, 0.24]
    palette.version += 1
    return palette
  }

  return { palette, refresh }
}

// Builds a 3-row oversampled glyph atlas:
// row 0 = muted (400), row 1 = ink (500, hovered), row 2 = phosphor green (500, dependency).
export function renderGlyphAtlas(
  target: HTMLCanvasElement | null,
  palette: ThemePalette,
  ratio: number
): HTMLCanvasElement {
  const scale = ratio * ATLAS_OVERSAMPLE
  const sheet = target ?? document.createElement("canvas")
  sheet.width = Math.ceil(ATLAS_LETTERS.length * CELL_WIDTH_PX * scale)
  sheet.height = Math.ceil(3 * CELL_HEIGHT_PX * scale)
  const g = sheet.getContext("2d")!
  g.setTransform(scale, 0, 0, scale, 0, 0)
  g.clearRect(0, 0, sheet.width, sheet.height)
  g.textAlign = "center"
  g.textBaseline = "middle"
  const rows: readonly [string, string][] = [
    [palette.font400, palette.muted],
    [palette.font500, palette.ink],
    [
      palette.font500,
      `rgb(${palette.markBytes[0]}, ${palette.markBytes[1]}, ${palette.markBytes[2]})`,
    ],
  ]
  for (let row = 0; row < rows.length; row += 1) {
    g.font = rows[row][0]
    g.fillStyle = rows[row][1]
    for (let cell = 0; cell < ATLAS_LETTERS.length; cell += 1) {
      g.fillText(
        ATLAS_LETTERS[cell],
        (cell + 0.5) * CELL_WIDTH_PX,
        (row + 0.5) * CELL_HEIGHT_PX
      )
    }
  }
  return sheet
}

// Compute 3x3 column-major world rotation matrix for a shell (spin about axis, then view yaw & pitch).
export function computeShellMatrix(
  shell: number,
  clockS: number,
  cosYaw: number,
  sinYaw: number,
  cosPitch: number,
  sinPitch: number,
  out: Float32Array,
  offset: number
): void {
  const angle = clockS * SHELLS[shell].spin
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const t = 1 - c
  const ax = shellAxis[shell * 3]
  const ay = shellAxis[shell * 3 + 1]
  const az = shellAxis[shell * 3 + 2]

  // Rodrigues rotation matrix R_spin (rows r0, r1, r2).
  const r00 = c + ax * ax * t
  const r01 = ax * ay * t - az * s
  const r02 = ax * az * t + ay * s
  const r10 = ay * ax * t + az * s
  const r11 = c + ay * ay * t
  const r12 = ay * az * t - ax * s
  const r20 = az * ax * t - ay * s
  const r21 = az * ay * t + ax * s
  const r22 = c + az * az * t

  // View matrix V = R_pitch * R_yaw:
  // x1 = x * cosY + z * sinY
  // z1 = -x * sinY + z * cosY
  // y2 = y * cosP - z1 * sinP
  // z2 = y * sinP + z1 * cosP
  const v00 = cosYaw
  const v01 = 0
  const v02 = sinYaw
  const v10 = sinYaw * sinPitch
  const v11 = cosPitch
  const v12 = -cosYaw * sinPitch
  const v20 = -sinYaw * cosPitch
  const v21 = sinPitch
  const v22 = cosYaw * cosPitch

  // Column-major M = V * R_spin (for GLSL mat3 * vec3).
  out[offset + 0] = v00 * r00 + v01 * r10 + v02 * r20
  out[offset + 1] = v10 * r00 + v11 * r10 + v12 * r20
  out[offset + 2] = v20 * r00 + v21 * r10 + v22 * r20

  out[offset + 3] = v00 * r01 + v01 * r11 + v02 * r21
  out[offset + 4] = v10 * r01 + v11 * r11 + v12 * r21
  out[offset + 5] = v20 * r01 + v21 * r11 + v22 * r21

  out[offset + 6] = v00 * r02 + v01 * r12 + v02 * r22
  out[offset + 7] = v10 * r02 + v11 * r12 + v12 * r22
  out[offset + 8] = v20 * r02 + v21 * r12 + v22 * r22
}

// Analytical zero-allocation crate picking for WebGL2 (projects 48 sample points per band).
const PICK_SAMPLES = 48
const pickCos = new Float64Array(PICK_SAMPLES)
const pickSin = new Float64Array(PICK_SAMPLES)
for (let i = 0; i < PICK_SAMPLES; i += 1) {
  const a = ((i + 0.5) / PICK_SAMPLES) * TAU
  pickCos[i] = Math.cos(a)
  pickSin[i] = Math.sin(a)
}

// Computes per-crate band-local 3D offset vectors for staggered disassembly &
// inside-out shell-by-shell reassembly (zero allocations).
export function computeCrateOffsets(
  explode: number,
  outOffsets: Float32Array
): void {
  if (explode <= 1e-4) {
    outOffsets.fill(0)
    return
  }
  const window = 0.54
  for (let c = 0; c < CRATE_COUNT; c += 1) {
    const start = crateExplodeStagger[c]
    const raw = Math.max(0, Math.min(1, (explode - start) / window))
    // Smooth cubic ease with subtle mechanical settle.
    const t = raw * raw * (3 - 2 * raw)
    const amp = crateExplodeAmp[c] * t
    const axial = crateExplodeAxial[c] * t
    const b = crateBand[c] * 9
    const nx = bandFrame[b + 6]
    const ny = bandFrame[b + 7]
    const nz = bandFrame[b + 8]
    const o = c * 3
    outOffsets[o] = crateOutDir[o] * amp + nx * axial
    outOffsets[o + 1] = crateOutDir[o + 1] * amp + ny * axial
    outOffsets[o + 2] = crateOutDir[o + 2] * amp + nz * axial
  }
}

export function pickCrateFromMatrices(
  shellMats: Float32Array,
  pointerX: number,
  pointerY: number,
  centreX: number,
  centreY: number,
  radiusPx: number,
  crateOffsets?: Float32Array
): number {
  let best = -1
  let bestDistSq = HOVER_PX * HOVER_PX
  for (let band = 0; band < BAND_COUNT; band += 1) {
    const m = bandShell[band] * 9
    const f = band * 9
    const r = bandRadius[band]
    const ux0 = bandFrame[f]
    const uy0 = bandFrame[f + 1]
    const uz0 = bandFrame[f + 2]
    const vx0 = bandFrame[f + 3]
    const vy0 = bandFrame[f + 4]
    const vz0 = bandFrame[f + 5]

    for (let i = 0; i < PICK_SAMPLES; i += 1) {
      const c = pickCos[i]
      const s = pickSin[i]
      const crate = crateAtAngle(band, ((i + 0.5) / PICK_SAMPLES) * TAU)
      let lx = (ux0 * c + vx0 * s) * r
      let ly = (uy0 * c + vy0 * s) * r
      let lz = (uz0 * c + vz0 * s) * r
      if (crateOffsets) {
        const co = crate * 3
        lx += crateOffsets[co]
        ly += crateOffsets[co + 1]
        lz += crateOffsets[co + 2]
      }
      const x =
        shellMats[m] * lx + shellMats[m + 3] * ly + shellMats[m + 6] * lz
      const y =
        shellMats[m + 1] * lx + shellMats[m + 4] * ly + shellMats[m + 7] * lz
      const z =
        shellMats[m + 2] * lx + shellMats[m + 5] * ly + shellMats[m + 8] * lz
      if (z <= 0) continue
      const scale = radiusPx / (1 - z * PERSPECTIVE)
      const sx = centreX + x * scale
      const sy = centreY - y * scale
      const dx = sx - pointerX
      const dy = sy - pointerY
      const distSq = dx * dx + dy * dy
      if (distSq < bestDistSq) {
        bestDistSq = distSq
        best = crate
      }
    }
  }
  return best
}

export interface SphereRenderer {
  readonly kind: "webgl2" | "canvas2d"
  setup(): Promise<void>
  resize(width: number, height: number, ratio: number, centreX: number): void
  onThemeChange(): void
  render(
    scalar: Float64Array,
    hovered: number,
    pointing: boolean,
    dragging: boolean
  ): { hovered: number }
  dispose(): void
}
