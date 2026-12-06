import {
  ADVANCE_PX,
  ATLAS_OVERSAMPLE,
  BAND_COUNT,
  CELL_BLANK,
  CELL_HEIGHT_PX,
  CELL_WIDTH_PX,
  CORONA_SIZE,
  CRATE_CELLS,
  CRATE_COUNT,
  FONT_PX,
  GLYPH_COUNT_MAX,
  HOVER_PX,
  INNER,
  O_PATH,
  PERSPECTIVE,
  S_CENTRE_X,
  S_CENTRE_Y,
  S_CLOCK_S,
  S_COS_PITCH,
  S_COS_YAW,
  S_EXPLODE,
  S_PITCH,
  S_POINTER_X,
  S_POINTER_Y,
  S_PULSE,
  S_RADIUS_PX,
  S_SIN_PITCH,
  S_SIN_YAW,
  S_TIME_S,
  S_YAW,
  SCREEN_REACH,
  SHELLS,
  SKY_PARALLAX,
  SKY_STARS,
  STAR_SIZE,
  TAU,
  bandCrateCount,
  bandCrateFirst,
  bandFrame,
  bandRadius,
  bandShell,
  bandWidth,
  crateAtAngle,
  crateEdges,
  crateEndAngle,
  crateLocalMid,
  crateMidAngle,
  crateShell,
  crateStartAngle,
  renderGlyphAtlas,
  shellAxis,
  skyAlpha,
  skyGreen,
  skySize,
  skyTwinkle,
  skyX,
  skyY,
  skyZ,
  type SphereRenderer,
  type ThemePalette,
} from "./model"

// Tuned for high-speed Canvas 2D rendering on CPU/no-GPU machines.
const STEPS = 64
const POINT_COUNT = STEPS + 1
const CHUNK = 2
const TIE_EVERY = 4
const PIECES_PER_TIE = TIE_EVERY / CHUNK
const PIECES_PER_BAND = STEPS / CHUNK
const PIECE_COUNT = BAND_COUNT * PIECES_PER_BAND

// 32 discrete light levels keep paper->green transitions smooth while letting
// adjacent pieces merge fills and cutting fillStyle/strokeStyle state flips 3-4x.
const LIGHT_LEVELS = 32
const LIGHT = 0.78
const RIM_REACH = 0.64
const SEAM_WIDTH_PX = 1.6
const LAYER_MARGIN_PX = 24
const LAYER_GRID_PX = 4
const SKY_LEVELS = 16
const SKY_BUCKETS = (SKY_LEVELS + 1) * 2
const SKY_SHIFT_PX = 0.6
const SKY_FRAME_MS = 120
const RAY_SPIN_A = 0.06
const RAY_SPIN_B = -0.038

const STROKE_INK = 0
const STROKE_DEP = 1
const STROKE_STRONG = 2
const STROKE_RULE = 3
const STROKE_GLOW_STRONG = 4
const STROKE_GLOW_RULE = STROKE_GLOW_STRONG + LIGHT_LEVELS

// Shared unit circle for STEPS.
const stepCos = new Float64Array(POINT_COUNT)
const stepSin = new Float64Array(POINT_COUNT)
for (let step = 0; step < POINT_COUNT; step += 1) {
  const a = (step / STEPS) * TAU
  stepCos[step] = Math.cos(a)
  stepSin[step] = Math.sin(a)
}

// Piece metadata (proportional crate boundaries + seams + structural cross-ties).
const pieceBand = new Uint8Array(PIECE_COUNT)
const pieceCrate = new Uint8Array(PIECE_COUNT)
const pieceTie = new Uint8Array(PIECE_COUNT)
const pieceSeam = new Uint8Array(PIECE_COUNT)
for (let band = 0; band < BAND_COUNT; band += 1) {
  for (let idx = 0; idx < PIECES_PER_BAND; idx += 1) {
    const piece = band * PIECES_PER_BAND + idx
    const step = idx * CHUNK
    const aMid = ((step + CHUNK * 0.5) / STEPS) * TAU
    const c = crateAtAngle(band, aMid)
    const prevIdx = (idx - 1 + PIECES_PER_BAND) % PIECES_PER_BAND
    const prevA = ((prevIdx * CHUNK + CHUNK * 0.5) / STEPS) * TAU
    const prevC = crateAtAngle(band, prevA)
    pieceBand[piece] = band
    pieceCrate[piece] = c
    pieceTie[piece] = step % TIE_EVERY === 0 ? 1 : 0
    pieceSeam[piece] = c !== prevC ? 1 : 0
  }
}

// Seeded 1D smooth noise for organic solar plumes (kills static triangular cones).
function organicPlumeWeight(angle: number, seedOffset: number): number {
  const a = angle + seedOffset
  const w1 = 0.5 + 0.5 * Math.sin(a * 3 + Math.sin(a * 2 + seedOffset) * 1.1)
  const w2 =
    0.5 + 0.5 * Math.sin(a * 5 - Math.cos(a * 3 - seedOffset * 0.7) * 0.9)
  const w3 =
    0.5 + 0.5 * Math.sin(a * 9 + Math.sin(a * 4 + seedOffset * 1.9) * 0.8)
  return Math.pow(w1 * 0.45 + w2 * 0.35 + w3 * 0.2, 1.55)
}

