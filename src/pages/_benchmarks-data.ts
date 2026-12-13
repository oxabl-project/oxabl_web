// Single source of truth for all measured figures on /benchmarks/.
//
// Sources:
// 1. oxabl-benches results/2026-12-04-i7-11700/ (Intel Core i7-11700)
// 2. oxabl-benches results/2026-12-11-xeon-8462y/ (24-core Intel Xeon Platinum 8462Y+ VM)

export const BENCH_LINKS = {
  repo: "https://github.com/oxabl-project/oxabl-benches",
  i7Results:
    "https://github.com/oxabl-project/oxabl-benches/tree/main/results/2026-12-04-i7-11700",
  xeonResults:
    "https://github.com/oxabl-project/oxabl-benches/tree/main/results/2026-12-11-xeon-8462y",
} as const

export const CORPUS = {
  generator: "gen-workspace --preset erp",
  rawFiles: "14,380",
  compileUnits: "10,386",
  procedures: "8,210",
  classes: "2,176",
  includes: "3,992",
  rawLinesTotal: "5,495,462",
  rawAblBytes: "210.64 MB",
  expandedBytes: "1,384.77 MB",
  expandedGb: "1.385 GB",
  expandedLines: "35,668,825",
  expandedLinesShort: "35.7M",
  expandedTokens: "239,669,189",
  expansionFactor: "6.57×",
  schemaTables: "1,230",
  parseErrors: "0",
} as const

export const HERO_PARSE = {
  scaleMax: 110,
  ticks: [0, 25, 50, 75, 100] as const,
  headlineRatio: "78.4×",
  ratios: [
    { value: "78.4×", label: "Faster wall time" },
    { value: "70.1×", label: "Less CPU time" },
    { value: "13.9×", label: "Less peak RSS" },
  ] as const,
  entries: [
    {
      name: "oxabl",
      seconds: 1.31,
      display: "1.31 s",
      cpuSeconds: "20.4 CPU-s",
      peakRss: "330 MB RSS",
      rival: false,
    },
    {
      name: "Proparse 3.11.1 (Riverside)",
      seconds: 102.75,
      display: "102.75 s",
      cpuSeconds: "1,430 CPU-s",
      peakRss: "4,588 MB RSS",
      rival: true,
    },
  ] as const,
} as const

export type ComparisonBar = {
  label: string
  value: number
  display: string
  rival?: boolean
}

export type ComparisonGroup = {
  heading: string
  unitLabel?: string
  scale: "linear" | "log"
  logDomain?: readonly [number, number]
  logTicks?: readonly { value: number; label: string }[]
  ratioSummary?: string
  bars: readonly ComparisonBar[]
}

export type ComparisonChart = {
  id: string
  title: string
  caption: string
  sharedHeader?: string
  sharedLogDomain?: readonly [number, number]
  sharedLogTicks?: readonly { value: number; label: string }[]
  footnote?: string
  groups: readonly ComparisonGroup[]
}

const LSP_LOG_DOMAIN = [0.5, 5000] as const
const LSP_LOG_TICKS = [
  { value: 1, label: "1 ms" },
  { value: 10, label: "10 ms" },
  { value: 100, label: "100 ms" },
  { value: 1000, label: "1,000 ms" },
] as const

