import {
  ADVANCE_PX,
  ATLAS_LETTERS,
  BAND_COUNT,
  CELL_BLANK,
  CELL_HEIGHT_PX,
  CELL_WIDTH_PX,
  CORONA_SIZE,
  CRATE_CELLS,
  CRATE_COUNT,
  CRATE_GAP_RAD,
  IDLE_PULSE_EDGES,
  INNER,
  O_PATH,
  PERSPECTIVE,
  S_CENTRE_X,
  S_CENTRE_Y,
  S_CLOCK_S,
  S_COS_PITCH,
  S_COS_YAW,
  S_EXPLODE,
  S_IGNITE_S,
  S_PARALLAX_X,
  S_PARALLAX_Y,
  S_PITCH,
  S_POINTER_X,
  S_POINTER_Y,
  S_PULSE,
  S_RADIUS_PX,
  S_SIN_PITCH,
  S_SIN_YAW,
  S_TIME_S,
  S_YAW,
  SHELLS,
  SKY_STARS,
  STAR_SIZE,
  TAU,
  bandCrateCount,
  bandCrateFirst,
  bandFrame,
  bandRadius,
  bandShell,
  bandThickness,
  bandWidth,
  computeCrateOffsets,
  computeShellMatrix,
  crateEdges,
  crateEndAngle,
  crateLocalMid,
  crateMidAngle,
  crateShell,
  crateStartAngle,
  pickCrateFromMatrices,
  renderGlyphAtlas,
  skyAlpha,
  skyDepth,
  skyGreen,
  skySize,
  skyTwinkle,
  skyX,
  skyY,
  skyZ,
  type SphereRenderer,
  type ThemePalette,
} from "./model"

/* -------------------------------------------------------------------------- */
/* GLSL Shaders                                                               */
/* -------------------------------------------------------------------------- */

const PROJ_GLSL = /* glsl */ `
uniform vec2 uCentreNdc;
uniform vec2 uScaleNdc;
const float PERSPECTIVE = ${PERSPECTIVE};

vec4 projectWorld(vec3 w) {
  float invW = 1.0 - w.z * PERSPECTIVE;
  float cx = uCentreNdc.x * invW + w.x * uScaleNdc.x;
  float cy = uCentreNdc.y * invW + w.y * uScaleNdc.y;
  float cz = (-w.z * 0.48) * invW;
  return vec4(cx, cy, cz, invW);
}
`

const SKY_VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec3 aDir;
layout(location = 1) in vec4 aProp;  // size, alpha, green, twinklePhase
layout(location = 2) in float aDepth; // parallax multiplier (0.12, 0.28, 0.55)

uniform vec2 uViewport;
uniform float uRatio;
uniform float uYaw;
uniform float uPitch;
uniform float uTime;
uniform float uDark;

out float vAlpha;
out float vGreen;
out float vBright;

void main() {
  float a = uYaw * aDepth;
  float b = uPitch * aDepth;
  float cosA = cos(a);
  float sinA = sin(a);
  float cosB = cos(b);
  float sinB = sin(b);

  float x1 = aDir.x * cosA + aDir.z * sinA;
  float z1 = -aDir.x * sinA + aDir.z * cosA;
  float y2 = aDir.y * cosB - z1 * sinB;
  float z2 = aDir.y * sinB + z1 * cosB;

  if (z2 < -0.22) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }

  float scale = length(uViewport) * 0.5;
  float denom = 1.0 + z2;
  float sx = uViewport.x * 0.5 + (x1 / denom) * scale;
  float sy = uViewport.y * 0.5 - (y2 / denom) * scale;

  float ndcX = (sx / uViewport.x) * 2.0 - 1.0;
  float ndcY = 1.0 - (sy / uViewport.y) * 2.0;

  float shimmer = aProp.w < 0.0 ? 1.0 : (0.55 + 0.45 * sin(uTime * 1.7 + aProp.w * 5.0));
  float dim = uDark > 0.5 ? 1.0 : 1.15;
  vAlpha = clamp(aProp.y * shimmer * dim, 0.0, 1.0);
  vGreen = aProp.z;
  vBright = step(2.0, aProp.x);

  gl_Position = vec4(ndcX, ndcY, 0.99, 1.0);
  gl_PointSize = aProp.x * uRatio * 1.35;
}
`

const SKY_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in float vAlpha;
in float vGreen;
in float vBright;

uniform vec3 uInk;
uniform vec3 uMark;
uniform float uDark;

out vec4 outColor;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  float shape = smoothstep(1.0, 0.15, r);
  float crossGlint = exp(-abs(p.x) * 6.0) * exp(-abs(p.y) * 1.8) +
                     exp(-abs(p.y) * 6.0) * exp(-abs(p.x) * 1.8);
  float mask = mix(shape, clamp(shape + crossGlint * 0.38, 0.0, 1.0), vBright);
  vec3 col = mix(uInk, uMark, vGreen);
  float a = vAlpha * mask * (vGreen > 0.5 ? (uDark > 0.5 ? 1.35 : 1.25) : 1.0);
  outColor = vec4(col * a, a);
}
`

// Pass 0a: Bright solar emitter disc for the volumetric god-ray occlusion FBO.
const OCC_STAR_VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;

uniform vec2 uCentreNdc;
uniform vec2 uScaleNdc;
uniform float uEmitterRadius;

out vec2 vLocal;