export function createCanvas2DRenderer(
  canvas: HTMLCanvasElement,
  getPalette: () => ThemePalette
): SphereRenderer {
  const skyContext = canvas.getContext("2d")!
  const oPath = new Path2D(O_PATH)

  // Two compositor-driven organic corona layers behind the canvas + sphere layer over sky.
  const coronaFrame = document.createElement("div")
  coronaFrame.setAttribute("aria-hidden", "true")
  coronaFrame.style.cssText =
    "position:absolute;inset:0;overflow:hidden;pointer-events:none"
  const coronaA = document.createElement("canvas")
  coronaA.style.cssText =
    "position:absolute;left:50%;top:50%;will-change:transform,opacity"
  const coronaB = document.createElement("canvas")
  coronaB.style.cssText =
    "position:absolute;left:50%;top:50%;will-change:transform,opacity"
  coronaFrame.append(coronaA, coronaB)

  const sphereFrame = document.createElement("div")
  sphereFrame.setAttribute("aria-hidden", "true")
  sphereFrame.style.cssText =
    "position:absolute;inset:0;overflow:hidden;pointer-events:none"
  const sphereLayer = document.createElement("canvas")
  sphereLayer.style.cssText = "position:absolute"
  sphereFrame.append(sphereLayer)
  const context = sphereLayer.getContext("2d")!

  const coronaTurnA = coronaA.animate(
    [{ transform: "rotate(0turn)" }, { transform: "rotate(1turn)" }],
    { duration: 1000, fill: "both" }
  )
  const coronaTurnB = coronaB.animate(
    [{ transform: "rotate(0turn)" }, { transform: "rotate(1turn)" }],
    { duration: 1000, fill: "both" }
  )
  const coronaFade = coronaFrame.animate([{ opacity: 0.78 }, { opacity: 1 }], {
    duration: 1000,
    fill: "both",
  })
  coronaTurnA.pause()
  coronaTurnB.pause()
  coronaFade.pause()

  // Zero-alloc per-frame SoA buffers.
  const pointX = new Float32Array(BAND_COUNT * 2 * POINT_COUNT)
  const pointY = new Float32Array(BAND_COUNT * 2 * POINT_COUNT)
  const pointZ = new Float32Array(BAND_COUNT * 2 * POINT_COUNT)
  const viewFrame = new Float64Array(BAND_COUNT * 9)
  const pieceZ = new Float32Array(PIECE_COUNT)
  const pieceLight = new Float32Array(PIECE_COUNT)
  const pieceRim = new Float32Array(PIECE_COUNT)
  const pieceFillCode = new Uint16Array(PIECE_COUNT)
  const pieceStrokeCode = new Uint16Array(PIECE_COUNT)
  const halfPieces = new Uint16Array(PIECES_PER_BAND)

  // Glyphs (analytical tangents -> no 3x projections).
  const pieceGlyphHead = new Int16Array(PIECE_COUNT)
  const pieceGlyphTail = new Int16Array(PIECE_COUNT)
  const glyphNext = new Int16Array(GLYPH_COUNT_MAX)
  const glyphCell = new Uint8Array(GLYPH_COUNT_MAX)
  const glyphAlpha = new Float32Array(GLYPH_COUNT_MAX)
  const glyphRow = new Uint8Array(GLYPH_COUNT_MAX)
  const glyphMatrix = new Float32Array(GLYPH_COUNT_MAX * 6)
  let glyphCount = 0

  // Sky buffers.
  const skyScreenX = new Float32Array(SKY_STARS)
  const skyScreenY = new Float32Array(SKY_STARS)
  const skyBucket = new Uint8Array(SKY_STARS)
  const skyOrder = new Uint16Array(SKY_STARS)
  const bucketStart = new Uint16Array(SKY_BUCKETS + 1)

  // Dependency highlight bitmask & projected crate midpoints.
  const depFlag = new Uint8Array(CRATE_COUNT)
  const crateScreenX = new Float32Array(CRATE_COUNT)
  const crateScreenY = new Float32Array(CRATE_COUNT)

  // Theme color LUTs (rebuilt only on theme switch).
  const lightFill: string[] = []
  const glowRule: string[] = []
  const glowStrong: string[] = []
  const skyGreenFill: string[] = []
  let markRgbStr = "rgb(63, 145, 66)"
  let lutVersion = -1

  let width = 1
  let height = 1
  let ratio = 1
  let centreXPx = 0
  let layerLeftPx = 0
  let layerTopPx = 0
  let layerWidthPx = 0
  let layerHeightPx = 0
  let layerDx = 0
  let layerDy = 0

  let skyStale = true
  let skyTimeS = 0
  let skyYaw = 0
  let skyPitch = 0
  let attached = false

  let coronaKey = [0, 0, 0]
  let star: HTMLCanvasElement | null = null
  let starKey = [0, 0, 0]
  let atlas: HTMLCanvasElement | null = null
  let atlasKey = [0, 0, 0]

  const sameKey = (key: number[], size: number, pal: ThemePalette) =>
    key[0] === Math.round(size) && key[1] === ratio && key[2] === pal.version

  const greenRgba = (pal: ThemePalette, alpha: number) => {
    const [r, g, b] = pal.markBytes
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`
  }

  const mixGreen = (
    base: [number, number, number],
    mark: [number, number, number],
    a: number
  ) => {
    const t = Math.max(0, Math.min(1, a))
    const r = Math.round(base[0] + (mark[0] - base[0]) * t)
    const g = Math.round(base[1] + (mark[1] - base[1]) * t)
    const b = Math.round(base[2] + (mark[2] - base[2]) * t)
    return `rgb(${r}, ${g}, ${b})`
  }

  const syncLuts = (pal: ThemePalette) => {
    if (lutVersion === pal.version) return
    lutVersion = pal.version
    markRgbStr = `rgb(${pal.markBytes[0]}, ${pal.markBytes[1]}, ${pal.markBytes[2]})`
    for (let level = 0; level < LIGHT_LEVELS; level += 1) {
      const a = level / (LIGHT_LEVELS - 1)
      lightFill[level] = mixGreen(pal.paperBytes, pal.markBytes, a)
      glowRule[level] = mixGreen(pal.ruleBytes, pal.markBytes, a)
      glowStrong[level] = mixGreen(pal.strongBytes, pal.markBytes, a)
    }
    const dim = pal.dark ? 1 : 1.15
    for (let level = 0; level <= SKY_LEVELS; level += 1) {
      skyGreenFill[level] = greenRgba(pal, (level / SKY_LEVELS) * dim * 1.5)
    }
    skyStale = true
  }

  const lightLevel = (alpha: number) =>
    Math.round(Math.max(0, Math.min(1, alpha)) * (LIGHT_LEVELS - 1))

  const placeLayer = () => {
    const radius = Math.min(width * 0.46, height * 0.44)
    const reach = radius * (SCREEN_REACH * 1.45) + LAYER_MARGIN_PX
    const grid = LAYER_GRID_PX
    const right = Math.ceil(Math.min(width, centreXPx + reach) / grid)
    const bottom = Math.ceil(Math.min(height, height / 2 + reach) / grid)
    layerLeftPx = Math.max(0, Math.floor((centreXPx - reach) / grid)) * grid
    layerTopPx = Math.max(0, Math.floor((height / 2 - reach) / grid)) * grid
    layerWidthPx = Math.max(grid, right * grid - layerLeftPx)
    layerHeightPx = Math.max(grid, bottom * grid - layerTopPx)
    const st = sphereLayer.style
    st.left = layerLeftPx + "px"
    st.top = layerTopPx + "px"
    st.width = layerWidthPx + "px"
    st.height = layerHeightPx + "px"
    sphereLayer.width = Math.round(layerWidthPx * ratio)
    sphereLayer.height = Math.round(layerHeightPx * ratio)
    layerDx = -layerLeftPx * ratio
    layerDy = -layerTopPx * ratio
    context.setTransform(ratio, 0, 0, ratio, layerDx, layerDy)
  }

  // Organic multi-layer solar corona (two counter-rotating noise-modulated plume
  // sheets instead of uniform static cones).
  const buildCorona = (reach: number, pal: ThemePalette) => {
    if (sameKey(coronaKey, reach, pal)) return
    coronaKey = [Math.round(reach), ratio, pal.version]
    const size = Math.max(64, Math.ceil(reach))
    for (const el of [coronaA, coronaB]) {
      el.style.width = reach * 2 + "px"
      el.style.height = reach * 2 + "px"
      el.style.margin = -reach + "px"
      el.width = size
      el.height = size
    }

    const paintPlumes = (
      el: HTMLCanvasElement,
      seedOffset: number,
      includeHalo: boolean
    ) => {
      const g = el.getContext("2d")!
      g.clearRect(0, 0, size, size)
      const c = size / 2
      // Heavily blurred velvety volumetric plumes (baked once at setup -> zero per-frame blur cost!).
      g.save()
      g.filter = `blur(${Math.max(8, Math.round(size * 0.045))}px)`
      const lobes = 18
      const maxStr = pal.dark ? 0.34 : 0.22
      for (let i = 0; i < lobes; i += 1) {
        const ang = (i / lobes) * TAU + seedOffset * 0.3
        const w = organicPlumeWeight(ang, seedOffset)
        if (w < 0.12) continue
        const len = c * (0.46 + w * 0.44)
        const spread = 0.22 + w * 0.26
        const grad = g.createRadialGradient(c, c, c * 0.06, c, c, len)
        grad.addColorStop(0, greenRgba(pal, w * maxStr))
        grad.addColorStop(0.5, greenRgba(pal, w * maxStr * 0.38))
        grad.addColorStop(1, greenRgba(pal, 0))
        g.fillStyle = grad
        g.beginPath()
        g.moveTo(c, c)
        g.arc(c, c, len, ang - spread, ang + spread)
        g.closePath()
        g.fill()
      }
      g.restore()
      if (includeHalo) {
        const halo = g.createRadialGradient(c, c, 0, c, c, c)
        const s = pal.dark ? 0.58 : 0.34
        halo.addColorStop(0, greenRgba(pal, s))
        halo.addColorStop(0.16, greenRgba(pal, s * 0.68))
        halo.addColorStop(0.42, greenRgba(pal, s * 0.22))
        halo.addColorStop(0.75, greenRgba(pal, s * 0.05))
        halo.addColorStop(1, greenRgba(pal, 0))
        g.fillStyle = halo
        g.fillRect(0, 0, size, size)
      }
    }

    paintPlumes(coronaA, 0.4, true)
    paintPlumes(coronaB, 2.7, false)
  }

  // Boiling-style photosphere disc + incandescent chromosphere rim + Michroma `o` core.
  const buildStar = (size: number, pal: ThemePalette) => {
    if (star && sameKey(starKey, size, pal)) return star
    starKey = [Math.round(size), ratio, pal.version]
    const reach = size * 1.18
    const px = Math.ceil(reach * 2 * ratio)
    const sheet = star ?? document.createElement("canvas")
    sheet.width = px
    sheet.height = px
    const g = sheet.getContext("2d")!
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.clearRect(0, 0, reach * 2, reach * 2)

    const discR = size * 0.54
    // Velvety outer emerald arc-reactor bloom.
    const bloom = g.createRadialGradient(
      reach,
      reach,
      discR * 0.1,
      reach,
      reach,
      reach
    )
    bloom.addColorStop(
      0,
      pal.dark ? "rgba(220, 255, 226, 0.85)" : greenRgba(pal, 0.55)
    )
    bloom.addColorStop(0.35, greenRgba(pal, pal.dark ? 0.62 : 0.36))
    bloom.addColorStop(0.68, greenRgba(pal, pal.dark ? 0.2 : 0.12))
    bloom.addColorStop(1, greenRgba(pal, 0))
    g.fillStyle = bloom
    g.fillRect(0, 0, reach * 2, reach * 2)

    // Delicate concentric magnetic containment ring around the glowing 'o'.
    g.save()
    g.strokeStyle = greenRgba(pal, pal.dark ? 0.55 : 0.38)
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(reach, reach, discR * 0.92, 0, TAU)
    g.stroke()
    g.restore()

    // Glowing arc-reactor Michroma `o` core (no orange ball!).
    const oSize = size * 0.82
    g.save()
    g.translate(reach - oSize / 2, reach - oSize / 2)
    g.scale(oSize / 1000, oSize / 1000)
    g.shadowColor = greenRgba(pal, pal.dark ? 0.98 : 0.72)
    g.shadowBlur = size * 0.28 * ratio
    g.fillStyle = pal.dark ? "rgb(242, 255, 244)" : greenRgba(pal, 0.96)
    g.fill(oPath)
    g.restore()

    star = sheet
    return sheet
  }

  const buildAtlas = (pal: ThemePalette) => {
    if (atlas && sameKey(atlasKey, FONT_PX, pal)) return
    atlasKey = [FONT_PX, ratio, pal.version]
    atlas = renderGlyphAtlas(atlas, pal, ratio)
  }

  const turnFrame = (
    slot: number,
    shell: number,
    spinCos: number,
    spinSin: number,
    cosY: number,
    sinY: number,
    cosP: number,
    sinP: number
  ) => {
    const x = bandFrame[slot]
    const y = bandFrame[slot + 1]
    const z = bandFrame[slot + 2]
    const ax = shellAxis[shell * 3]
    const ay = shellAxis[shell * 3 + 1]
    const az = shellAxis[shell * 3 + 2]
    const d = (ax * x + ay * y + az * z) * (1 - spinCos)
    const tx = x * spinCos + (ay * z - az * y) * spinSin + ax * d
    const ty = y * spinCos + (az * x - ax * z) * spinSin + ay * d
    const tz = z * spinCos + (ax * y - ay * x) * spinSin + az * d
    const x1 = tx * cosY + tz * sinY
    const z1 = -tx * sinY + tz * cosY
    viewFrame[slot] = x1
    viewFrame[slot + 1] = ty * cosP - z1 * sinP
    viewFrame[slot + 2] = ty * sinP + z1 * cosP
  }

  // Halved projection math: computes ring centerline once, adds/subtracts constant half-width vector.
  const projectBand = (
    band: number,
    scalar: Float64Array,
    pointing: boolean,
    nearest: number,
    hoveredOut: Int32Array
  ): number => {
    const shell = bandShell[band]
    const spin = scalar[S_CLOCK_S] * SHELLS[shell].spin
    const sCos = Math.cos(spin)
    const sSin = Math.sin(spin)
    const cosY = scalar[S_COS_YAW]
    const sinY = scalar[S_SIN_YAW]
    const cosP = scalar[S_COS_PITCH]
    const sinP = scalar[S_SIN_PITCH]
    const f = band * 9
    turnFrame(f, shell, sCos, sSin, cosY, sinY, cosP, sinP)
    turnFrame(f + 3, shell, sCos, sSin, cosY, sinY, cosP, sinP)
    turnFrame(f + 6, shell, sCos, sSin, cosY, sinY, cosP, sinP)

    const shellExplode = (bandIdx: number, explode: number) => {
      if (explode <= 1e-4) return 0
      const sh = bandShell[bandIdx]
      const start = (2 - sh) * 0.2
      const raw = Math.max(0, Math.min(1, (explode - start) / 0.6))
      const t = raw * raw * (3 - 2 * raw)
      return t * (0.28 + sh * 0.14)
    }

    const r = bandRadius[band] + shellExplode(band, scalar[S_EXPLODE])
    const ux = viewFrame[f] * r
    const uy = viewFrame[f + 1] * r
    const uz = viewFrame[f + 2] * r
    const vx = viewFrame[f + 3] * r
    const vy = viewFrame[f + 4] * r
    const vz = viewFrame[f + 5] * r
    const hw = bandWidth[band] * r
    const nx = viewFrame[f + 6] * hw
    const ny = viewFrame[f + 7] * hw
    const nz = viewFrame[f + 8] * hw

    const radPx = scalar[S_RADIUS_PX]
    const cx = scalar[S_CENTRE_X]
    const cy = scalar[S_CENTRE_Y]
    const sideA = band * 2 * POINT_COUNT
    const sideB = sideA + POINT_COUNT

    for (let step = 0; step < STEPS; step += 1) {
      const c = stepCos[step]
      const s = stepSin[step]
      const bx = ux * c + vx * s
      const by = uy * c + vy * s
      const bz = uz * c + vz * s

      const az = bz + nz
      const scaleA = radPx / (1 - az * PERSPECTIVE)
      pointX[sideA + step] = cx + (bx + nx) * scaleA
      pointY[sideA + step] = cy - (by + ny) * scaleA
      pointZ[sideA + step] = az

      const bzb = bz - nz
      const scaleB = radPx / (1 - bzb * PERSPECTIVE)
      pointX[sideB + step] = cx + (bx - nx) * scaleB
      pointY[sideB + step] = cy - (by - ny) * scaleB
      pointZ[sideB + step] = bzb
    }
    // Step STEPS === step 0.
    pointX[sideA + STEPS] = pointX[sideA]
    pointY[sideA + STEPS] = pointY[sideA]
    pointZ[sideA + STEPS] = pointZ[sideA]
    pointX[sideB + STEPS] = pointX[sideB]
    pointY[sideB + STEPS] = pointY[sideB]
    pointZ[sideB + STEPS] = pointZ[sideB]

    const falloff = (INNER / r) ** 1.5
    const reach = radPx * RIM_REACH
    const reachSq = reach * reach
    const ptrX = scalar[S_POINTER_X]
    const ptrY = scalar[S_POINTER_Y]

    for (let index = 0; index < PIECES_PER_BAND; index += 1) {
      const piece = band * PIECES_PER_BAND + index
      const start = sideA + index * CHUNK
      const mid = start + 1
      const z = (pointZ[start] + pointZ[start + CHUNK]) * 0.5
      const facing = Math.max(-1, Math.min(1, z / r))
      const x = (pointX[mid] + pointX[mid + POINT_COUNT]) * 0.5
      const y = (pointY[mid] + pointY[mid + POINT_COUNT]) * 0.5
      pieceZ[piece] = z
      pieceLight[piece] = facing < 0 ? -facing * falloff : 0
      if (facing > 0) {
        const dx = x - cx
        const dy = y - cy
        const dSq = dx * dx + dy * dy
        if (dSq < reachSq) {
          const s = 1 - Math.sqrt(dSq) / reach
          pieceRim[piece] = s * s * falloff
        } else {
          pieceRim[piece] = 0
        }
        if (pointing && pointZ[mid] > 0) {
          const pdx = x - ptrX
          const pdy = y - ptrY
          const dist = pdx * pdx + pdy * pdy
          if (dist < nearest) {
            nearest = dist
            hoveredOut[0] = pieceCrate[piece]
          }
        }
      } else {
        pieceRim[piece] = 0
      }
    }
    return nearest
  }

  // Analytical glyph placement & tangent matrix (1 trig pair per crate instead of 4 per letter!).
  const placeNames = (scalar: Float64Array, hovered: number) => {
    glyphCount = 0
    pieceGlyphHead.fill(-1)
    const radPx = scalar[S_RADIUS_PX]
    const cx = scalar[S_CENTRE_X]
    const cy = scalar[S_CENTRE_Y]

    for (let band = 0; band < BAND_COUNT; band += 1) {
      const f = band * 9
      const shellExplode = (bandIdx: number, explode: number) => {
        if (explode <= 1e-4) return 0
        const sh = bandShell[bandIdx]
        const start = (2 - sh) * 0.2
        const raw = Math.max(0, Math.min(1, (explode - start) / 0.6))
        const t = raw * raw * (3 - 2 * raw)
        return t * (0.28 + sh * 0.14)
      }

      const r = bandRadius[band] + shellExplode(band, scalar[S_EXPLODE])
      const ux = viewFrame[f] * r
      const uy = viewFrame[f + 1] * r
      const uz = viewFrame[f + 2] * r
      const vx = viewFrame[f + 3] * r
      const vy = viewFrame[f + 4] * r
      const vz = viewFrame[f + 5] * r
      const nx = viewFrame[f + 6] * r
      const ny = viewFrame[f + 7] * r
      const nz = viewFrame[f + 8] * r
      const ringPx = radPx * r
      const invRingPx = 1 / ringPx
      const first = bandCrateFirst[band]
      const count = bandCrateCount[band]

      for (let ci = 0; ci < count; ci += 1) {
        const crate = first + ci
        const mid = crateMidAngle[crate]
        const cosM = Math.cos(mid)
        const sinM = Math.sin(mid)
        const mz = uz * cosM + vz * sinM
        const isHov = crate === hovered
        const isDep = depFlag[crate] === 1
        const front = mz / r
        const minFront = isHov ? 0.12 : isDep ? 0.22 : 0.34
        if (front <= minFront) continue

        const fade = Math.min(1, (front - minFront) / 0.34)
        // Tangent X at midpoint determines left-to-right reading direction.
        const tanX = -ux * sinM + vx * cosM
        const forward = tanX >= 0 ? 1 : -1

        const cells = CRATE_CELLS[crate]
        const maxArc = (crateEndAngle[crate] - crateStartAngle[crate]) * 0.85
        const stepAng = Math.min(
          ADVANCE_PX * invRingPx,
          maxArc / Math.max(1, cells.length)
        )
        const totalSpan = cells.length * stepAng
        const startAng = mid + forward * (-totalSpan * 0.5 + stepAng * 0.5)
        const dAng = forward * stepAng
        const stepC = Math.cos(dAng)
        const stepS = Math.sin(dAng)
        let c = Math.cos(startAng)
        let s = Math.sin(startAng)

        const row = isHov ? 1 : isDep ? 2 : 0
        const alpha = isHov
          ? Math.min(1, fade * 1.2)
          : isDep
            ? Math.min(1, fade * 1.1)
            : fade

        for (let li = 0; li < cells.length; li += 1) {
          const cell = cells[li]
          if (cell !== CELL_BLANK && glyphCount < GLYPH_COUNT_MAX) {
            const ang = startAng + li * dAng
            const turns = (((ang / TAU) % 1) + 1) % 1
            const pIdx = Math.floor((turns * STEPS) / CHUNK) % PIECES_PER_BAND
            const piece = band * PIECES_PER_BAND + pIdx

            // Position P(ang)
            const px3 = ux * c + vx * s
            const py3 = uy * c + vy * s
            const pz3 = uz * c + vz * s
            const invDen = 1 / (1 - pz3 * PERSPECTIVE)
            const sc = radPx * invDen
            const sx = cx + px3 * sc
            const sy = cy - py3 * sc

            // Exact analytical screen-space derivative along ring (d/d_arc) & across band (d/dk):
            const dpx = (-ux * s + vx * c) * forward
            const dpy = (-uy * s + vy * c) * forward
            const dpz = (-uz * s + vz * c) * forward
            const dpFactor = dpz * PERSPECTIVE * invDen
            const ax = (dpx + px3 * dpFactor) * sc * invRingPx
            const ay = -(dpy + py3 * dpFactor) * sc * invRingPx

            const nFactor = nz * PERSPECTIVE * invDen
            let bx = (nx + px3 * nFactor) * sc * invRingPx
            let by = -(ny + py3 * nFactor) * sc * invRingPx
            if (ax * by - ay * bx < 0) {
              bx = -bx
              by = -by
            }

            const g = glyphCount++
            glyphCell[g] = cell
            glyphAlpha[g] = alpha
            glyphRow[g] = row
            glyphNext[g] = -1
            const m = g * 6
            glyphMatrix[m] = ax * ratio
            glyphMatrix[m + 1] = ay * ratio
            glyphMatrix[m + 2] = bx * ratio
            glyphMatrix[m + 3] = by * ratio
            glyphMatrix[m + 4] = sx * ratio + layerDx
            glyphMatrix[m + 5] = sy * ratio + layerDy

            if (pieceGlyphHead[piece] < 0) pieceGlyphHead[piece] = g
            else glyphNext[pieceGlyphTail[piece]] = g
            pieceGlyphTail[piece] = g
          }
          // Angle-addition recurrence (zero Math.cos/sin inside letter loop!).
          const nc = c * stepC - s * stepS
          const ns = s * stepC + c * stepS
          c = nc
          s = ns
        }
      }
    }
  }

  const skyDue = (scalar: Float64Array) => {
    if (skyStale) return true
    const scale = Math.hypot(width, height) * 0.5
    const turn =
      (Math.abs(scalar[S_YAW] - skyYaw) +
        Math.abs(scalar[S_PITCH] - skyPitch)) *
      SKY_PARALLAX
    const twinkled = (scalar[S_TIME_S] - skyTimeS) * 1000
    return scale * turn >= SKY_SHIFT_PX || twinkled >= SKY_FRAME_MS
  }

  const drawSky = (scalar: Float64Array, pal: ThemePalette) => {
    const a = scalar[S_YAW] * SKY_PARALLAX
    const b = scalar[S_PITCH] * SKY_PARALLAX
    const cosA = Math.cos(a)
    const sinA = Math.sin(a)
    const cosB = Math.cos(b)
    const sinB = Math.sin(b)
    const scale = Math.hypot(width, height) * 0.5
    const shimmerTime = scalar[S_TIME_S] * 1.7
    bucketStart.fill(0)

    for (let starIdx = 0; starIdx < SKY_STARS; starIdx += 1) {
      const x = skyX[starIdx]
      const z = skyZ[starIdx]
      const x1 = x * cosA + z * sinA
      const z1 = -x * sinA + z * cosA
      const y2 = skyY[starIdx] * cosB - z1 * sinB
      const z2 = skyY[starIdx] * sinB + z1 * cosB
      const px = width * 0.5 + (x1 / (1 + z2)) * scale
      const py = height * 0.5 - (y2 / (1 + z2)) * scale
      let bucket = SKY_BUCKETS
      if (z2 >= -0.2 && px >= 0 && py >= 0 && px <= width && py <= height) {
        const phase = skyTwinkle[starIdx]
        const shimmer =
          phase < 0 ? 1 : 0.55 + 0.45 * Math.sin(shimmerTime + phase * 5)
        const level = Math.round(skyAlpha[starIdx] * shimmer * SKY_LEVELS)
        bucket = skyGreen[starIdx] * (SKY_LEVELS + 1) + level
        bucketStart[bucket + 1] += 1
      }
      skyBucket[starIdx] = bucket
      skyScreenX[starIdx] = px - skySize[starIdx] * 0.5
      skyScreenY[starIdx] = py - skySize[starIdx] * 0.5
    }
    for (let bucket = 0; bucket < SKY_BUCKETS; bucket += 1) {
      bucketStart[bucket + 1] += bucketStart[bucket]
    }
    for (let starIdx = 0; starIdx < SKY_STARS; starIdx += 1) {
      const bucket = skyBucket[starIdx]
      if (bucket < SKY_BUCKETS) {
        skyOrder[bucketStart[bucket]] = starIdx
        bucketStart[bucket] += 1
      }
    }
    for (let bucket = SKY_BUCKETS; bucket > 0; bucket -= 1) {
      bucketStart[bucket] = bucketStart[bucket - 1]
    }
    bucketStart[0] = 0

    skyTimeS = scalar[S_TIME_S]
    skyYaw = scalar[S_YAW]
    skyPitch = scalar[S_PITCH]
    skyStale = false
    skyContext.clearRect(0, 0, width, height)
    const dim = pal.dark ? 1 : 1.15
    for (let bucket = 0; bucket < SKY_BUCKETS; bucket += 1) {
      const first = bucketStart[bucket]
      const end = bucketStart[bucket + 1]
      if (first === end) continue
      const level = bucket % (SKY_LEVELS + 1)
      if (bucket > SKY_LEVELS) {
        skyContext.fillStyle = skyGreenFill[level]
      } else {
        skyContext.fillStyle = pal.ink
        skyContext.globalAlpha = Math.min(1, (level / SKY_LEVELS) * dim)
      }
      for (let i = first; i < end; i += 1) {
        const s = skyOrder[i]
        const sz = skySize[s]
        skyContext.fillRect(skyScreenX[s], skyScreenY[s], sz, sz)
      }
      skyContext.globalAlpha = 1
    }
  }

  const sortHalf = (count: number, codes: Uint16Array) => {
    for (let i = 1; i < count; i += 1) {
      const piece = halfPieces[i]
      const code = codes[piece]
      let j = i - 1
      while (j >= 0 && codes[halfPieces[j]] > code) {
        halfPieces[j + 1] = halfPieces[j]
        j -= 1
      }
      halfPieces[j + 1] = piece
    }
  }

  const pieceStart = (piece: number) =>
    pieceBand[piece] * 2 * POINT_COUNT + (piece % PIECES_PER_BAND) * CHUNK

  const strokeStyleFor = (code: number, pal: ThemePalette) => {
    if (code === STROKE_INK) return pal.ink
    if (code === STROKE_DEP) return markRgbStr
    if (code === STROKE_STRONG) return pal.strong
    if (code === STROKE_RULE) return pal.rule
    if (code < STROKE_GLOW_RULE) return glowStrong[code - STROKE_GLOW_STRONG]
    return glowRule[code - STROKE_GLOW_RULE]
  }

  const drawHalf = (band: number, near: boolean, pal: ThemePalette) => {
    let count = 0
    for (let idx = 0; idx < PIECES_PER_BAND; idx += 1) {
      const piece = band * PIECES_PER_BAND + idx
      if (pieceZ[piece] >= 0 === near) {
        halfPieces[count++] = piece
      }
    }
    if (count === 0) return

    // Fills (adjacent pairs between ties merge into 1 path).
    sortHalf(count, pieceFillCode)
    let code = -1
    for (let i = 0; i < count; i += 1) {
      const piece = halfPieces[i]
      if (pieceFillCode[piece] !== code) {
        code = pieceFillCode[piece]
        context.fillStyle = code === 0 ? pal.paper : lightFill[code - 1]
      }
      let steps = CHUNK
      if (
        piece % PIECES_PER_TIE === 0 &&
        i + 1 < count &&
        halfPieces[i + 1] === piece + 1 &&
        pieceFillCode[piece + 1] === code
      ) {
        steps = TIE_EVERY
        i += 1
      }
      const a = pieceStart(piece)
      const b = a + POINT_COUNT
      context.beginPath()
      context.moveTo(pointX[a], pointY[a])
      for (let k = 1; k <= steps; k += 1)
        context.lineTo(pointX[a + k], pointY[a + k])
      for (let k = steps; k >= 0; k -= 1)
        context.lineTo(pointX[b + k], pointY[b + k])
      context.fill()
    }

    // Strokes (batched 2-segment polylines per edge -> halves stroke() draw calls!).
    sortHalf(count, pieceStrokeCode)
    code = -1
    const isTruss = SHELLS[bandShell[band]].style === "truss"
    for (let i = 0; i < count; i += 1) {
      const piece = halfPieces[i]
      if (pieceStrokeCode[piece] !== code) {
        code = pieceStrokeCode[piece]
        context.strokeStyle = strokeStyleFor(code, pal)
      }
      const a = pieceStart(piece)
      const b = a + POINT_COUNT
      context.beginPath()
      context.moveTo(pointX[a], pointY[a])
      context.lineTo(pointX[a + 1], pointY[a + 1])
      context.lineTo(pointX[a + 2], pointY[a + 2])
      context.stroke()

      context.beginPath()
      context.moveTo(pointX[b], pointY[b])
      context.lineTo(pointX[b + 1], pointY[b + 1])
      context.lineTo(pointX[b + 2], pointY[b + 2])
      context.stroke()

      if (pieceTie[piece] === 1 && pieceSeam[piece] === 0) {
        context.beginPath()
        context.moveTo(pointX[a], pointY[a])
        context.lineTo(pointX[b], pointY[b])
        if (isTruss) {
          // Subtle diagonal Warren-truss brace on inner shell.
          context.moveTo(pointX[a], pointY[a])
          context.lineTo(pointX[b + CHUNK], pointY[b + CHUNK])
        }
        context.stroke()
      }
    }

    // Crate seam bulkheads.
    context.lineWidth = SEAM_WIDTH_PX
    context.strokeStyle = near ? pal.ink : pal.strong
    for (let i = 0; i < count; i += 1) {
      const piece = halfPieces[i]
      if (pieceSeam[piece] === 1) {
        const a = pieceStart(piece)
        context.beginPath()
        context.moveTo(pointX[a], pointY[a])
        context.lineTo(pointX[a + POINT_COUNT], pointY[a + POINT_COUNT])
        context.stroke()
      }
    }
    context.lineWidth = 1

    // Batched glyphs (1 single setTransform restore at end of half-band!).
    if (atlas) {
      const scale = ratio * ATLAS_OVERSAMPLE
      const sw = CELL_WIDTH_PX * scale
      const sh = CELL_HEIGHT_PX * scale
      let drewAny = false
      let lastAlpha = -1
      for (let i = 0; i < count; i += 1) {
        let g = pieceGlyphHead[halfPieces[i]]
        while (g >= 0) {
          drewAny = true
          const a = glyphAlpha[g]
          if (a !== lastAlpha) {
            lastAlpha = a
            context.globalAlpha = a
          }
          const m = g * 6
          context.setTransform(
            glyphMatrix[m],
            glyphMatrix[m + 1],
            glyphMatrix[m + 2],
            glyphMatrix[m + 3],
            glyphMatrix[m + 4],
            glyphMatrix[m + 5]
          )
          context.drawImage(
            atlas,
            glyphCell[g] * sw,
            glyphRow[g] * sh,
            sw,
            sh,
            -CELL_WIDTH_PX / 2,
            -CELL_HEIGHT_PX / 2,
            CELL_WIDTH_PX,
            CELL_HEIGHT_PX
          )
          g = glyphNext[g]
        }
      }
      if (drewAny) {
        context.setTransform(ratio, 0, 0, ratio, layerDx, layerDy)
        context.globalAlpha = 1
      }
    }
  }

  // Subtle quadratic Bezier dependency conduits on hover.
  const drawDependencyArcs = (
    scalar: Float64Array,
    hovered: number,
    pal: ThemePalette
  ) => {
    if (hovered < 0) return
    const edges = crateEdges[hovered]
    if (edges.length === 0) return
    const cx = scalar[S_CENTRE_X]
    const cy = scalar[S_CENTRE_Y]
    const radPx = scalar[S_RADIUS_PX]
    const cosY = scalar[S_COS_YAW]
    const sinY = scalar[S_SIN_YAW]
    const cosP = scalar[S_COS_PITCH]
    const sinP = scalar[S_SIN_PITCH]
    const clockS = scalar[S_CLOCK_S]

    // Project crate midpoints for hovered & connected crates.
    for (let c = 0; c < CRATE_COUNT; c += 1) {
      if (c !== hovered && depFlag[c] === 0) continue
      const shell = crateShell[c]
      const spin = clockS * SHELLS[shell].spin
      const sCos = Math.cos(spin)
      const sSin = Math.sin(spin)
      const ax = shellAxis[shell * 3]
      const ay = shellAxis[shell * 3 + 1]
      const az = shellAxis[shell * 3 + 2]
      const lx = crateLocalMid[c * 3]
      const ly = crateLocalMid[c * 3 + 1]
      const lz = crateLocalMid[c * 3 + 2]
      const d = (ax * lx + ay * ly + az * lz) * (1 - sCos)
      const tx = lx * sCos + (ay * lz - az * ly) * sSin + ax * d
      const ty = ly * sCos + (az * lx - ax * lz) * sSin + ay * d
      const tz = lz * sCos + (ax * ly - ay * lx) * sSin + az * d
      const x1 = tx * cosY + tz * sinY
      const z1 = -tx * sinY + tz * cosY
      const y2 = ty * cosP - z1 * sinP
      const z2 = ty * sinP + z1 * cosP
      const sc = radPx / (1 - z2 * PERSPECTIVE)
      crateScreenX[c] = cx + x1 * sc
      crateScreenY[c] = cy - y2 * sc
    }

    context.save()
    context.strokeStyle = greenRgba(pal, pal.dark ? 0.65 : 0.5)
    context.lineWidth = 1.25
    for (let i = 0; i < edges.length; i += 1) {
      const [dep, consumer] = edges[i]
      const ax = crateScreenX[dep]
      const ay = crateScreenY[dep]
      const bx = crateScreenX[consumer]
      const by = crateScreenY[consumer]
      // Bow gently away from centre so arcs never cut harshly across the `o` core.
      let mx = (ax + bx) * 0.5
      let my = (ay + by) * 0.5
      const dx = mx - cx
      const dy = my - cy
      const dist = Math.hypot(dx, dy) || 1
      const clear = radPx * STAR_SIZE * 1.4
      if (dist < clear) {
        mx = cx + (dx / dist) * clear
        my = cy + (dy / dist) * clear
      }
      context.beginPath()
      context.moveTo(ax, ay)
      context.quadraticCurveTo(mx, my, bx, by)
      context.stroke()
    }
    context.restore()
  }

  const nextTask = () => new Promise<void>((r) => setTimeout(r, 0))
  const hoveredOut = new Int32Array(1)

  const setup = async () => {
    const pal = getPalette()
    syncLuts(pal)
    await nextTask()
    buildAtlas(pal)
    await nextTask()
    const radius = Math.min(width * 0.46, height * 0.44)
    buildStar(radius * STAR_SIZE * 1.15, pal)
    await nextTask()
    buildCorona(radius * CORONA_SIZE, pal)
    await nextTask()
    if (!attached) {
      canvas.before(coronaFrame)
      canvas.style.position = "relative"
      canvas.after(sphereFrame)
      attached = true
    }
  }

  const resize = (w: number, h: number, r: number, cx: number) => {
    width = Math.max(1, w)
    height = Math.max(1, h)
    ratio = r
    centreXPx = cx
    coronaA.style.left = centreXPx + "px"
    coronaB.style.left = centreXPx + "px"
    // Cap sky canvas to 1x DPR: 1-2px specks look identical and cut pixel fill/upload by 4x!
    canvas.width = Math.round(width)
    canvas.height = Math.round(height)
    skyContext.setTransform(1, 0, 0, 1, 0, 0)
    skyStale = true
    placeLayer()
  }

  const onThemeChange = () => {
    lutVersion = -1
  }

  const render = (
    scalar: Float64Array,
    _prevHovered: number,
    pointing: boolean,
    dragging: boolean
  ): { hovered: number } => {
    const pal = getPalette()
    syncLuts(pal)
    buildAtlas(pal)

    hoveredOut[0] = -1
    let nearest = HOVER_PX * HOVER_PX
    for (let band = 0; band < BAND_COUNT; band += 1) {
      nearest = projectBand(
        band,
        scalar,
        pointing && !dragging,
        nearest,
        hoveredOut
      )
    }
    const hovered = dragging ? -1 : hoveredOut[0]

    depFlag.fill(0)
    if (hovered >= 0) {
      const edges = crateEdges[hovered]
      for (let i = 0; i < edges.length; i += 1) {
        const [d, c] = edges[i]
        depFlag[d === hovered ? c : d] = 1
      }
    }

    placeNames(scalar, hovered)

    const pulse = scalar[S_PULSE]
    for (let piece = 0; piece < PIECE_COUNT; piece += 1) {
      const light = pieceLight[piece]
      const near = pieceZ[piece] >= 0
      const crate = pieceCrate[piece]
      const depBoost = depFlag[crate] === 1 ? 0.25 : 0
      pieceFillCode[piece] =
        light > 0.02 || depBoost > 0
          ? 1 + lightLevel((light * LIGHT + depBoost) * pulse)
          : 0
      const glow = (light + pieceRim[piece]) * pulse
      let code = near ? STROKE_STRONG : STROKE_RULE
      if (crate === hovered) code = STROKE_INK
      else if (depFlag[crate] === 1) code = STROKE_DEP
      else if (glow > 0.03) {
        code = (near ? STROKE_GLOW_STRONG : STROKE_GLOW_RULE) + lightLevel(glow)
      }
      pieceStrokeCode[piece] = code
    }

    if (skyDue(scalar)) drawSky(scalar, pal)

    context.clearRect(layerLeftPx, layerTopPx, layerWidthPx, layerHeightPx)

    // Counter-rotating organic corona layers.
    buildCorona(scalar[S_RADIUS_PX] * CORONA_SIZE, pal)
    const turnsA = (scalar[S_TIME_S] * RAY_SPIN_A) / TAU
    const turnsB = (scalar[S_TIME_S] * RAY_SPIN_B) / TAU
    coronaTurnA.currentTime = (turnsA - Math.floor(turnsA)) * 1000
    coronaTurnB.currentTime = (turnsB - Math.floor(turnsB)) * 1000
    coronaFade.currentTime =
      Math.max(0, Math.min(1, (pulse - 0.9) / 0.2)) * 1000

    context.lineWidth = 1
    for (let band = BAND_COUNT - 1; band >= 0; band -= 1) {
      drawHalf(band, false, pal)
    }

    // Core star sprite between far and near bands.
    const starSize = scalar[S_RADIUS_PX] * STAR_SIZE * 1.15
    const sheet = buildStar(starSize, pal)
    const reach = starSize * 1.18
    context.globalAlpha = Math.min(1, pulse)
    context.drawImage(
      sheet,
      scalar[S_CENTRE_X] - reach,
      scalar[S_CENTRE_Y] - reach,
      reach * 2,
      reach * 2
    )
    context.globalAlpha = 1

    for (let band = 0; band < BAND_COUNT; band += 1) {
      drawHalf(band, true, pal)
    }

    drawDependencyArcs(scalar, hovered, pal)

    return { hovered }
  }

  const dispose = () => {
    coronaTurnA.cancel()
    coronaTurnB.cancel()
    coronaFade.cancel()
    coronaFrame.remove()
    sphereFrame.remove()
  }

  return {
    kind: "canvas2d",
    setup,
    resize,
    onThemeChange,
    render,
    dispose,
  }
}