export const RIVERSIDE_CHARTS: readonly ComparisonChart[] = [
  {
    id: "riverside-lsp-latency",
    title: "Editor latency",
    caption:
      "Startup and median completion time in the 10,386-unit workspace. Values span over 1,000×, so bars use a base-10 log scale.",
    sharedHeader: "Log scale (base 10) / Lower is better / Milliseconds",
    sharedLogDomain: LSP_LOG_DOMAIN,
    sharedLogTicks: LSP_LOG_TICKS,
    groups: [
      {
        heading: "Startup (LSP initialize)",
        scale: "log",
        logDomain: LSP_LOG_DOMAIN,
        logTicks: LSP_LOG_TICKS,
        ratioSummary: "29× faster",
        bars: [
          { label: "oxabl", value: 50.0, display: "50.0 ms" },
          { label: "Riverside", value: 1449, display: "1,449 ms", rival: true },
        ],
      },
      {
        heading: "Completion, typical file (128 lines, 5 includes)",
        scale: "log",
        logDomain: LSP_LOG_DOMAIN,
        logTicks: LSP_LOG_TICKS,
        ratioSummary: "775× faster",
        bars: [
          { label: "oxabl", value: 0.72, display: "0.72 ms" },
          { label: "Riverside", value: 558, display: "558 ms", rival: true },
        ],
      },
      {
        heading: "Completion, large file (~18,000 lines)",
        scale: "log",
        logDomain: LSP_LOG_DOMAIN,
        logTicks: LSP_LOG_TICKS,
        ratioSummary: "1,670× faster",
        bars: [
          { label: "oxabl", value: 1.73, display: "1.73 ms" },
          { label: "Riverside", value: 2889, display: "2,889 ms", rival: true },
        ],
      },
    ],
  },
  {
    id: "riverside-lsp-memory",
    title: "Editor memory",
    caption:
      "Resident memory after opening a file and serving completions. OpenEdge sessions are excluded from both tools.",
    sharedHeader: "Linear scale / Lower is better / Megabytes",
    groups: [
      {
        heading: "Settled RSS, typical file",
        scale: "linear",
        ratioSummary: "15.8× less",
        bars: [
          { label: "oxabl", value: 78, display: "78 MB" },
          { label: "Riverside", value: 1236, display: "1,236 MB", rival: true },
        ],
      },
      {
        heading: "Settled RSS, large file (~18,000 lines)",
        scale: "linear",
        ratioSummary: "9.9× less",
        bars: [
          { label: "oxabl", value: 120, display: "120 MB" },
          { label: "Riverside", value: 1186, display: "1,186 MB", rival: true },
        ],
      },
    ],
  },
  {
    id: "riverside-build",
    title: "Workspace build",
    caption:
      "Tool-only CPU time and peak memory across a full cold build and a no-change rebuild of all 10,386 compile units.",
    footnote:
      "Tool processes only. OpenEdge _progres processes are excluded and never timed or counted.",
    groups: [
      {
        heading: "Cold build, tool CPU time",
        unitLabel: "Linear scale / Lower is better / CPU-seconds",
        scale: "linear",
        ratioSummary: "12.6× less CPU",
        bars: [
          { label: "oxabl build", value: 108, display: "108 s" },
          { label: "Riverside", value: 1357, display: "1,357 s", rival: true },
        ],
      },
      {
        heading: "No-change rebuild, tool CPU time",
        unitLabel: "Linear scale / Lower is better / CPU-seconds",
        scale: "linear",
        ratioSummary: "9.6× less CPU",
        bars: [
          { label: "oxabl build", value: 5.2, display: "5.2 s" },
          { label: "Riverside", value: 50.3, display: "50.3 s", rival: true },
        ],
      },
      {
        heading: "Cold build, peak memory",
        unitLabel: "Linear scale / Lower is better / Megabytes",
        scale: "linear",
        ratioSummary: "26× less memory",
        bars: [
          { label: "oxabl build", value: 267, display: "267 MB" },
          { label: "Riverside", value: 6905, display: "6,905 MB", rival: true },
        ],
      },
    ],
  },
] as const

export type ParserThroughputRow = {
  id: string
  name: string
  context: string
  minMbs: number
  maxMbs: number
  displayMbs: string
  linesPerSec: string
  highlight?: boolean
}

export const PARSER_THROUGHPUT = {
  logDomain: [1, 600] as readonly [number, number],
  logTicks: [
    { value: 1, label: "1" },
    { value: 10, label: "10" },
    { value: 100, label: "100" },
    { value: 500, label: "500" },
  ] as const,
  rows: [
    {
      id: "swc-next",
      name: "swc-next",
      context: "JS/TS, Rust",
      minMbs: 315,
      maxMbs: 412,
      displayMbs: "315–412 MB/s",
      linesPerSec: "6.58M–13.60M lines/s",
    },
    {
      id: "oxc",
      name: "oxc",
      context: "JS/TS, Rust",
      minMbs: 152,
      maxMbs: 225,
      displayMbs: "152–225 MB/s",
      linesPerSec: "3.45M–9.32M lines/s",
    },
    {
      id: "oxabl-parse",
      name: "oxabl",
      context: "ABL, Rust (no LTO)",
      minMbs: 93,
      maxMbs: 137,
      displayMbs: "93–137 MB/s",
      linesPerSec: "2.39M–3.24M lines/s",
      highlight: true,
    },
    {
      id: "ruff",
      name: "ruff",
      context: "Python, Rust",
      minMbs: 62,
      maxMbs: 103,
      displayMbs: "62–103 MB/s",
      linesPerSec: "2.15M–3.21M lines/s",
    },
    {
      id: "swc",
      name: "swc",
      context: "JS/TS, Rust",
      minMbs: 64,
      maxMbs: 99,
      displayMbs: "64–99 MB/s",
      linesPerSec: "1.34M–2.93M lines/s",
    },
    {
      id: "esbuild",
      name: "esbuild",
      context: "JS/TS, Go (parse + bind)",
      minMbs: 20,
      maxMbs: 26,
      displayMbs: "20–26 MB/s",
      linesPerSec: "409K–873K lines/s",
    },
    {
      id: "tree-sitter",
      name: "tree-sitter",
      context: "JS, C (full CST)",
      minMbs: 8.1,
      maxMbs: 9.6,
      displayMbs: "8.1–9.6 MB/s",
      linesPerSec: "169K–397K lines/s",
    },
    {
      id: "proparse-pinned",
      name: "Proparse",
      context: "ABL, Java (full front end, SerialGC)",
      minMbs: 1.98,
      maxMbs: 1.98,
      displayMbs: "1.98 MB/s",
      linesPerSec: "51.1K lines/s",
    },
  ] as readonly ParserThroughputRow[],
} as const