void main() {
  vLocal = aCorner;
  vec2 ndc = uCentreNdc + aCorner * uEmitterRadius * uScaleNdc;
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`

const OCC_STAR_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec2 vLocal;

uniform float uPulse;
uniform float uIgnite;
uniform float uDark;
uniform vec3 uMark;

out vec4 outColor;

void main() {
  float r = length(vLocal);
  if (r > 1.0) discard;
  float core = pow(max(0.0, 1.0 - r), 1.3);
  float inner = exp(-r * r * 3.8);
  vec3 centerCol = uDark > 0.5 ? vec3(1.0, 0.95, 0.80) : vec3(0.82, 1.0, 0.86);
  vec3 greenField = uDark > 0.5 ? mix(uMark, vec3(0.42, 1.0, 0.52), 0.56) : uMark;
  vec3 col = mix(greenField, centerCol, clamp(inner * 0.9, 0.0, 1.0));
  float boost = (0.98 + 0.14 * uPulse) * (1.0 + uIgnite * 0.8);
  outColor = vec4(col * core * boost, 1.0);
}
`

// Pass 0b: Black occluder pass for near-side Dyson rings (carves shadow beams!).
const OCCLUDER_VERT = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec3 aPos;
layout(location = 2) in vec4 aMeta; // x=shell, y=crate

uniform mat3 uShellMat[3];
uniform vec3 uCrateOffset[${CRATE_COUNT}];
${PROJ_GLSL}

out float vWorldZ;

void main() {
  int shell = int(aMeta.x + 0.5);
  int crateIdx = int(aMeta.y + 0.5);
  vec3 wp = uShellMat[shell] * (aPos + uCrateOffset[crateIdx]);
  vWorldZ = wp.z;
  gl_Position = projectWorld(wp);
}
`

const OCCLUDER_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in float vWorldZ;
out vec4 outColor;

void main() {
  // Only rings in front of the star cast front volumetric shadow beams!
  if (vWorldZ < -0.04) discard;
  outColor = vec4(0.0, 0.0, 0.0, 1.0);
}
`

// Pass 7: Screen-space volumetric god-rays (32-tap radial light scattering).
const GODRAY_VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;
out vec2 vUv;

void main() {
  vUv = aCorner * 0.5 + 0.5;
  gl_Position = vec4(aCorner, 0.0, 1.0);
}
`

const GODRAY_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;

uniform sampler2D uOccTex;
uniform vec2 uCentreUv;
uniform vec2 uAspect;
uniform float uDark;
uniform float uIgnite;
uniform vec3 uMark;

out vec4 outColor;

// Interleaved gradient noise removes banding along radial light shafts.
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  const int SAMPLES = 32;
  const float DENSITY = 0.94;
  const float DECAY = 0.945;
  const float WEIGHT = 0.065;

  vec2 delta = (vUv - uCentreUv) * (DENSITY / float(SAMPLES));
  float jitter = ign(gl_FragCoord.xy);
  vec2 coord = vUv - delta * jitter;

  vec3 accum = vec3(0.0);
  float illum = 1.0;

  for (int i = 0; i < SAMPLES; i++) {
    coord -= delta;
    vec3 samp = texture(uOccTex, clamp(coord, vec2(0.001), vec2(0.999))).rgb;
    accum += samp * illum * WEIGHT;
    illum *= DECAY;
  }

  // Smooth circular falloff around the sphere AND a soft center notch so
  // additive god-rays erupt from the limb without washing out the 'o' core in dark mode!
  vec2 dAspect = (vUv - uCentreUv) * uAspect;
  float dist = length(dAspect);
  float radialFade = smoothstep(0.88, 0.1, dist);
  float coreProtect = uDark > 0.5 ? mix(0.24, 1.0, smoothstep(0.04, 0.14, dist)) : 1.0;
  accum *= radialFade * coreProtect;

  // Shift outer shafts subtly toward emerald containment light while inner flares stay warm-white.
  vec3 greenTint = uDark > 0.5 ? mix(uMark, vec3(0.45, 1.0, 0.55), 0.52) : uMark;
  float outerMix = smoothstep(0.08, 0.46, dist);
  vec3 shaftCol = mix(accum, vec3(length(accum) * 0.58) * greenTint * 1.45, outerMix * 0.65);

  float intensity = (uDark > 0.5 ? 0.95 : 0.42) * (1.0 + uIgnite * 0.55);
  vec3 finalRgb = shaftCol * intensity;

  if (uDark > 0.5) {
    // Additive HDR volumetric shafts on dark ground.
    outColor = vec4(finalRgb, 1.0);
  } else {
    // Refined emerald-tinted shafts over light architectural paper.
    float a = clamp(max(finalRgb.r, max(finalRgb.g, finalRgb.b)), 0.0, 0.48);
    outColor = vec4(mix(uMark, vec3(0.32, 0.78, 0.42), 0.35) * a, a);
  }
}
`

const CORONA_VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;

uniform vec2 uCentreNdc;
uniform vec2 uScaleNdc;
uniform float uCoronaRadius;

out vec2 vPos;

void main() {
  vPos = aCorner * uCoronaRadius;
  vec2 ndc = uCentreNdc + vPos * uScaleNdc;
  gl_Position = vec4(ndc, 0.98, 1.0);
}
`

const CORONA_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vPos;

uniform float uTime;
uniform float uPulse;
uniform float uIgnite;
uniform float uDark;
uniform vec3 uMark;
uniform float uStarRadius;
uniform float uCoronaRadius;

out vec4 outColor;

float hash2(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
    mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = rot * p * 2.02 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

void main() {
  float r = length(vPos);
  float rn = r / uCoronaRadius;
  if (rn >= 1.0) discard;

  float sr = r / uStarRadius;
  vec2 dir = r > 1e-4 ? vPos / r : vec2(1.0, 0.0);

  float t1 = uTime * 0.1;
  float t2 = -uTime * 0.07;
  mat2 rot1 = mat2(cos(t1), -sin(t1), sin(t1), cos(t1));
  mat2 rot2 = mat2(cos(t2), -sin(t2), sin(t2), cos(t2));
  vec2 d1 = rot1 * dir;
  vec2 d2 = rot2 * dir;

  // Silky diffused coronal mist (no hard wedges).
  float swirl = fbm2(d2 * 1.8 + vec2(rn * 1.4 - uTime * 0.12, 2.1));
  float wispA = fbm2(d1 * 1.65 + vec2(swirl * 0.9 - uTime * 0.14, rn * 1.15));
  float wispB = fbm2(d2 * 2.3 - vec2(rn * 1.1 + uTime * 0.09, swirl * 0.7));
  float softWisps = smoothstep(0.24, 0.92, wispA * 0.58 + wispB * 0.46);

  // Subtle horizontal telescope anamorphic flare.
  float flareH = exp(-abs(vPos.y) * 11.5) * exp(-abs(vPos.x) * 2.5);
  float opticalFlare = flareH * 0.42 * pow(max(0.0, 1.0 - rn), 1.5);

  float chromo = exp(-max(0.0, sr - 0.92) * 3.1);
  float edgeFade = pow(max(0.0, 1.0 - rn), 2.4);
  float innerGlow = exp(-rn * 4.4) * edgeFade;
  float outerMist = exp(-rn * 2.0) * edgeFade * (0.34 + 0.66 * softWisps);

  float energy = (innerGlow * 0.78 + outerMist * 0.52 + chromo * 0.76 + opticalFlare) * uPulse * (1.0 + uIgnite * 0.45);

  // Dark mode: warm white-gold flare transitioning into emerald containment aura.
  // Light mode: crisp emerald-mint arc-reactor aura on warm architectural paper.
  vec3 coreGlow   = uDark > 0.5 ? vec3(1.0, 0.95, 0.80) : vec3(0.84, 1.0, 0.88);
  vec3 fieldGreen = uDark > 0.5 ? mix(uMark, vec3(0.40, 0.96, 0.50), 0.52) : mix(uMark, vec3(0.30, 0.80, 0.36), 0.35);
  vec3 deepGreen  = uDark > 0.5 ? uMark * 0.72 : uMark;

  vec3 col = mix(deepGreen, fieldGreen, clamp(outerMist * 1.2 + chromo * 0.5, 0.0, 1.0));
  col = mix(col, coreGlow, clamp(chromo * 0.72 + opticalFlare * 0.65, 0.0, 1.0));

  float strength = uDark > 0.5 ? 0.74 : 0.42;
  float alpha = clamp(energy * strength, 0.0, uDark > 0.5 ? 0.9 : 0.58);
  outColor = vec4(col * alpha, alpha);
}
`

const STAR_VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;

uniform vec2 uCentreNdc;
uniform vec2 uScaleNdc;
uniform float uStarRadius;

out vec2 vLocal;

void main() {
  vLocal = aCorner;
  vec2 worldXY = aCorner * uStarRadius;
  vec2 ndc = uCentreNdc + worldXY * uScaleNdc;
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`

// Theme-adaptive core:
// - Dark mode: blazing white-gold-yellow fusion star wrapped in an emerald
//   containment rim with a crisp Michroma 'o' iris.
// - Light mode: glowing emerald arc-reactor 'o' core with swirling plasma
//   vortex and concentric containment rings (stays luminous on warm paper).
const STAR_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec2 vLocal;

uniform float uTime;
uniform float uPulse;
uniform float uIgnite;
uniform float uDark;
uniform vec3 uMark;
uniform vec3 uInk;
uniform float uStarRadius;
uniform float uYaw;
uniform float uPitch;
uniform sampler2D uOMask;

out vec4 outColor;

float hash2(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
    mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = rot * p * 2.04 + vec2(11.3, 27.1);
    a *= 0.5;
  }
  return v;
}

float hash3(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(hash3(i + vec3(0, 0, 0)), hash3(i + vec3(1, 0, 0)), f.x),
      mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x),
      f.y
    ),
    mix(
      mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
      mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x),
      f.y
    ),
    f.z
  );
}

float fbm3(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise3(p);
    p = p * 2.06 + vec3(13.7, -9.2, 21.4);
    a *= 0.5;
  }
  return v;
}

void main() {
  float r2 = dot(vLocal, vLocal);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  float nz = sqrt(max(0.0, 1.0 - r2));

  if (uDark > 0.5) {
    // --- DARK MODE: Blazing White-Gold Fusion Star + Emerald Containment Rim ---
    vec3 N = vec3(vLocal.x, vLocal.y, nz);
    float worldZ = nz * uStarRadius;
    gl_FragDepth = 0.5 + 0.5 * (-worldZ * 0.48);

    float spin = uTime * (0.28 + 0.18 * (1.0 - N.y * N.y)) - uYaw * 0.35;
    float cs = cos(spin);
    float sn = sin(spin);
    vec3 P = vec3(N.x * cs + N.z * sn, N.y, -N.x * sn + N.z * cs);
    float cp = cos(-uPitch * 0.25);
    float sp = sin(-uPitch * 0.25);
    P = vec3(P.x, P.y * cp - P.z * sp, P.y * sp + P.z * cp);

    vec3 q = vec3(
      fbm3(P * 2.8 + vec3(uTime * 0.18, 0.0, 0.0)),
      fbm3(P * 2.8 + vec3(5.2, -uTime * 0.14, 1.3)),
      fbm3(P * 2.8 + vec3(1.7, 9.2, uTime * 0.16))
    );
    float turb = fbm3(P * 4.2 + q * 1.65 + vec3(uTime * 0.12, -uTime * 0.09, 0.0));
    float fine = noise3(P * 11.0 + q * 2.2 - vec3(0.0, uTime * 0.28, 0.0));
    float plasma = clamp(turb * 0.78 + fine * 0.28, 0.0, 1.0);
    float ridges = pow(smoothstep(0.3, 0.86, plasma), 1.3);

    vec3 deepAmber  = vec3(0.90, 0.50, 0.12);
    vec3 warmGold   = vec3(1.0, 0.82, 0.44);
    vec3 whiteHot   = vec3(1.0, 0.99, 0.93);
    vec3 greenField = vec3(0.38, 1.0, 0.48);

    float centerHeat = pow(nz, 0.85);
    vec3 col = mix(deepAmber, warmGold, smoothstep(0.16, 0.68, plasma));
    col = mix(col, whiteHot, clamp(centerHeat * 0.74 + ridges * 0.56, 0.0, 1.0));

    float rim = pow(1.0 - nz, 2.2);
    float rimShimmer = 0.75 + 0.25 * sin(uTime * 3.5 + P.y * 8.0);
    col = mix(col, greenField, clamp(rim * 0.92 * rimShimmer, 0.0, 0.9));
    col = mix(col, vec3(0.86, 1.0, 0.88), pow(1.0 - nz, 5.2) * 0.85);
    col *= (0.95 + 0.09 * uPulse + uIgnite * 0.32);

    vec2 oUv = vec2(vLocal.x * 0.5 / 0.60 + 0.5, 0.5 - vLocal.y * 0.5 / 0.60);
    float oAlpha = 0.0;
    float oEdge = 0.0;
    if (oUv.x >= 0.0 && oUv.x <= 1.0 && oUv.y >= 0.0 && oUv.y <= 1.0) {
      oAlpha = texture(uOMask, oUv).a;
      float oNear = max(
        max(texture(uOMask, oUv + vec2(0.015, 0.0)).a, texture(uOMask, oUv - vec2(0.015, 0.0)).a),
        max(texture(uOMask, oUv + vec2(0.0, 0.015)).a, texture(uOMask, oUv - vec2(0.0, 0.015)).a)
      );
      oEdge = clamp(oNear - oAlpha, 0.0, 1.0);
    }
    col = mix(col, vec3(1.0, 1.0, 0.95), oEdge * 0.9);
    col = mix(col, vec3(0.04, 0.11, 0.05), oAlpha * 0.88);

    float aa = smoothstep(1.0, 0.955, r);
    outColor = vec4(col * aa, aa);
  } else {
    // --- LIGHT MODE: Glowing Emerald Arc-Reactor 'o' Core ---
    float worldZ = nz * uStarRadius * 0.55;
    gl_FragDepth = 0.5 + 0.5 * (-worldZ * 0.48);

    vec2 oUv = vec2(vLocal.x * 0.5 / 0.72 + 0.5, 0.5 - vLocal.y * 0.5 / 0.72);
    float oBody = 0.0;
    float oBloom = 0.0;
    if (oUv.x >= 0.0 && oUv.x <= 1.0 && oUv.y >= 0.0 && oUv.y <= 1.0) {
      oBody = texture(uOMask, oUv).a;
      float spread = 0.045;
      float sum = oBody * 2.0;
      for (int i = 0; i < 8; i++) {
        float ang = float(i) * 0.78539816;
        vec2 off = vec2(cos(ang), sin(ang));
        sum += texture(uOMask, clamp(oUv + off * spread, vec2(0.0), vec2(1.0))).a;
        sum += texture(uOMask, clamp(oUv + off * spread * 2.2, vec2(0.0), vec2(1.0))).a * 0.55;
      }
      oBloom = clamp(sum / 11.5, 0.0, 1.0);
    }

    float angle = atan(vLocal.y, vLocal.x);
    float swirlAng = angle + uTime * 1.15 - r * 3.8 + uYaw * 0.6;
    vec2 swirlP = vec2(cos(swirlAng), sin(swirlAng)) * (r * 3.4);
    float vortexA = fbm2(swirlP + vec2(uTime * 0.45, -uTime * 0.35));
    float vortexB = fbm2(swirlP * 1.8 - vec2(uTime * 0.3, uTime * 0.5) + vortexA * 1.3);
    float plasma = pow(smoothstep(0.2, 0.88, vortexA * 0.55 + vortexB * 0.55), 1.25);

    float cavity = exp(-r2 * 5.2);
    float spark = exp(-r2 * 26.0) * (0.85 + 0.35 * sin(uTime * 5.2));
    float ring1 = exp(-pow((r - 0.78) * 34.0, 2.0)) * (0.55 + 0.45 * sin(angle * 3.0 - uTime * 2.4));
    float ring2 = exp(-pow((r - 0.90) * 44.0, 2.0)) * (0.4 + 0.6 * sin(angle * 5.0 + uTime * 1.7));

    float energyBoost = (0.94 + 0.1 * uPulse) * (1.0 + uIgnite * 0.5);
    vec3 emerald  = mix(uMark, vec3(0.24, 0.76, 0.32), 0.35);
    vec3 neonMint = vec3(0.68, 1.0, 0.74);
    vec3 whiteHot = vec3(0.98, 1.0, 0.99);

    float haloAlpha = clamp(
      (cavity * (0.42 + 0.58 * plasma) + oBloom * 0.85 + ring1 * 0.45 + ring2 * 0.28 + spark * 0.9) * smoothstep(1.0, 0.72, r),
      0.0,
      1.0
    );
    vec3 col = mix(emerald, neonMint, clamp(plasma * 0.8 + oBloom * 0.5 + ring1 * 0.6, 0.0, 1.0));
    col = mix(col, whiteHot, clamp(spark * 0.95 + oBloom * 0.45, 0.0, 1.0));

    vec3 oCoreCol = mix(emerald * 0.82, mix(uMark, uInk, 0.18), 0.35 - 0.2 * plasma);
    oCoreCol = mix(oCoreCol, vec3(0.86, 1.0, 0.88), spark * 0.35);
    col = mix(col, oCoreCol, oBody);
    col *= energyBoost;

    float alpha = max(haloAlpha * 0.78, oBody);
    if (alpha < 0.01) discard;
    outColor = vec4(col * alpha, alpha);
  }
}
`

const DYSON_VERT = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
layout(location = 2) in vec4 aMeta; // x=shell, y=crate, z=faceType, w=ringAngleNorm [0..1]
layout(location = 3) in vec2 aUV;   // panel-local [0..1] UV

uniform mat3 uShellMat[3];
uniform vec3 uCrateOffset[${CRATE_COUNT}];
${PROJ_GLSL}

out vec3 vWorldPos;
out vec3 vWorldNorm;
out vec2 vUV;
out float vShell;
out float vCrate;
out float vFaceType;
out float vAngleNorm;

void main() {
  int shell = int(aMeta.x + 0.5);
  int crateIdx = int(aMeta.y + 0.5);
  mat3 M = uShellMat[shell];
  vec3 wp = M * (aPos + uCrateOffset[crateIdx]);
  vec3 wn = normalize(M * aNorm);

  vWorldPos = wp;
  vWorldNorm = wn;
  vUV = aUV;
  vShell = aMeta.x;
  vCrate = aMeta.y;
  vFaceType = aMeta.z;
  vAngleNorm = aMeta.w;

  gl_Position = projectWorld(wp);
}
`

const DYSON_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

in vec3 vWorldPos;
in vec3 vWorldNorm;
in vec2 vUV;
in float vShell;
in float vCrate;
in float vFaceType;
in float vAngleNorm;

uniform vec3 uPaper;
uniform vec3 uPaperSunk;
uniform vec3 uInk;
uniform vec3 uRule;
uniform vec3 uStrong;
uniform vec3 uMark;
uniform vec3 uWarn;
uniform float uDark;
uniform float uTime;
uniform float uPulse;
uniform float uIgnite;
uniform float uStarRadius;
uniform float uHoverCrate;
uniform uint uDepMask;
uniform float uSparkCrate;
uniform float uSparkPhase; // 0..1: 0..0.55 amber diagnostic, 0.55..1.0 resolves to green!

out vec4 outColor;

void main() {
  vec3 N = normalize(vWorldNorm);
  vec3 V = vec3(0.0, 0.0, 1.0);
  float distFromStar = max(0.2, length(vWorldPos));
  vec3 toStar = -vWorldPos / distFromStar;
  float falloff = pow(${INNER} / distFromStar, 1.25);

  // Strong, unmistakable inner-face starlight bounce (no flat black cutouts!).
  float starDot = max(0.0, dot(N, toStar));
  float shimmer = 0.90 + 0.10 * sin(uTime * 3.1 + vWorldPos.x * 5.0 + vWorldPos.y * 4.0);
  float starLight = starDot * falloff * uPulse * shimmer;

  // Grazing Fresnel rim on outer faces so dark hulls pop cleanly from deep space.
  float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.2);

  // Backlit solar transit diffraction glow when passing in front of the star.
  float screenDist = length(vWorldPos.xy);
  float nearMask = smoothstep(-0.08, 0.16, vWorldPos.z);
  float transit = nearMask * pow(clamp(1.0 - screenDist / (uStarRadius * 2.7), 0.0, 1.0), 1.9) * falloff * uPulse;

  // Resolution-independent 1px architectural panel seams via fwidth().
  vec2 edgeDist = min(vUV, 1.0 - vUV);
  vec2 fw = max(fwidth(vUV), vec2(1e-4));
  vec2 edgePx = edgeDist / fw;
  float border = 1.0 - smoothstep(0.45, 1.35, min(edgePx.x, edgePx.y));
  // Thin emissive energy channel recessed along the panel seam edges.
  float seamGlowMask = 1.0 - smoothstep(0.8, 2.6, min(edgePx.x, edgePx.y));

  // Sub-panel collector lines on recessed bays (faceType == 4).
  float subTick = 0.0;
  if (vFaceType > 3.5 && vFaceType < 4.5) {
    float cellU = fract(vUV.x * 3.0);
    float cellEdge = min(cellU, 1.0 - cellU) / max(fwidth(vUV.x * 3.0), 1e-4);
    subTick = (1.0 - smoothstep(0.4, 1.25, cellEdge)) * 0.6;
  }

  int crateIdx = int(vCrate + 0.5);
  bool isHovered = uHoverCrate >= -0.5 && abs(vCrate - uHoverCrate) < 0.25;
  bool isDep = crateIdx >= 0 && crateIdx < 32 && ((uDepMask & (1u << uint(crateIdx))) != 0u);

  // Base metallic/architectural material per face type.
  vec3 baseCol = uDark > 0.5 ? mix(uPaper, vec3(0.24, 0.26, 0.25), 0.25) : uPaper;
  vec3 edgeCol = nearMask > 0.5 ? uStrong : uRule;

  if (vFaceType > 0.5 && vFaceType < 1.5) {
    // Inner collector face: deeply bathed in emerald-mint harvested starlight.
    baseCol = uDark > 0.5 ? mix(uPaperSunk, uMark, 0.22) : mix(uPaperSunk, uPaper, 0.4);
  } else if (vFaceType > 1.5 && vFaceType < 2.5) {
    // Beveled side rail / flange.
    float bevelLight = 0.5 + 0.5 * N.y;
    baseCol = mix(uPaperSunk, uStrong, uDark > 0.5 ? 0.32 : 0.36);
    baseCol = mix(baseCol, uPaper, bevelLight * 0.3);
    edgeCol = uStrong;
  } else if (vFaceType > 2.5 && vFaceType < 3.5) {
    // Warren truss struts & raised ribs.
    baseCol = mix(uPaperSunk, uStrong, uDark > 0.5 ? 0.42 : 0.32);
    edgeCol = nearMask > 0.5 ? uInk : uStrong;
  } else if (vFaceType > 3.5 && vFaceType < 4.5) {
    // Recessed collector bay.
    baseCol = mix(uPaperSunk, uRule, uDark > 0.5 ? 0.26 : 0.18);
    baseCol = mix(baseCol, uStrong, subTick);
  } else if (vFaceType > 4.5) {
    // Machined seam clamp / end-cap.
    baseCol = mix(uStrong, uInk, uDark > 0.5 ? 0.44 : 0.34);
    edgeCol = uInk;
  }

  // Directional key + fill light so 3D extrusions read crisply even on dark outer hulls.
  float keyLight = max(0.0, dot(N, normalize(vec3(-0.38, 0.72, 0.58))));
  float fillLight = max(0.0, dot(N, normalize(vec3(0.55, -0.35, 0.45)))) * 0.35;
  baseCol *= mix(uDark > 0.5 ? 0.76 : 0.93, uDark > 0.5 ? 1.24 : 1.02, clamp(keyLight + fillLight, 0.0, 1.0));

  // Vivid emerald starlight + subtle warm solar specular catch on inner faces & truss struts!
  vec3 emeraldLit = uDark > 0.5 ? mix(uMark, vec3(0.45, 1.0, 0.55), 0.58) : mix(uMark, vec3(0.28, 0.78, 0.34), 0.35);
  vec3 warmSpec   = vec3(1.0, 0.93, 0.74);
  float innerBoost = (vFaceType > 0.5 && vFaceType < 1.5) ? 1.35 : 0.95;
  baseCol = mix(baseCol, emeraldLit, clamp(starLight * innerBoost * (uDark > 0.5 ? 1.15 : 0.85), 0.0, 0.92));

  vec3 H = normalize(toStar + V);
  float spec = pow(max(0.0, dot(N, H)), 14.0) * falloff * uPulse;
  baseCol = mix(baseCol, mix(emeraldLit, warmSpec, 0.42), clamp(spec * (uDark > 0.5 ? 0.78 : 0.42), 0.0, 0.72));

  // Outer-face Fresnel rim catch (separates dark outer shells crisply from the sky!).
  vec3 rimTint = mix(uDark > 0.5 ? vec3(0.58, 0.66, 0.60) : uStrong, emeraldLit, 0.48 + transit * 0.4);
  baseCol = mix(baseCol, rimTint, fresnel * (uDark > 0.5 ? 0.42 : 0.24));

  // Real compile-order energy pulses racing along the rings (inner -> middle -> outer)!
  float shellPhase = vShell * 0.33;
  float pulsePos = fract(vAngleNorm - uTime * (0.24 - vShell * 0.045) + shellPhase);
  float compileWave = exp(-pow((pulsePos - 0.5) * 14.0, 2.0));

  // Reactor ignition ripple (sweeps cleanly outward shell 0 -> 1 -> 2 when clicked or waking up!).
  float igniteWave = 0.0;
  if (uIgnite > 0.001) {
    float waveFront = (1.0 - uIgnite) * 1.4; // moves 0 -> 1.4 across shells
    float shellR = vShell * 0.42;
    igniteWave = exp(-pow((waveFront - shellR) * 4.5, 2.0)) * uIgnite;
  }

  // Emissive panel seams (quiet constant glow + bright surge on compile wave & ignition!).
  float emissiveAmt = seamGlowMask * (
    (uDark > 0.5 ? 0.22 : 0.12) +
    compileWave * (uDark > 0.5 ? 0.72 : 0.45) +
    igniteWave * 0.95
  );
  // Subtle glow traveling through the crate body too during a compile pulse.
  baseCol = mix(baseCol, emeraldLit, clamp(compileWave * (uDark > 0.5 ? 0.22 : 0.12) + igniteWave * 0.38, 0.0, 0.55));

  // Live amber (--warn) -> green (--ok) diagnostic spark on analysis crates!
  if (uSparkCrate >= -0.5 && abs(vCrate - uSparkCrate) < 0.25 && uSparkPhase > 0.0 && uSparkPhase < 1.0) {
    float sparkEnv = sin(uSparkPhase * 3.14159265);
    float resolved = smoothstep(0.45, 0.72, uSparkPhase);
    vec3 sparkCol = mix(uWarn * (uDark > 0.5 ? 1.25 : 1.0), emeraldLit * 1.15, resolved);
    float sparkPulse = (0.35 + 0.65 * seamGlowMask) * sparkEnv;
    baseCol = mix(baseCol, sparkCol, clamp(sparkPulse * (uDark > 0.5 ? 0.75 : 0.52), 0.0, 0.85));
    edgeCol = mix(edgeCol, sparkCol, clamp(sparkEnv * 0.9, 0.0, 0.95));
  }

  // Edge glow from starlight, transit backlighting, and emissive seams.
  float edgeGlow = clamp(starLight * 0.95 + transit * 1.25 + emissiveAmt, 0.0, 1.0);
  edgeCol = mix(edgeCol, emeraldLit, edgeGlow);

  // Hover & workspace dependency highlight.
  if (isHovered) {
    edgeCol = uInk;
    baseCol = mix(baseCol, emeraldLit, uDark > 0.5 ? 0.3 : 0.16);
    border = max(border, 1.0 - smoothstep(0.65, 1.9, min(edgePx.x, edgePx.y)));
  } else if (isDep) {
    float depPulse = 0.65 + 0.35 * sin(uTime * 4.5);
    edgeCol = mix(uMark, emeraldLit, depPulse * 0.6);
    baseCol = mix(baseCol, emeraldLit, (uDark > 0.5 ? 0.32 : 0.18) * depPulse);
    border = max(border, (1.0 - smoothstep(0.55, 1.7, min(edgePx.x, edgePx.y))) * 0.92);
  }

  vec3 col = mix(baseCol, edgeCol, max(border, emissiveAmt * 0.55));

  // Backlit diffraction bloom on silhouettes crossing in front of the star.
  if (transit > 0.02) {
    col = mix(col, mix(emeraldLit, warmSpec, 0.3), clamp(transit * (border + fresnel * 0.6) * (uDark > 0.5 ? 0.95 : 0.68), 0.0, 0.88));
  }

  // Strong far-side atmospheric depth fog & contrast dimming so 3D layering pops!
  float farFade = smoothstep(0.18, -1.02, vWorldPos.z);
  vec3 farFog = mix(uPaper, uMark, uDark > 0.5 ? 0.18 : 0.08);
  col = mix(col, farFog, farFade * (uDark > 0.5 ? 0.48 : 0.38));

  outColor = vec4(col, 1.0);
}
`

const GLYPH_VERT = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

layout(location = 0) in vec3 aPosA;
layout(location = 1) in vec3 aPosB;
layout(location = 2) in vec3 aAcrossDir;
layout(location = 3) in vec4 aCornerUv;
layout(location = 4) in vec2 aMeta; // x = shell, y = crate

uniform mat3 uShellMat[3];
uniform float uCrateFlip[${CRATE_COUNT}];
uniform vec3 uCrateOffset[${CRATE_COUNT}];
uniform float uRadiusPx;
uniform float uHoverCrate;
uniform uint uDepMask;
${PROJ_GLSL}

out vec2 vUv;
out float vAlpha;

void main() {
  int shell = int(aMeta.x + 0.5);
  int crateIdx = int(aMeta.y + 0.5);
  mat3 M = uShellMat[shell];

  float flipped = uCrateFlip[crateIdx];
  vec3 localPos = mix(aPosA, aPosB, flipped);
  vec3 wp = M * (localPos + uCrateOffset[crateIdx]);
  // Use un-exploded radial vector for tangent so letters keep crisp hull alignment!
  vec3 radialDir = normalize(M * localPos);

  bool isHovered = uHoverCrate >= -0.5 && abs(aMeta.y - uHoverCrate) < 0.25;
  bool isDep = crateIdx >= 0 && crateIdx < 32 && ((uDepMask & (1u << uint(crateIdx))) != 0u);

  // Fade labels in ONLY when clearly facing the camera so oblique edge labels
  // never turn into illegible slivers! Hovered/dep labels stay readable slightly wider.
  float front = wp.z / max(0.2, length(wp));
  float minFront = isHovered ? 0.12 : (isDep ? 0.22 : 0.34);
  if (front <= minFront) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlpha = 0.0;
    vUv = vec2(0.0);
    return;
  }

  vec3 wAcross = normalize(M * aAcrossDir);
  vec3 wAlong = normalize(cross(wAcross, radialDir)) * (flipped > 0.5 ? -1.0 : 1.0);
  float det = wAlong.x * wAcross.y - wAlong.y * wAcross.x;
  vec3 across = det < 0.0 ? -wAcross : wAcross;

  float pxToWorld = 1.0 / max(120.0, uRadiusPx);
  float cellW = ${CELL_WIDTH_PX.toFixed(1)} * pxToWorld;
  float cellH = ${CELL_HEIGHT_PX.toFixed(1)} * pxToWorld;

  vec3 finalPos = wp + wAlong * (aCornerUv.x * cellW) + across * (aCornerUv.y * cellH);
  finalPos += radialDir * 0.011;

  float row = isHovered ? 1.0 : (isDep ? 2.0 : 0.0);
  float vCoord = (row + aCornerUv.w) / 3.0;
  vUv = vec2(aCornerUv.z, vCoord);
  vAlpha = isHovered
    ? smoothstep(0.12, 0.32, front)
    : (isDep ? smoothstep(0.22, 0.48, front) : smoothstep(0.34, 0.70, front));

  gl_Position = projectWorld(finalPos);
}
`

const GLYPH_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec2 vUv;
in float vAlpha;

uniform sampler2D uAtlas;

out vec4 outColor;

void main() {
  if (vAlpha <= 0.01) discard;
  vec4 tex = texture(uAtlas, vUv);
  float a = tex.a * vAlpha;
  if (a <= 0.01) discard;
  outColor = vec4(tex.rgb * a, a);
}
`

const ARC_VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aArc; // x = progress [0..1], y = strength, z = amberBlend [0..1]

${PROJ_GLSL}

out vec3 vArc;

void main() {
  vArc = aArc;
  gl_Position = projectWorld(aPos);
}
`

const ARC_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec3 vArc;

uniform vec3 uMark;
uniform vec3 uWarn;
uniform float uDark;
uniform float uTime;

out vec4 outColor;

void main() {
  float t = vArc.x;
  float strength = vArc.y;
  float amberMix = vArc.z;
  float ends = smoothstep(0.0, 0.14, t) * smoothstep(1.0, 0.86, t);
  // Traveling compile-pipeline pulse flowing dep -> consumer.
  float wave = fract(t * 2.0 - uTime * 1.25);
  float pulse = exp(-pow((wave - 0.5) * 6.5, 2.0));
  float alpha = ends * strength * (0.3 + 0.7 * pulse);
  // Amber spark resolves to green as it nears the consumer (t -> 1).
  float amberHere = amberMix * (1.0 - smoothstep(0.45, 0.85, t));
  vec3 greenCol = mix(uMark, vec3(0.72, 1.0, 0.78), pulse * (uDark > 0.5 ? 0.75 : 0.35));
  vec3 amberCol = mix(uWarn, vec3(1.0, 0.92, 0.68), pulse * 0.65);
  vec3 col = mix(greenCol, amberCol, amberHere);
  outColor = vec4(col * alpha, alpha);
}
`

/* -------------------------------------------------------------------------- */
/* Procedural 3D Dyson Megastructure Mesh Builder                             */
/* -------------------------------------------------------------------------- */

interface DysonMeshData {
  vertices: Float32Array // stride 12: pos(3), norm(3), meta(4), uv(2)
  indices: Uint32Array
}

function buildDysonMesh(): DysonMeshData {
  const verts: number[] = []
  const inds: number[] = []
  let vCount = 0

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    nx: number,
    ny: number,
    nz: number,
    shell: number,
    crate: number,
    faceType: number,
    angleNorm: number
  ) => {
    const base = vCount
    verts.push(
      p0[0],
      p0[1],
      p0[2],
      nx,
      ny,
      nz,
      shell,
      crate,
      faceType,
      angleNorm,
      0,
      0,
      p1[0],
      p1[1],
      p1[2],
      nx,
      ny,
      nz,
      shell,
      crate,
      faceType,
      angleNorm,
      1,
      0,
      p2[0],
      p2[1],
      p2[2],
      nx,
      ny,
      nz,
      shell,
      crate,
      faceType,
      angleNorm,
      1,
      1,
      p3[0],
      p3[1],
      p3[2],
      nx,
      ny,
      nz,
      shell,
      crate,
      faceType,
      angleNorm,
      0,
      1
    )
    inds.push(base, base + 1, base + 2, base, base + 2, base + 3)
    vCount += 4
  }

  const addArcPrism = (
    band: number,
    shell: number,
    crate: number,
    a0: number,
    a1: number,
    segs: number,
    rIn: number,
    rOut: number,
    w0: number,
    w1: number,
    outerFace: number,
    innerFace: number,
    sideFace: number,
    capFace: number,
    caps: boolean
  ) => {
    const f = band * 9
    const ux = bandFrame[f],
      uy = bandFrame[f + 1],
      uz = bandFrame[f + 2]
    const vx = bandFrame[f + 3],
      vy = bandFrame[f + 4],
      vz = bandFrame[f + 5]
    const bx = bandFrame[f + 6],
      by = bandFrame[f + 7],
      bz = bandFrame[f + 8]
    const rBand = bandRadius[band]

    const pt = (
      rad: number,
      ang: number,
      w: number
    ): [number, number, number] => {
      const c = Math.cos(ang)
      const s = Math.sin(ang)
      const k = w * rBand
      return [
        (ux * c + vx * s) * rad + bx * k,
        (uy * c + vy * s) * rad + by * k,
        (uz * c + vz * s) * rad + bz * k,
      ]
    }
    const radialDir = (ang: number): [number, number, number] => {
      const c = Math.cos(ang)
      const s = Math.sin(ang)
      return [ux * c + vx * s, uy * c + vy * s, uz * c + vz * s]
    }

    for (let i = 0; i < segs; i += 1) {
      const t0 = a0 + ((a1 - a0) * i) / segs
      const t1 = a0 + ((a1 - a0) * (i + 1)) / segs
      const tm = (t0 + t1) * 0.5
      const angNorm = (((tm / TAU) % 1) + 1) % 1
      const [rnX, rnY, rnZ] = radialDir(tm)

      const o00 = pt(rOut, t0, w0)
      const o10 = pt(rOut, t1, w0)
      const o11 = pt(rOut, t1, w1)
      const o01 = pt(rOut, t0, w1)

      const i00 = pt(rIn, t0, w0)
      const i10 = pt(rIn, t1, w0)
      const i11 = pt(rIn, t1, w1)
      const i01 = pt(rIn, t0, w1)

      pushQuad(
        o00,
        o10,
        o11,
        o01,
        rnX,
        rnY,
        rnZ,
        shell,
        crate,
        outerFace,
        angNorm
      )
      pushQuad(
        i01,
        i11,
        i10,
        i00,
        -rnX,
        -rnY,
        -rnZ,
        shell,
        crate,
        innerFace,
        angNorm
      )
      pushQuad(
        i00,
        i10,
        o10,
        o00,
        -bx,
        -by,
        -bz,
        shell,
        crate,
        sideFace,
        angNorm
      )
      pushQuad(o01, o11, i11, i01, bx, by, bz, shell, crate, sideFace, angNorm)
    }

    if (caps) {
      const n0 = (((a0 / TAU) % 1) + 1) % 1
      const c0 = Math.cos(a0),
        s0 = Math.sin(a0)
      const tx0 = -(vx * c0 - ux * s0)
      const ty0 = -(vy * c0 - uy * s0)
      const tz0 = -(vz * c0 - uz * s0)
      pushQuad(
        pt(rIn, a0, w0),
        pt(rOut, a0, w0),
        pt(rOut, a0, w1),
        pt(rIn, a0, w1),
        tx0,
        ty0,
        tz0,
        shell,
        crate,
        capFace,
        n0
      )
      const n1 = (((a1 / TAU) % 1) + 1) % 1
      const c1 = Math.cos(a1),
        s1 = Math.sin(a1)
      const tx1 = vx * c1 - ux * s1
      const ty1 = vy * c1 - uy * s1
      const tz1 = vz * c1 - uz * s1
      pushQuad(
        pt(rOut, a1, w0),
        pt(rIn, a1, w0),
        pt(rIn, a1, w1),
        pt(rOut, a1, w1),
        tx1,
        ty1,
        tz1,
        shell,
        crate,
        capFace,
        n1
      )
    }
  }

  const addDiagonalStrut = (
    band: number,
    shell: number,
    crate: number,
    a0: number,
    w0: number,
    a1: number,
    w1: number,
    rIn: number,
    rOut: number,
    strutHalfW: number
  ) => {
    const f = band * 9
    const ux = bandFrame[f],
      uy = bandFrame[f + 1],
      uz = bandFrame[f + 2]
    const vx = bandFrame[f + 3],
      vy = bandFrame[f + 4],
      vz = bandFrame[f + 5]
    const bx = bandFrame[f + 6],
      by = bandFrame[f + 7],
      bz = bandFrame[f + 8]
    const rBand = bandRadius[band]

    const pt = (
      rad: number,
      ang: number,
      w: number
    ): [number, number, number] => {
      const c = Math.cos(ang)
      const s = Math.sin(ang)
      const k = w * rBand
      return [
        (ux * c + vx * s) * rad + bx * k,
        (uy * c + vy * s) * rad + by * k,
        (uz * c + vz * s) * rad + bz * k,
      ]
    }
    const tm = (a0 + a1) * 0.5
    const angNorm = (((tm / TAU) % 1) + 1) % 1
    const rnX = ux * Math.cos(tm) + vx * Math.sin(tm)
    const rnY = uy * Math.cos(tm) + vy * Math.sin(tm)
    const rnZ = uz * Math.cos(tm) + vz * Math.sin(tm)

    const da = strutHalfW / rBand
    const o0 = pt(rOut, a0 - da, w0),
      o1 = pt(rOut, a0 + da, w0)
    const o2 = pt(rOut, a1 + da, w1),
      o3 = pt(rOut, a1 - da, w1)
    const i0 = pt(rIn, a0 - da, w0),
      i1 = pt(rIn, a0 + da, w0)
    const i2 = pt(rIn, a1 + da, w1),
      i3 = pt(rIn, a1 - da, w1)

    pushQuad(o0, o1, o2, o3, rnX, rnY, rnZ, shell, crate, 3, angNorm)
    pushQuad(i3, i2, i1, i0, -rnX, -rnY, -rnZ, shell, crate, 3, angNorm)
    pushQuad(i0, o0, o3, i3, -bx, -by, -bz, shell, crate, 2, angNorm)
    pushQuad(o1, i1, i2, o2, bx, by, bz, shell, crate, 2, angNorm)
  }

  for (let band = 0; band < BAND_COUNT; band += 1) {
    const shell = bandShell[band]
    const style = SHELLS[shell].style
    const r = bandRadius[band]
    const thick = bandThickness[band]
    const hw = bandWidth[band]
    const rIn = r - thick * 0.5
    const rOut = r + thick * 0.5
    const first = bandCrateFirst[band]
    const count = bandCrateCount[band]

    // Shell 2 (telemetry): continuous twin orbital guide rails + "under construction" partial bays!
    if (style === "telemetry") {
      const railW = hw * 0.24
      const railT = thick * 0.55
      for (let ci = 0; ci < count; ci += 1) {
        const crate = first + ci
        const sA = crateStartAngle[crate]
        const eA = crateEndAngle[crate]
        const segs = Math.max(4, Math.round(((eA - sA) / TAU) * 64))
        addArcPrism(
          band,
          shell,
          crate,
          sA,
          eA,
          segs,
          r - railT * 0.5,
          r + railT * 0.5,
          hw - railW,
          hw,
          2,
          1,
          2,
          5,
          false
        )
        addArcPrism(
          band,
          shell,
          crate,
          sA,
          eA,
          segs,
          r - railT * 0.5,
          r + railT * 0.5,
          -hw,
          -hw + railW,
          2,
          1,
          2,
          5,
          false
        )
      }
    }

    for (let ci = 0; ci < count; ci += 1) {
      const crate = first + ci
      const gap = style === "telemetry" ? CRATE_GAP_RAD * 1.4 : CRATE_GAP_RAD
      const a0 = crateStartAngle[crate] + gap * 0.5
      const a1 = crateEndAngle[crate] - gap * 0.5
      const span = Math.max(0.05, a1 - a0)

      if (style === "truss") {
        // SHELL 0: Heavy Open-Lattice Containment Truss (lets god-rays slice through windows!).
        const railW = hw * 0.24
        const spineHW = hw * 0.36
        const segs = Math.max(4, Math.round((span / TAU) * 56))
        addArcPrism(
          band,
          shell,
          crate,
          a0,
          a1,
          segs,
          rIn - 0.005,
          rOut + 0.005,
          hw - railW,
          hw,
          2,
          1,
          2,
          5,
          true
        )
        addArcPrism(
          band,
          shell,
          crate,
          a0,
          a1,
          segs,
          rIn - 0.005,
          rOut + 0.005,
          -hw,
          -hw + railW,
          2,
          1,
          2,
          5,
          true
        )
        addArcPrism(
          band,
          shell,
          crate,
          a0,
          a1,
          segs,
          rIn + 0.003,
          rOut - 0.002,
          -spineHW,
          spineHW,
          0,
          1,
          2,
          5,
          true
        )

        const bays = Math.max(3, Math.round((span / TAU) * 26))
        const strutHalf = 0.0068
        for (let b = 0; b < bays; b += 1) {
          const ba0 = a0 + (span * b) / bays
          const ba1 = a0 + (span * (b + 1)) / bays
          const flip = b % 2 === 0
          addDiagonalStrut(
            band,
            shell,
            crate,
            ba0,
            flip ? spineHW : hw - railW,
            ba1,
            flip ? hw - railW : spineHW,
            rIn + 0.004,
            rOut - 0.004,
            strutHalf
          )
          addDiagonalStrut(
            band,
            shell,
            crate,
            ba0,
            flip ? -spineHW : -(hw - railW),
            ba1,
            flip ? -(hw - railW) : -spineHW,
            rIn + 0.004,
            rOut - 0.004,
            strutHalf
          )
        }
        const capAng = Math.min(0.022, span * 0.08)
        addArcPrism(
          band,
          shell,
          crate,
          a0,
          a0 + capAng,
          1,
          rIn - 0.007,
          rOut + 0.007,
          -hw * 1.05,
          hw * 1.05,
          5,
          5,
          5,
          5,
          true
        )
        addArcPrism(
          band,
          shell,
          crate,
          a1 - capAng,
          a1,
          1,
          rIn - 0.007,
          rOut + 0.007,
          -hw * 1.05,
          hw * 1.05,
          5,
          5,
          5,
          5,
          true
        )
      } else if (style === "collector") {
        // SHELL 1: Segmented Solar Collector Array.
        const railW = hw * 0.22
        const segs = Math.max(5, Math.round((span / TAU) * 64))
        addArcPrism(
          band,
          shell,
          crate,
          a0,
          a1,
          segs,
          rIn - 0.004,
          rOut + 0.005,
          hw - railW,
          hw,
          2,
          1,
          2,
          5,
          true
        )
        addArcPrism(
          band,
          shell,
          crate,
          a0,
          a1,
          segs,
          rIn - 0.004,
          rOut + 0.005,
          -hw,
          -hw + railW,
          2,
          1,
          2,
          5,
          true
        )
        addArcPrism(
          band,
          shell,
          crate,
          a0,
          a1,
          segs,
          rIn + 0.004,
          rOut - 0.003,
          -(hw - railW),
          hw - railW,
          4,
          1,
          2,
          5,
          true
        )

        const ribs = Math.max(2, Math.round((span / TAU) * 18))
        const ribAng = 0.011
        for (let k = 1; k < ribs; k += 1) {
          const ra = a0 + (span * k) / ribs
          addArcPrism(
            band,
            shell,
            crate,
            ra - ribAng * 0.5,
            ra + ribAng * 0.5,
            1,
            rIn - 0.005,
            rOut + 0.004,
            -hw * 1.03,
            hw * 1.03,
            3,
            3,
            3,
            3,
            true
          )
        }
        const capAng = Math.min(0.018, span * 0.07)
        addArcPrism(
          band,
          shell,
          crate,
          a0,
          a0 + capAng,
          1,
          rIn - 0.006,
          rOut + 0.007,
          -hw * 1.08,
          hw * 1.08,
          5,
          5,
          5,
          5,
          true
        )
        addArcPrism(
          band,
          shell,
          crate,
          a1 - capAng,
          a1,
          1,
          rIn - 0.006,
          rOut + 0.007,
          -hw * 1.08,
          hw * 1.08,
          5,
          5,
          5,
          5,
          true
        )
      } else {
        // SHELL 2: High-Orbit Telemetry Ring — partially plated "under construction" bays
        // flanking a solid central nameplate pod so outer rings have rich mass & silhouette!
        const podStart = a0 + span * 0.14
        const podEnd = a1 - span * 0.14
        const podSegs = Math.max(
          4,
          Math.round(((podEnd - podStart) / TAU) * 72)
        )
        // Solid central crate pod (carries lettering cleanly).
        addArcPrism(
          band,
          shell,
          crate,
          podStart,
          podEnd,
          podSegs,
          rIn - 0.002,
          rOut + 0.003,
          -hw * 0.9,
          hw * 0.9,
          0,
          1,
          2,
          5,
          true
        )

        // Flanking partially-filled collector plates & open rib bays ("under construction").
        const flankSegs = 2
        const leftMid = a0 + (podStart - a0) * 0.6
        addArcPrism(
          band,
          shell,
          crate,
          a0,
          leftMid,
          flankSegs,
          rIn + 0.002,
          rOut - 0.001,
          -hw * 0.78,
          hw * 0.78,
          4,
          1,
          2,
          5,
          true
        )
        const rightMid = podEnd + (a1 - podEnd) * 0.4
        addArcPrism(
          band,
          shell,
          crate,
          rightMid,
          a1,
          flankSegs,
          rIn + 0.002,
          rOut - 0.001,
          -hw * 0.78,
          hw * 0.78,
          4,
          1,
          2,
          5,
          true
        )

        // Exposed structural cross-ribs inside the unfinished gaps.
        const ribAng = 0.009
        const ribL = (leftMid + podStart) * 0.5
        const ribR = (podEnd + rightMid) * 0.5
        addArcPrism(
          band,
          shell,
          crate,
          ribL - ribAng,
          ribL + ribAng,
          1,
          rIn - 0.004,
          rOut + 0.004,
          -hw * 1.05,
          hw * 1.05,
          3,
          3,
          3,
          3,
          true
        )
        addArcPrism(
          band,
          shell,
          crate,
          ribR - ribAng,
          ribR + ribAng,
          1,
          rIn - 0.004,
          rOut + 0.004,
          -hw * 1.05,
          hw * 1.05,
          3,
          3,
          3,
          3,
          true
        )

        // Machined seam clamps.
        const capAng = Math.min(0.016, span * 0.06)
        addArcPrism(
          band,
          shell,
          crate,
          a0,
          a0 + capAng,
          1,
          rIn - 0.005,
          rOut + 0.005,
          -hw * 1.14,
          hw * 1.14,
          5,
          5,
          5,
          5,
          true
        )
        addArcPrism(
          band,
          shell,
          crate,
          a1 - capAng,
          a1,
          1,
          rIn - 0.005,
          rOut + 0.005,
          -hw * 1.14,
          hw * 1.14,
          5,
          5,
          5,
          5,
          true
        )
      }
    }
  }

  return {
    vertices: new Float32Array(verts),
    indices: new Uint32Array(inds),
  }
}

