// @ts-check

import tailwindcss from "@tailwindcss/vite"
import { defineConfig, fontProviders } from "astro/config"
import react from "@astrojs/react"
import sitemap from "@astrojs/sitemap"

// The site's fonts come from the installed @fontsource packages, so the build
// needs no network. Astro preloads them and gives each a fallback face with
// the same metrics. `optional`: a font that is not there for the first paint
// is not swapped in later, so text never moves (DESIGN.md, "Fonts"). Latin
// only: the site is in English, and a preload cannot pick one subset of a
// local font.
const LATIN = /** @type {[string, ...string[]]} */ ([
  "U+0000-00FF",
  "U+0131",
  "U+0152-0153",
  "U+02BB-02BC",
  "U+02C6",
  "U+02DA",
  "U+02DC",
  "U+0304",
  "U+0308",
  "U+0329",
  "U+2000-206F",
  "U+20AC",
  "U+2122",
  "U+2191",
  "U+2193",
  "U+2212",
  "U+2215",
  "U+FEFF",
  "U+FFFD",
])
const FONTSOURCE = "./node_modules"

// https://astro.build/config
export default defineConfig({
  site: "https://oxabl.org",
  trailingSlash: "always",
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [react(), sitemap()],
  fonts: [
    {
      provider: fontProviders.local(),
      display: "optional",
      name: "IBM Plex Sans Variable",
      cssVariable: "--font-plex-sans",
      fallbacks: ["sans-serif"],
      options: {
        variants: [
          {
            src: [
              `${FONTSOURCE}/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2`,
            ],
            weight: "100 700",
            style: "normal",
            unicodeRange: LATIN,
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      display: "optional",
      name: "IBM Plex Mono",
      cssVariable: "--font-plex-mono",
      fallbacks: ["monospace"],
      options: {
        variants: [
          {
            src: [
              `${FONTSOURCE}/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2`,
            ],
            weight: "400",
            style: "normal",
            unicodeRange: LATIN,
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      display: "optional",
      name: "Michroma",
      cssVariable: "--font-michroma",
      fallbacks: ["sans-serif"],
      options: {
        variants: [
          {
            src: [
              `${FONTSOURCE}/@fontsource/michroma/files/michroma-latin-400-normal.woff2`,
            ],
            weight: "400",
            style: "normal",
            unicodeRange: LATIN,
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      display: "optional",
      name: "Martian Mono Chrome",
      cssVariable: "--font-martian-chrome",
      fallbacks: ["monospace"],
      options: {
        variants: [
          {
            src: ["./src/assets/fonts/martian-mono-chrome.woff2"],
            weight: "400 500",
            style: "normal",
            unicodeRange: [
              "U+0020-0040",
              "U+0041-005A",
              "U+005B-0060",
              "U+007B-007E",
            ],
          },
        ],
      },
    },
  ],
})