export const CAVEATS = [
  {
    lead: "Languages differ:",
    body: "ABL is case-insensitive with 1,001 abbreviated keywords and a textual preprocessor; JavaScript, TypeScript and Python are case-sensitive with far fewer keywords and no preprocessor.",
  },
  {
    lead: "Parser scope differs:",
    body: "esbuild also binds scopes and folds constants alongside Go's garbage collector; tree-sitter builds a full concrete syntax tree with a GLR interpreter for incremental editing.",
  },
  {
    lead: "Release profiles differ:",
    body: "oxc, swc, swc-next and ruff use fat LTO; oxabl ran with Cargo's default release profile (no LTO) and owned pools.",
  },
  {
    lead: "Synthetic ABL inputs and VM runs:",
    body: "The ABL workspace is generated from a fixed seed so every run is reproducible without private code (the JS, TS and Python inputs are real public files). The Xeon runs executed on a shared KVM VM, which adds run-to-run variance.",
  },
  {
    lead: "No OpenEdge timings:",
    body: "OpenEdge itself is never timed or counted. Build benchmarks measure tool processes only.",
  },
] as const

export const MACHINES = [
  {
    id: "i7-11700",
    label: "Run 1 / 2026-12-04",
    title: "Intel Core i7-11700",
    resultsUrl: BENCH_LINKS.i7Results,
    resultsLabel: "results/2026-12-04-i7-11700",
    specs: [
      [
        "Hardware",
        "Intel Core i7-11700 (8 cores / 16 threads), 32 GiB RAM, Linux 7.2",
      ],
      [
        "Tools",
        "oxabl 10.0.1 (VS Code extension 0.17.1, commit 34f5685), rustc 1.100.0; Riverside 1.38.1 (language server 1.28.1, Proparse 3.11.1, Adoptium Java 21.0.13, buildMode 4 for LSP)",
      ],
      ["Compiler", "OpenEdge 12.8.9 (8 workers; OpenEdge itself never timed)"],
      [
        "Measures",
        "Median of 3 passes: LSP latency (4 contexts × 30 requests) and settled RSS (oxabl: lsp + daemon, 2 processes; Riverside: JVM, 1 process), tool-only build CPU and peak RSS, unpinned 1-thread parse (oxabl 13.35 s vs Proparse 276.5 s, 20.7×)",
      ],
      [
        "Spreads",
        "Cold build CPU: oxabl 107.0–108.8 s, Riverside 1,201–1,420 s. No-change rebuild CPU: oxabl 4.6–6.3 s, Riverside 43.4–60.4 s. Cold build peak RSS: oxabl 261–281 MB, Riverside 4,223–7,541 MB.",
      ],
    ] as const,
  },
  {
    id: "xeon-8462y",
    label: "Run 2 / 2026-12-11",
    title: "24-core Intel Xeon Platinum 8462Y+ VM",
    resultsUrl: BENCH_LINKS.xeonResults,
    resultsLabel: "results/2026-12-11-xeon-8462y",
    specs: [
      [
        "Hardware",
        "Intel Xeon Platinum 8462Y+ KVM VM, 24 cores, 62 GiB RAM, Linux 7.2.15",
      ],
      [
        "Toolchains",
        "oxabl 10.1.0 + 42 commits (front end at commit 40c7494, default release, no LTO, jemalloc), rustc 1.100.0, OpenJDK 21.0.13.1, Go 1.27.4, GCC 16.2.1",
      ],
      [
        "Parsers",
        "Proparse 3.11.1, swc-next 0.10.1, oxc 0.162.0, ruff 0.17.7, swc 48.1.1, esbuild v0.28.2 (cal.com.tsx excluded due to 1,330 errors), tree-sitter 0.27.2 (JS grammar 0.25.0)",
      ],
      [
        "Measures",
        "16-core pinned ERP parse (spreads: oxabl 1.28–1.35 s; Proparse G1GC warm passes 2–3 99.81–105.69 s) and 1-core pinned MB/s with AST drop included. Full ABL disk CLI front end: 97.6 MB/s (14.19 s); tokenize only: 245–390 MB/s. Pinning Proparse to 1 core switches OpenJDK to SerialGC (698.0 s, 1.98 MB/s).",
      ],
    ] as const,
  },
] as const