/* -------------------------------------------------------------------------- */
/* Curved 3D Glyph Quad Mesh Builder                                          */
/* -------------------------------------------------------------------------- */

interface GlyphMeshData {
  vertices: Float32Array
  indices: Uint16Array
}

function buildGlyphMesh(referenceRadiusPx: number): GlyphMeshData {
  const verts: number[] = []
  const inds: number[] = []
  let vCount = 0
  const cellCount = ATLAS_LETTERS.length
  const corners: readonly [number, number, number, number][] = [
    [-0.5, 0.5, 0, 0],
    [0.5, 0.5, 1, 0],
    [0.5, -0.5, 1, 1],
    [-0.5, -0.5, 0, 1],
  ]

  for (let band = 0; band < BAND_COUNT; band += 1) {
    const shell = bandShell[band]
    const f = band * 9
    const ux = bandFrame[f],
      uy = bandFrame[f + 1],
      uz = bandFrame[f + 2]
    const vx = bandFrame[f + 3],
      vy = bandFrame[f + 4],
      vz = bandFrame[f + 5]
    const bx = bandFrame[f + 6],
      by = bandFrame[f + 7],
      bz = bandFrame[f + 8]
    const rOuter = bandRadius[band] + bandThickness[band] * 0.5 + 0.005
    const ringPx = Math.max(120, referenceRadiusPx) * rOuter
    const first = bandCrateFirst[band]
    const count = bandCrateCount[band]

    for (let ci = 0; ci < count; ci += 1) {
      const crate = first + ci
      const cells = CRATE_CELLS[crate]
      const mid = crateMidAngle[crate]
      const maxArc =
        (crateEndAngle[crate] - crateStartAngle[crate] - CRATE_GAP_RAD * 2) *
        0.9
      const idealStep = ADVANCE_PX / ringPx
      const stepAng = Math.min(idealStep, maxArc / Math.max(1, cells.length))
      const totalSpan = cells.length * stepAng

      for (let li = 0; li < cells.length; li += 1) {
        const cell = cells[li]
        if (cell === CELL_BLANK) continue
        const offsetAng = -totalSpan * 0.5 + (li + 0.5) * stepAng
        const angA = mid + offsetAng
        const angB = mid - offsetAng
        const cA = Math.cos(angA),
          sA = Math.sin(angA)
        const cB = Math.cos(angB),
          sB = Math.sin(angB)
        const ax = (ux * cA + vx * sA) * rOuter
        const ay = (uy * cA + vy * sA) * rOuter
        const az = (uz * cA + vz * sA) * rOuter
        const bpx = (ux * cB + vx * sB) * rOuter
        const bpy = (uy * cB + vy * sB) * rOuter
        const bpz = (uz * cB + vz * sB) * rOuter

        const u0 = cell / cellCount
        const u1 = (cell + 1) / cellCount
        const base = vCount
        for (const [cx, cy, cu, cv] of corners) {
          verts.push(
            ax,
            ay,
            az,
            bpx,
            bpy,
            bpz,
            bx,
            by,
            bz,
            cx,
            cy,
            cu === 0 ? u0 : u1,
            cv,
            shell,
            crate
          )
        }
        inds.push(base, base + 1, base + 2, base, base + 2, base + 3)
        vCount += 4
      }
    }
  }

  return {
    vertices: new Float32Array(verts),
    indices: new Uint16Array(inds),
  }
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("EngineSphere shader error:", gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc)
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs)
    if (fs) gl.deleteShader(fs)
    return null
  }
  const prog = gl.createProgram()
  if (!prog) return null
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("EngineSphere link error:", gl.getProgramInfoLog(prog))
    gl.deleteProgram(prog)
    return null
  }
  return prog
}

function buildOMaskCanvas(): HTMLCanvasElement {
  const size = 256
  const c = document.createElement("canvas")
  c.width = size
  c.height = size
  const g = c.getContext("2d")!
  g.clearRect(0, 0, size, size)
  g.scale(size / 1000, size / 1000)
  g.fillStyle = "#ffffff"
  g.fill(new Path2D(O_PATH))
  return c
}

/* -------------------------------------------------------------------------- */
/* WebGL2 Renderer Factory                                                    */
/* -------------------------------------------------------------------------- */

const ARC_SEGMENTS = 24
const MAX_ARCS = 36
const ARC_VERTS_PER_EDGE = (ARC_SEGMENTS + 1) * 2
const ARC_FLOAT_STRIDE = 6 // x, y, z, t, strength, amberMix
const OCC_SCALE = 0.35

// Middle-shell analysis/lint crates that periodically fire amber -> green diagnostic sparks.
const SPARK_CANDIDATES: number[] = []
for (let c = 0; c < CRATE_COUNT; c += 1) {
  if (crateShell[c] === 1) SPARK_CANDIDATES.push(c)
}

export function createWebGL2Renderer(
  canvas: HTMLCanvasElement,
  getPalette: () => ThemePalette,
  options: { allowSoftware?: boolean; onContextLost?: () => void } = {}
): SphereRenderer | null {
  let gl: WebGL2RenderingContext | null
  try {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: false,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    })
  } catch {
    gl = null
  }
  if (!gl) return null

  if (!options.allowSoftware) {
    const dbg = gl.getExtension("WEBGL_debug_renderer_info")
    if (dbg) {
      const rendererName = String(
        gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? ""
      )
      if (
        /swiftshader|llvmpipe|softpipe|basic render driver|lavapipe/i.test(
          rendererName
        )
      ) {
        return null
      }
    }
  }

  const skyProg = createProgram(gl, SKY_VERT, SKY_FRAG)
  const occStarProg = createProgram(gl, OCC_STAR_VERT, OCC_STAR_FRAG)
  const occluderProg = createProgram(gl, OCCLUDER_VERT, OCCLUDER_FRAG)
  const godrayProg = createProgram(gl, GODRAY_VERT, GODRAY_FRAG)
  const coronaProg = createProgram(gl, CORONA_VERT, CORONA_FRAG)
  const starProg = createProgram(gl, STAR_VERT, STAR_FRAG)
  const dysonProg = createProgram(gl, DYSON_VERT, DYSON_FRAG)
  const glyphProg = createProgram(gl, GLYPH_VERT, GLYPH_FRAG)
  const arcProg = createProgram(gl, ARC_VERT, ARC_FRAG)

  if (
    !skyProg ||
    !occStarProg ||
    !occluderProg ||
    !godrayProg ||
    !coronaProg ||
    !starProg ||
    !dysonProg ||
    !glyphProg ||
    !arcProg
  ) {
    return null
  }

  const ctx = gl
  const onLost = (e: Event) => {
    e.preventDefault()
    options.onContextLost?.()
  }
  canvas.addEventListener("webglcontextlost", onLost)

  const u = {
    sky: {
      viewport: ctx.getUniformLocation(skyProg, "uViewport"),
      ratio: ctx.getUniformLocation(skyProg, "uRatio"),
      yaw: ctx.getUniformLocation(skyProg, "uYaw"),
      pitch: ctx.getUniformLocation(skyProg, "uPitch"),
      time: ctx.getUniformLocation(skyProg, "uTime"),
      dark: ctx.getUniformLocation(skyProg, "uDark"),
      ink: ctx.getUniformLocation(skyProg, "uInk"),
      mark: ctx.getUniformLocation(skyProg, "uMark"),
    },
    occStar: {
      centreNdc: ctx.getUniformLocation(occStarProg, "uCentreNdc"),
      scaleNdc: ctx.getUniformLocation(occStarProg, "uScaleNdc"),
      emitterRadius: ctx.getUniformLocation(occStarProg, "uEmitterRadius"),
      pulse: ctx.getUniformLocation(occStarProg, "uPulse"),
      ignite: ctx.getUniformLocation(occStarProg, "uIgnite"),
      dark: ctx.getUniformLocation(occStarProg, "uDark"),
      mark: ctx.getUniformLocation(occStarProg, "uMark"),
    },
    occluder: {
      shellMat: ctx.getUniformLocation(occluderProg, "uShellMat"),
      crateOffset: ctx.getUniformLocation(occluderProg, "uCrateOffset"),
      centreNdc: ctx.getUniformLocation(occluderProg, "uCentreNdc"),
      scaleNdc: ctx.getUniformLocation(occluderProg, "uScaleNdc"),
    },
    godray: {
      occTex: ctx.getUniformLocation(godrayProg, "uOccTex"),
      centreUv: ctx.getUniformLocation(godrayProg, "uCentreUv"),
      aspect: ctx.getUniformLocation(godrayProg, "uAspect"),
      dark: ctx.getUniformLocation(godrayProg, "uDark"),
      ignite: ctx.getUniformLocation(godrayProg, "uIgnite"),
      mark: ctx.getUniformLocation(godrayProg, "uMark"),
    },
    corona: {
      centreNdc: ctx.getUniformLocation(coronaProg, "uCentreNdc"),
      scaleNdc: ctx.getUniformLocation(coronaProg, "uScaleNdc"),
      coronaRadius: ctx.getUniformLocation(coronaProg, "uCoronaRadius"),
      starRadius: ctx.getUniformLocation(coronaProg, "uStarRadius"),
      time: ctx.getUniformLocation(coronaProg, "uTime"),
      pulse: ctx.getUniformLocation(coronaProg, "uPulse"),
      ignite: ctx.getUniformLocation(coronaProg, "uIgnite"),
      dark: ctx.getUniformLocation(coronaProg, "uDark"),
      mark: ctx.getUniformLocation(coronaProg, "uMark"),
    },
    star: {
      centreNdc: ctx.getUniformLocation(starProg, "uCentreNdc"),
      scaleNdc: ctx.getUniformLocation(starProg, "uScaleNdc"),
      starRadius: ctx.getUniformLocation(starProg, "uStarRadius"),
      time: ctx.getUniformLocation(starProg, "uTime"),
      pulse: ctx.getUniformLocation(starProg, "uPulse"),
      ignite: ctx.getUniformLocation(starProg, "uIgnite"),
      dark: ctx.getUniformLocation(starProg, "uDark"),
      mark: ctx.getUniformLocation(starProg, "uMark"),
      ink: ctx.getUniformLocation(starProg, "uInk"),
      yaw: ctx.getUniformLocation(starProg, "uYaw"),
      pitch: ctx.getUniformLocation(starProg, "uPitch"),
      oMask: ctx.getUniformLocation(starProg, "uOMask"),
    },
    dyson: {
      shellMat: ctx.getUniformLocation(dysonProg, "uShellMat"),
      crateOffset: ctx.getUniformLocation(dysonProg, "uCrateOffset"),
      centreNdc: ctx.getUniformLocation(dysonProg, "uCentreNdc"),
      scaleNdc: ctx.getUniformLocation(dysonProg, "uScaleNdc"),
      paper: ctx.getUniformLocation(dysonProg, "uPaper"),
      paperSunk: ctx.getUniformLocation(dysonProg, "uPaperSunk"),
      ink: ctx.getUniformLocation(dysonProg, "uInk"),
      rule: ctx.getUniformLocation(dysonProg, "uRule"),
      strong: ctx.getUniformLocation(dysonProg, "uStrong"),
      mark: ctx.getUniformLocation(dysonProg, "uMark"),
      warn: ctx.getUniformLocation(dysonProg, "uWarn"),
      dark: ctx.getUniformLocation(dysonProg, "uDark"),
      time: ctx.getUniformLocation(dysonProg, "uTime"),
      pulse: ctx.getUniformLocation(dysonProg, "uPulse"),
      ignite: ctx.getUniformLocation(dysonProg, "uIgnite"),
      starRadius: ctx.getUniformLocation(dysonProg, "uStarRadius"),
      hoverCrate: ctx.getUniformLocation(dysonProg, "uHoverCrate"),
      depMask: ctx.getUniformLocation(dysonProg, "uDepMask"),
      sparkCrate: ctx.getUniformLocation(dysonProg, "uSparkCrate"),
      sparkPhase: ctx.getUniformLocation(dysonProg, "uSparkPhase"),
    },
    glyph: {
      shellMat: ctx.getUniformLocation(glyphProg, "uShellMat"),
      crateFlip: ctx.getUniformLocation(glyphProg, "uCrateFlip"),
      crateOffset: ctx.getUniformLocation(glyphProg, "uCrateOffset"),
      centreNdc: ctx.getUniformLocation(glyphProg, "uCentreNdc"),
      scaleNdc: ctx.getUniformLocation(glyphProg, "uScaleNdc"),
      radiusPx: ctx.getUniformLocation(glyphProg, "uRadiusPx"),
      hoverCrate: ctx.getUniformLocation(glyphProg, "uHoverCrate"),
      depMask: ctx.getUniformLocation(glyphProg, "uDepMask"),
      atlas: ctx.getUniformLocation(glyphProg, "uAtlas"),
    },
    arc: {
      centreNdc: ctx.getUniformLocation(arcProg, "uCentreNdc"),
      scaleNdc: ctx.getUniformLocation(arcProg, "uScaleNdc"),
      mark: ctx.getUniformLocation(arcProg, "uMark"),
      warn: ctx.getUniformLocation(arcProg, "uWarn"),
      dark: ctx.getUniformLocation(arcProg, "uDark"),
      time: ctx.getUniformLocation(arcProg, "uTime"),
    },
  }

  let skyVao: WebGLVertexArrayObject | null = null
  let quadVao: WebGLVertexArrayObject | null = null
  let dysonVao: WebGLVertexArrayObject | null = null
  let dysonIndexCount = 0
  let glyphVao: WebGLVertexArrayObject | null = null
  let glyphVbo: WebGLBuffer | null = null
  let glyphIbo: WebGLBuffer | null = null
  let glyphIndexCount = 0
  let arcVao: WebGLVertexArrayObject | null = null
  let arcVbo: WebGLBuffer | null = null

  // Volumetric god-ray occlusion FBO.
  let occFbo: WebGLFramebuffer | null = null
  let occTex: WebGLTexture | null = null
  let occDepth: WebGLRenderbuffer | null = null
  let occW = 0
  let occH = 0

  let oMaskTex: WebGLTexture | null = null
  let atlasTex: WebGLTexture | null = null
  let atlasCanvas: HTMLCanvasElement | null = null
  let atlasVersion = -1
  let atlasRatio = -1
  let glyphMeshRadius = 0

  let width = 1
  let height = 1
  let ratio = 1
  let centreX = 0.5

  const shellMats = new Float32Array(SHELLS.length * 9)
  const crateOffsets = new Float32Array(CRATE_COUNT * 3)
  const arcData = new Float32Array(
    MAX_ARCS * ARC_VERTS_PER_EDGE * ARC_FLOAT_STRIDE
  )
  const worldMid = new Float32Array(CRATE_COUNT * 3)
  const crateFlip = new Float32Array(CRATE_COUNT)
  const crateLocalTan = new Float32Array(CRATE_COUNT * 3)
  for (let band = 0; band < BAND_COUNT; band += 1) {
    const f = band * 9
    const ux = bandFrame[f],
      uy = bandFrame[f + 1],
      uz = bandFrame[f + 2]
    const vx = bandFrame[f + 3],
      vy = bandFrame[f + 4],
      vz = bandFrame[f + 5]
    const first = bandCrateFirst[band]
    const count = bandCrateCount[band]
    for (let i = 0; i < count; i += 1) {
      const c = first + i
      const ang = crateMidAngle[c]
      const cs = Math.cos(ang)
      const sn = Math.sin(ang)
      crateLocalTan[c * 3] = -ux * sn + vx * cs
      crateLocalTan[c * 3 + 1] = -uy * sn + vy * cs
      crateLocalTan[c * 3 + 2] = -uz * sn + vz * cs
    }
  }

  const createTexture = (
    source: HTMLCanvasElement,
    linear: boolean
  ): WebGLTexture => {
    const tex = ctx.createTexture()!
    ctx.bindTexture(ctx.TEXTURE_2D, tex)
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE)
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE)
    ctx.texParameteri(
      ctx.TEXTURE_2D,
      ctx.TEXTURE_MIN_FILTER,
      linear ? ctx.LINEAR : ctx.NEAREST
    )
    ctx.texParameteri(
      ctx.TEXTURE_2D,
      ctx.TEXTURE_MAG_FILTER,
      linear ? ctx.LINEAR : ctx.NEAREST
    )
    ctx.pixelStorei(ctx.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0)
    ctx.texImage2D(
      ctx.TEXTURE_2D,
      0,
      ctx.RGBA,
      ctx.RGBA,
      ctx.UNSIGNED_BYTE,
      source
    )
    return tex
  }

  const resizeOccFbo = () => {
    const w = Math.max(64, Math.round(canvas.width * OCC_SCALE))
    const h = Math.max(64, Math.round(canvas.height * OCC_SCALE))
    if (occFbo && occW === w && occH === h) return
    occW = w
    occH = h
    if (!occFbo) {
      occFbo = ctx.createFramebuffer()
      occTex = ctx.createTexture()
      occDepth = ctx.createRenderbuffer()
    }
    ctx.bindTexture(ctx.TEXTURE_2D, occTex)
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE)
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE)
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.LINEAR)
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.LINEAR)
    ctx.texImage2D(
      ctx.TEXTURE_2D,
      0,
      ctx.RGBA8,
      w,
      h,
      0,
      ctx.RGBA,
      ctx.UNSIGNED_BYTE,
      null
    )
    ctx.bindRenderbuffer(ctx.RENDERBUFFER, occDepth)
    ctx.renderbufferStorage(ctx.RENDERBUFFER, ctx.DEPTH_COMPONENT16, w, h)

    ctx.bindFramebuffer(ctx.FRAMEBUFFER, occFbo)
    ctx.framebufferTexture2D(
      ctx.FRAMEBUFFER,
      ctx.COLOR_ATTACHMENT0,
      ctx.TEXTURE_2D,
      occTex,
      0
    )
    ctx.framebufferRenderbuffer(
      ctx.FRAMEBUFFER,
      ctx.DEPTH_ATTACHMENT,
      ctx.RENDERBUFFER,
      occDepth
    )
    ctx.bindFramebuffer(ctx.FRAMEBUFFER, null)
  }

  const syncAtlas = () => {
    const pal = getPalette()
    if (atlasTex && atlasVersion === pal.version && atlasRatio === ratio) return
    atlasVersion = pal.version
    atlasRatio = ratio
    atlasCanvas = renderGlyphAtlas(atlasCanvas, pal, ratio)
    if (!atlasTex) {
      atlasTex = createTexture(atlasCanvas, true)
    } else {
      ctx.bindTexture(ctx.TEXTURE_2D, atlasTex)
      ctx.pixelStorei(ctx.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0)
      ctx.texImage2D(
        ctx.TEXTURE_2D,
        0,
        ctx.RGBA,
        ctx.RGBA,
        ctx.UNSIGNED_BYTE,
        atlasCanvas
      )
    }
  }

  const syncGlyphMesh = (radiusPx: number) => {
    const bucket = Math.round(radiusPx / 40) * 40
    if (glyphVao && Math.abs(bucket - glyphMeshRadius) < 40) return
    glyphMeshRadius = bucket
    const mesh = buildGlyphMesh(Math.max(160, radiusPx))
    glyphIndexCount = mesh.indices.length
    if (!glyphVao) {
      glyphVao = ctx.createVertexArray()
      glyphVbo = ctx.createBuffer()
      glyphIbo = ctx.createBuffer()
    }
    ctx.bindVertexArray(glyphVao)
    ctx.bindBuffer(ctx.ARRAY_BUFFER, glyphVbo)
    ctx.bufferData(ctx.ARRAY_BUFFER, mesh.vertices, ctx.STATIC_DRAW)
    ctx.bindBuffer(ctx.ELEMENT_ARRAY_BUFFER, glyphIbo)
    ctx.bufferData(ctx.ELEMENT_ARRAY_BUFFER, mesh.indices, ctx.STATIC_DRAW)
    const stride = 15 * 4
    ctx.enableVertexAttribArray(0)
    ctx.vertexAttribPointer(0, 3, ctx.FLOAT, false, stride, 0)
    ctx.enableVertexAttribArray(1)
    ctx.vertexAttribPointer(1, 3, ctx.FLOAT, false, stride, 3 * 4)
    ctx.enableVertexAttribArray(2)
    ctx.vertexAttribPointer(2, 3, ctx.FLOAT, false, stride, 6 * 4)
    ctx.enableVertexAttribArray(3)
    ctx.vertexAttribPointer(3, 4, ctx.FLOAT, false, stride, 9 * 4)
    ctx.enableVertexAttribArray(4)
    ctx.vertexAttribPointer(4, 2, ctx.FLOAT, false, stride, 13 * 4)
    ctx.bindVertexArray(null)
  }

  const nextTask = () => new Promise<void>((r) => setTimeout(r, 0))

  const setup = async () => {
    skyVao = ctx.createVertexArray()
    ctx.bindVertexArray(skyVao)
    const skyBuf = new Float32Array(SKY_STARS * 8)
    for (let i = 0; i < SKY_STARS; i += 1) {
      const o = i * 8
      skyBuf[o] = skyX[i]
      skyBuf[o + 1] = skyY[i]
      skyBuf[o + 2] = skyZ[i]
      skyBuf[o + 3] = skySize[i]
      skyBuf[o + 4] = skyAlpha[i]
      skyBuf[o + 5] = skyGreen[i]
      skyBuf[o + 6] = skyTwinkle[i]
      skyBuf[o + 7] = skyDepth[i]
    }
    const skyVbo = ctx.createBuffer()
    ctx.bindBuffer(ctx.ARRAY_BUFFER, skyVbo)
    ctx.bufferData(ctx.ARRAY_BUFFER, skyBuf, ctx.STATIC_DRAW)
    ctx.enableVertexAttribArray(0)
    ctx.vertexAttribPointer(0, 3, ctx.FLOAT, false, 8 * 4, 0)
    ctx.enableVertexAttribArray(1)
    ctx.vertexAttribPointer(1, 4, ctx.FLOAT, false, 8 * 4, 3 * 4)
    ctx.enableVertexAttribArray(2)
    ctx.vertexAttribPointer(2, 1, ctx.FLOAT, false, 8 * 4, 7 * 4)

    quadVao = ctx.createVertexArray()
    ctx.bindVertexArray(quadVao)
    const quadVbo = ctx.createBuffer()
    ctx.bindBuffer(ctx.ARRAY_BUFFER, quadVbo)
    ctx.bufferData(
      ctx.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      ctx.STATIC_DRAW
    )
    ctx.enableVertexAttribArray(0)
    ctx.vertexAttribPointer(0, 2, ctx.FLOAT, false, 0, 0)

    oMaskTex = createTexture(buildOMaskCanvas(), true)

    arcVao = ctx.createVertexArray()
    ctx.bindVertexArray(arcVao)
    arcVbo = ctx.createBuffer()
    ctx.bindBuffer(ctx.ARRAY_BUFFER, arcVbo)
    ctx.bufferData(ctx.ARRAY_BUFFER, arcData.byteLength, ctx.DYNAMIC_DRAW)
    ctx.enableVertexAttribArray(0)
    ctx.vertexAttribPointer(0, 3, ctx.FLOAT, false, ARC_FLOAT_STRIDE * 4, 0)
    ctx.enableVertexAttribArray(1)
    ctx.vertexAttribPointer(1, 3, ctx.FLOAT, false, ARC_FLOAT_STRIDE * 4, 3 * 4)
    ctx.bindVertexArray(null)

    resizeOccFbo()
    await nextTask()

    const dyson = buildDysonMesh()
    dysonIndexCount = dyson.indices.length
    dysonVao = ctx.createVertexArray()
    ctx.bindVertexArray(dysonVao)
    const dVbo = ctx.createBuffer()
    ctx.bindBuffer(ctx.ARRAY_BUFFER, dVbo)
    ctx.bufferData(ctx.ARRAY_BUFFER, dyson.vertices, ctx.STATIC_DRAW)
    const dIbo = ctx.createBuffer()
    ctx.bindBuffer(ctx.ELEMENT_ARRAY_BUFFER, dIbo)
    ctx.bufferData(ctx.ELEMENT_ARRAY_BUFFER, dyson.indices, ctx.STATIC_DRAW)
    const dStride = 12 * 4
    ctx.enableVertexAttribArray(0)
    ctx.vertexAttribPointer(0, 3, ctx.FLOAT, false, dStride, 0)
    ctx.enableVertexAttribArray(1)
    ctx.vertexAttribPointer(1, 3, ctx.FLOAT, false, dStride, 3 * 4)
    ctx.enableVertexAttribArray(2)
    ctx.vertexAttribPointer(2, 4, ctx.FLOAT, false, dStride, 6 * 4)
    ctx.enableVertexAttribArray(3)
    ctx.vertexAttribPointer(3, 2, ctx.FLOAT, false, dStride, 10 * 4)
    ctx.bindVertexArray(null)

    await nextTask()

    syncAtlas()
    syncGlyphMesh(Math.min(width * 0.42, height * 0.44))
  }

  const resize = (w: number, h: number, r: number, cx: number) => {
    width = Math.max(1, w)
    height = Math.max(1, h)
    ratio = r
    centreX = cx
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    resizeOccFbo()
    ctx.viewport(0, 0, canvas.width, canvas.height)
  }

  const onThemeChange = () => {
    atlasVersion = -1
  }

  const writeConduitArc = (
    edgeSlot: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    strength: number,
    halfThick: number,
    amberMix: number
  ) => {
    let mx = (ax + bx) * 0.5
    let my = (ay + by) * 0.5
    let mz = (az + bz) * 0.5
    const mLen = Math.hypot(mx, my, mz)
    const minClear = Math.max(
      STAR_SIZE * 1.48,
      (Math.hypot(ax, ay, az) + Math.hypot(bx, by, bz)) * 0.54
    )
    if (mLen < 0.01) {
      mx = 0
      my = minClear
      mz = 0.2
    } else if (mLen < minClear) {
      const s = minClear / mLen
      mx *= s
      my *= s
      mz *= s
    }

    let cursor = edgeSlot * ARC_VERTS_PER_EDGE * ARC_FLOAT_STRIDE
    for (let i = 0; i <= ARC_SEGMENTS; i += 1) {
      const t = i / ARC_SEGMENTS
      const inv = 1 - t
      const px = inv * inv * ax + 2 * inv * t * mx + t * t * bx
      const py = inv * inv * ay + 2 * inv * t * my + t * t * by
      const pz = inv * inv * az + 2 * inv * t * mz + t * t * bz
      const tx = 2 * inv * (mx - ax) + 2 * t * (bx - mx)
      const ty = 2 * inv * (my - ay) + 2 * t * (by - my)
      const tLen = Math.hypot(tx, ty) || 1
      const ox = (-ty / tLen) * halfThick
      const oy = (tx / tLen) * halfThick

      arcData[cursor++] = px + ox
      arcData[cursor++] = py + oy
      arcData[cursor++] = pz
      arcData[cursor++] = t
      arcData[cursor++] = strength
      arcData[cursor++] = amberMix

      arcData[cursor++] = px - ox
      arcData[cursor++] = py - oy
      arcData[cursor++] = pz
      arcData[cursor++] = t
      arcData[cursor++] = strength
      arcData[cursor++] = amberMix
    }
  }

  const render = (
    scalar: Float64Array,
    _prevHovered: number,
    pointing: boolean,
    dragging: boolean
  ): { hovered: number } => {
    const pal = getPalette()
    syncAtlas()
    const radiusPx = scalar[S_RADIUS_PX]
    syncGlyphMesh(radiusPx)

    const cosY = scalar[S_COS_YAW]
    const sinY = scalar[S_SIN_YAW]
    const cosP = scalar[S_COS_PITCH]
    const sinP = scalar[S_SIN_PITCH]
    const clockS = scalar[S_CLOCK_S]
    const timeS = scalar[S_TIME_S]
    const pulse = scalar[S_PULSE]
    const ignite = scalar[S_IGNITE_S]
    const explode = scalar[S_EXPLODE]

    computeCrateOffsets(explode, crateOffsets)

    for (let s = 0; s < SHELLS.length; s += 1) {
      computeShellMatrix(s, clockS, cosY, sinY, cosP, sinP, shellMats, s * 9)
    }

    let hovered = -1
    if (pointing && !dragging) {
      hovered = pickCrateFromMatrices(
        shellMats,
        scalar[S_POINTER_X],
        scalar[S_POINTER_Y],
        scalar[S_CENTRE_X],
        scalar[S_CENTRE_Y],
        radiusPx,
        explode > 1e-4 ? crateOffsets : undefined
      )
    }

    let depMask = 0
    if (hovered >= 0) {
      const edges = crateEdges[hovered]
      for (let i = 0; i < edges.length; i += 1) {
        const [d, c] = edges[i]
        const other = d === hovered ? c : d
        if (other < 32) depMask |= 1 << other
      }
    }

    // Periodic amber (--warn) -> green (--ok) diagnostic spark cycling through analysis crates.
    const sparkCycle = 3.4
    const sparkIdx =
      Math.floor(timeS / sparkCycle) % Math.max(1, SPARK_CANDIDATES.length)
    const sparkLocalT = (timeS % sparkCycle) / 1.45
    const sparkCrate =
      SPARK_CANDIDATES.length > 0 && sparkLocalT < 1
        ? SPARK_CANDIDATES[sparkIdx]
        : -1
    const sparkPhase = sparkCrate >= 0 ? sparkLocalT : 0

    const centreNdcX = (2 * centreX) / width - 1
    const centreNdcY = 1 - (2 * scalar[S_CENTRE_Y]) / height
    const scaleNdcX = (2 * radiusPx) / width
    const scaleNdcY = (2 * radiusPx) / height
    const centreUvX = centreX / width
    const centreUvY = 1 - scalar[S_CENTRE_Y] / height
    const darkF = pal.dark ? 1 : 0

    // --- PASS 0: Third-Res Volumetric God-Ray Occlusion FBO ---
    if (occFbo) {
      ctx.bindFramebuffer(ctx.FRAMEBUFFER, occFbo)
      ctx.viewport(0, 0, occW, occH)
      ctx.clearColor(0, 0, 0, 1)
      ctx.clearDepth(1.0)
      ctx.clear(ctx.COLOR_BUFFER_BIT | ctx.DEPTH_BUFFER_BIT)

      // 0a: Bright emitter disc at star core.
      ctx.disable(ctx.DEPTH_TEST)
      ctx.depthMask(false)
      ctx.disable(ctx.BLEND)
      ctx.useProgram(occStarProg)
      ctx.uniform2f(u.occStar.centreNdc, centreNdcX, centreNdcY)
      ctx.uniform2f(u.occStar.scaleNdc, scaleNdcX, scaleNdcY)
      ctx.uniform1f(u.occStar.emitterRadius, STAR_SIZE * 1.15)
      ctx.uniform1f(u.occStar.pulse, pulse)
      ctx.uniform1f(u.occStar.ignite, ignite)
      ctx.uniform1f(u.occStar.dark, darkF)
      ctx.uniform3fv(u.occStar.mark, pal.markRgb)
      ctx.bindVertexArray(quadVao)
      ctx.drawArrays(ctx.TRIANGLE_STRIP, 0, 4)

      // 0b: Near-side Dyson rings carve real black shadow beams across the star!
      ctx.enable(ctx.DEPTH_TEST)
      ctx.depthFunc(ctx.LESS)
      ctx.depthMask(true)
      ctx.useProgram(occluderProg)
      ctx.uniformMatrix3fv(u.occluder.shellMat, false, shellMats)
      ctx.uniform3fv(u.occluder.crateOffset, crateOffsets)
      ctx.uniform2f(u.occluder.centreNdc, centreNdcX, centreNdcY)
      ctx.uniform2f(u.occluder.scaleNdc, scaleNdcX, scaleNdcY)
      ctx.bindVertexArray(dysonVao)
      ctx.drawElements(ctx.TRIANGLES, dysonIndexCount, ctx.UNSIGNED_INT, 0)

      ctx.bindFramebuffer(ctx.FRAMEBUFFER, null)
    }

    // --- MAIN FRAMEBUFFER ---
    ctx.viewport(0, 0, canvas.width, canvas.height)
    ctx.clearColor(0, 0, 0, 0)
    ctx.clearDepth(1.0)
    ctx.clear(ctx.COLOR_BUFFER_BIT | ctx.DEPTH_BUFFER_BIT)

    // --- PASS 1: 3-Layer Parallax Starfield ---
    ctx.disable(ctx.DEPTH_TEST)
    ctx.depthMask(false)
    ctx.enable(ctx.BLEND)
    ctx.blendFunc(ctx.ONE, ctx.ONE_MINUS_SRC_ALPHA)
    ctx.useProgram(skyProg)
    ctx.uniform2f(u.sky.viewport, width, height)
    ctx.uniform1f(u.sky.ratio, ratio)
    ctx.uniform1f(u.sky.yaw, scalar[S_YAW] + scalar[S_PARALLAX_X])
    ctx.uniform1f(u.sky.pitch, scalar[S_PITCH] + scalar[S_PARALLAX_Y])
    ctx.uniform1f(u.sky.time, timeS)
    ctx.uniform1f(u.sky.dark, darkF)
    ctx.uniform3fv(u.sky.ink, pal.inkRgb)
    ctx.uniform3fv(u.sky.mark, pal.markRgb)
    ctx.bindVertexArray(skyVao)
    ctx.drawArrays(ctx.POINTS, 0, SKY_STARS)

    // --- PASS 2: Silky Volumetric Corona ---
    ctx.useProgram(coronaProg)
    ctx.uniform2f(u.corona.centreNdc, centreNdcX, centreNdcY)
    ctx.uniform2f(u.corona.scaleNdc, scaleNdcX, scaleNdcY)
    ctx.uniform1f(u.corona.coronaRadius, CORONA_SIZE)
    ctx.uniform1f(u.corona.starRadius, STAR_SIZE)
    ctx.uniform1f(u.corona.time, timeS)
    ctx.uniform1f(u.corona.pulse, pulse)
    ctx.uniform1f(u.corona.ignite, ignite)
    ctx.uniform1f(u.corona.dark, darkF)
    ctx.uniform3fv(u.corona.mark, pal.markRgb)
    ctx.bindVertexArray(quadVao)
    ctx.drawArrays(ctx.TRIANGLE_STRIP, 0, 4)

    // --- PASS 3: Dramatically Lit 3D Dyson Megastructure ---
    ctx.enable(ctx.DEPTH_TEST)
    ctx.depthFunc(ctx.LESS)
    ctx.depthMask(true)
    ctx.disable(ctx.BLEND)
    ctx.useProgram(dysonProg)
    ctx.uniformMatrix3fv(u.dyson.shellMat, false, shellMats)
    ctx.uniform3fv(u.dyson.crateOffset, crateOffsets)
    ctx.uniform2f(u.dyson.centreNdc, centreNdcX, centreNdcY)
    ctx.uniform2f(u.dyson.scaleNdc, scaleNdcX, scaleNdcY)
    ctx.uniform3fv(u.dyson.paper, pal.paperRgb)
    ctx.uniform3fv(u.dyson.paperSunk, pal.paperSunkRgb)
    ctx.uniform3fv(u.dyson.ink, pal.inkRgb)
    ctx.uniform3fv(u.dyson.rule, pal.ruleRgb)
    ctx.uniform3fv(u.dyson.strong, pal.strongRgb)
    ctx.uniform3fv(u.dyson.mark, pal.markRgb)
    ctx.uniform3fv(u.dyson.warn, pal.warnRgb)
    ctx.uniform1f(u.dyson.dark, darkF)
    ctx.uniform1f(u.dyson.time, timeS)
    ctx.uniform1f(u.dyson.pulse, pulse)
    ctx.uniform1f(u.dyson.ignite, ignite)
    ctx.uniform1f(u.dyson.starRadius, STAR_SIZE)
    ctx.uniform1f(u.dyson.hoverCrate, hovered)
    ctx.uniform1ui(u.dyson.depMask, depMask >>> 0)
    ctx.uniform1f(u.dyson.sparkCrate, sparkCrate)
    ctx.uniform1f(u.dyson.sparkPhase, sparkPhase)
    ctx.bindVertexArray(dysonVao)
    ctx.drawElements(ctx.TRIANGLES, dysonIndexCount, ctx.UNSIGNED_INT, 0)

    // --- PASS 4: Concept A Blazing White-Gold Star + Emerald Containment Field ---
    ctx.enable(ctx.BLEND)
    ctx.blendFunc(ctx.ONE, ctx.ONE_MINUS_SRC_ALPHA)
    ctx.useProgram(starProg)
    ctx.uniform2f(u.star.centreNdc, centreNdcX, centreNdcY)
    ctx.uniform2f(u.star.scaleNdc, scaleNdcX, scaleNdcY)
    ctx.uniform1f(u.star.starRadius, STAR_SIZE)
    ctx.uniform1f(u.star.time, timeS)
    ctx.uniform1f(u.star.pulse, pulse)
    ctx.uniform1f(u.star.ignite, ignite)
    ctx.uniform1f(u.star.dark, darkF)
    ctx.uniform3fv(u.star.mark, pal.markRgb)
    ctx.uniform3fv(u.star.ink, pal.inkRgb)
    ctx.uniform1f(u.star.yaw, scalar[S_YAW] + scalar[S_PARALLAX_X])
    ctx.uniform1f(u.star.pitch, scalar[S_PITCH] + scalar[S_PARALLAX_Y])
    ctx.activeTexture(ctx.TEXTURE0)
    ctx.bindTexture(ctx.TEXTURE_2D, oMaskTex)
    ctx.uniform1i(u.star.oMask, 0)
    ctx.bindVertexArray(quadVao)
    ctx.drawArrays(ctx.TRIANGLE_STRIP, 0, 4)

    // --- PASS 5: Crisp Front-Facing Curved 3D Crate Lettering ---
    for (let c = 0; c < CRATE_COUNT; c += 1) {
      const m = crateShell[c] * 9
      const tx = crateLocalTan[c * 3]
      const ty = crateLocalTan[c * 3 + 1]
      const tz = crateLocalTan[c * 3 + 2]
      const worldTanX =
        shellMats[m] * tx + shellMats[m + 3] * ty + shellMats[m + 6] * tz
      crateFlip[c] = worldTanX < 0 ? 1 : 0
    }
    ctx.depthMask(false)
    ctx.useProgram(glyphProg)
    ctx.uniformMatrix3fv(u.glyph.shellMat, false, shellMats)
    ctx.uniform1fv(u.glyph.crateFlip, crateFlip)
    ctx.uniform3fv(u.glyph.crateOffset, crateOffsets)
    ctx.uniform2f(u.glyph.centreNdc, centreNdcX, centreNdcY)
    ctx.uniform2f(u.glyph.scaleNdc, scaleNdcX, scaleNdcY)
    ctx.uniform1f(u.glyph.radiusPx, radiusPx)
    ctx.uniform1f(u.glyph.hoverCrate, hovered)
    ctx.uniform1ui(u.glyph.depMask, depMask >>> 0)
    ctx.activeTexture(ctx.TEXTURE0)
    ctx.bindTexture(ctx.TEXTURE_2D, atlasTex)
    ctx.uniform1i(u.glyph.atlas, 0)
    ctx.bindVertexArray(glyphVao)
    ctx.drawElements(ctx.TRIANGLES, glyphIndexCount, ctx.UNSIGNED_SHORT, 0)

    // --- PASS 6: 3D Pipeline & Dependency Conduit Arcs (with amber -> green sparks) ---
    const activeEdges = hovered >= 0 ? crateEdges[hovered] : IDLE_PULSE_EDGES
    const arcCount = Math.min(MAX_ARCS, activeEdges.length)
    if (arcCount > 0) {
      for (let c = 0; c < CRATE_COUNT; c += 1) {
        const m = crateShell[c] * 9
        const lx = crateLocalMid[c * 3] + crateOffsets[c * 3]
        const ly = crateLocalMid[c * 3 + 1] + crateOffsets[c * 3 + 1]
        const lz = crateLocalMid[c * 3 + 2] + crateOffsets[c * 3 + 2]
        worldMid[c * 3] =
          shellMats[m] * lx + shellMats[m + 3] * ly + shellMats[m + 6] * lz
        worldMid[c * 3 + 1] =
          shellMats[m + 1] * lx + shellMats[m + 4] * ly + shellMats[m + 7] * lz
        worldMid[c * 3 + 2] =
          shellMats[m + 2] * lx + shellMats[m + 5] * ly + shellMats[m + 8] * lz
      }
      const baseStrength =
        hovered >= 0
          ? pal.dark
            ? 0.92
            : 0.78
          : (pal.dark ? 0.34 : 0.22) * (1 + ignite * 0.9 + explode * 0.65)
      const halfThick = (hovered >= 0 ? 1.7 : 1.15) / Math.max(150, radiusPx)
      for (let i = 0; i < arcCount; i += 1) {
        const [dep, consumer] = activeEdges[i]
        // Occasional amber diagnostic spark resolving to green along active pipeline edges.
        const isAmberEdge =
          hovered < 0 &&
          (dep === sparkCrate || consumer === sparkCrate) &&
          sparkPhase > 0 &&
          sparkPhase < 0.85
        writeConduitArc(
          i,
          worldMid[dep * 3],
          worldMid[dep * 3 + 1],
          worldMid[dep * 3 + 2],
          worldMid[consumer * 3],
          worldMid[consumer * 3 + 1],
          worldMid[consumer * 3 + 2],
          isAmberEdge ? Math.min(1, baseStrength * 2.1) : baseStrength,
          halfThick,
          isAmberEdge ? 1 : 0
        )
      }
      ctx.useProgram(arcProg)
      ctx.uniform2f(u.arc.centreNdc, centreNdcX, centreNdcY)
      ctx.uniform2f(u.arc.scaleNdc, scaleNdcX, scaleNdcY)
      ctx.uniform3fv(u.arc.mark, pal.markRgb)
      ctx.uniform3fv(u.arc.warn, pal.warnRgb)
      ctx.uniform1f(u.arc.dark, darkF)
      ctx.uniform1f(u.arc.time, timeS)
      ctx.bindVertexArray(arcVao)
      ctx.bindBuffer(ctx.ARRAY_BUFFER, arcVbo)
      ctx.bufferSubData(
        ctx.ARRAY_BUFFER,
        0,
        arcData.subarray(0, arcCount * ARC_VERTS_PER_EDGE * ARC_FLOAT_STRIDE)
      )
      for (let i = 0; i < arcCount; i += 1) {
        ctx.drawArrays(
          ctx.TRIANGLE_STRIP,
          i * ARC_VERTS_PER_EDGE,
          ARC_VERTS_PER_EDGE
        )
      }
    }

    // --- PASS 7: Sweeping Volumetric God-Rays & Shadow Beams! ---
    if (occTex) {
      ctx.disable(ctx.DEPTH_TEST)
      ctx.depthMask(false)
      ctx.enable(ctx.BLEND)
      if (pal.dark) {
        ctx.blendFunc(ctx.ONE, ctx.ONE)
      } else {
        ctx.blendFunc(ctx.ONE, ctx.ONE_MINUS_SRC_ALPHA)
      }
      ctx.useProgram(godrayProg)
      ctx.activeTexture(ctx.TEXTURE0)
      ctx.bindTexture(ctx.TEXTURE_2D, occTex)
      ctx.uniform1i(u.godray.occTex, 0)
      ctx.uniform2f(u.godray.centreUv, centreUvX, centreUvY)
      const maxDim = Math.max(width, height)
      ctx.uniform2f(u.godray.aspect, width / maxDim, height / maxDim)
      ctx.uniform1f(u.godray.dark, darkF)
      ctx.uniform1f(u.godray.ignite, ignite)
      ctx.uniform3fv(u.godray.mark, pal.markRgb)
      ctx.bindVertexArray(quadVao)
      ctx.drawArrays(ctx.TRIANGLE_STRIP, 0, 4)
    }

    ctx.depthMask(true)
    ctx.bindVertexArray(null)
    return { hovered }
  }

  const dispose = () => {
    canvas.removeEventListener("webglcontextlost", onLost)
    ctx.deleteProgram(skyProg)
    ctx.deleteProgram(occStarProg)
    ctx.deleteProgram(occluderProg)
    ctx.deleteProgram(godrayProg)
    ctx.deleteProgram(coronaProg)
    ctx.deleteProgram(starProg)
    ctx.deleteProgram(dysonProg)
    ctx.deleteProgram(glyphProg)
    ctx.deleteProgram(arcProg)
    if (occFbo) ctx.deleteFramebuffer(occFbo)
    if (occTex) ctx.deleteTexture(occTex)
    if (occDepth) ctx.deleteRenderbuffer(occDepth)
    if (oMaskTex) ctx.deleteTexture(oMaskTex)
    if (atlasTex) ctx.deleteTexture(atlasTex)
  }

  return {
    kind: "webgl2",
    setup,
    resize,
    onThemeChange,
    render,
    dispose,
  }
}
