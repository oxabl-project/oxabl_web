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
  oxablCommitI7:
    "https://github.com/oxabl-project/oxabl/commit/34f568533c897a5735394b077ab489f446e4f8b6",
  oxablCommitXeon: "https://github.com/oxabl-project/oxabl/commit/f163ceb4",
} as const

export const CORPUS = {
  generator: "gen-workspace --preset erp",
  rawFiles: "14,380",
  ablFiles: "14,378",
  compileUnits: "10,386",
  procedures: "8,210",
  classes: "2,176",
  includes: "3,992",
  rawLinesTotal: "5,495,462",
  rawAblBytes: "210.64 MB",
  rawAblLines: "5,360,149",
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
  date: "2026-12-11",
  machine: "24-core Intel Xeon Platinum 8462Y+ VM",
  threads: 16,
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
      detail: "conformance --preprocess -j 16 · no LTO · pinned to 16 cores",
      seconds: 1.31,
      display: "1.31 s",
      spread: "1.28–1.35 s",
      cpuSeconds: "20.4 CPU-s",
      peakRss: "330 MB RSS",
      throughput: "1,057 MB/s agg (66.1 MB/s per core)",
      linesPerSec: "27.2M lines/s agg",
      rival: false,
    },
    {
      name: "Proparse 3.11.1 (Riverside)",
      detail: "Java 21 · G1GC · warm passes 2–3 · pinned to 16 cores",
      seconds: 102.75,
      display: "102.75 s",
      spread: "99.81–105.69 s",
      cpuSeconds: "1,430 CPU-s",
      peakRss: "4,588 MB RSS",
      throughput: "13.5 MB/s agg (0.84 MB/s per core)",
      linesPerSec: "347K lines/s agg",
      rival: true,
    },
  ] as const,
} as const

export type ComparisonBar = {
  label: string
  sublabel?: string
  value: number
  display: string
  rival?: boolean
  threads?: string
  note?: string
}

export type ComparisonGroup = {
  heading: string
  unit: string
  unitLabel: string
  scale: "linear" | "log"
  // For log scales: min decade and max decade (e.g. [0.1, 10000]).
  logDomain?: readonly [number, number]
  logTicks?: readonly { value: number; label: string }[]
  ratioSummary?: string
  bars: readonly ComparisonBar[]
}

export type ComparisonChart = {
  id: string
  title: string
  caption: string
  meta: string
  footnote?: string
  groups: readonly ComparisonGroup[]
}

export const RIVERSIDE_CHARTS: readonly ComparisonChart[] = [
  {
    id: "riverside-lsp-latency",
    title: "Editor LSP latency",
    caption:
      "Startup and completion latency in the generated 10,386-unit workspace. Ranges span over 1,000×, so bars use a base-10 log scale.",
    meta: "2026-12-04 · Intel Core i7-11700 (8 cores / 16 threads) · median of 3 passes · completion p50 over 4 contexts, 30 requests each",
    footnote:
      "Typical file: src/app/m12/p1299.p (128 lines, 5 includes). Large file: src/app/m17/p1792.p (~18,000 lines). Both extensions started as VS Code launches them, with Riverside in buildMode 4 (No build).",
    groups: [
      {
        heading: "LSP initialize · typical file",
        unit: "ms",
        unitLabel: "Log scale (base 10) / Lower is better / Milliseconds",
        scale: "log",
        logDomain: [0.5, 5000],
        logTicks: [
          { value: 1, label: "1 ms" },
          { value: 10, label: "10 ms" },
          { value: 100, label: "100 ms" },
          { value: 1000, label: "1,000 ms" },
        ],
        ratioSummary: "29× faster",
        bars: [
          {
            label: "oxabl 10.0.1",
            sublabel: "extension 0.17.1 · lsp + daemon",
            value: 50.0,
            display: "50.0 ms",
          },
          {
            label: "Riverside 1.38.1",
            sublabel: "language server 1.28.1 · Java 21",
            value: 1449,
            display: "1,449 ms",
            rival: true,
          },
        ],
      },
      {
        heading: "Completion p50 · typical file (128 lines, 5 includes)",
        unit: "ms",
        unitLabel: "Log scale (base 10) / Lower is better / Milliseconds",
        scale: "log",
        logDomain: [0.5, 5000],
        logTicks: [
          { value: 1, label: "1 ms" },
          { value: 10, label: "10 ms" },
          { value: 100, label: "100 ms" },
          { value: 1000, label: "1,000 ms" },
        ],
        ratioSummary: "775× faster",
        bars: [
          {
            label: "oxabl 10.0.1",
            sublabel: "lsp.jsonl · 4 contexts × 30 requests",
            value: 0.72,
            display: "0.72 ms",
          },
          {
            label: "Riverside 1.38.1",
            sublabel: "lsp.jsonl · 4 contexts × 30 requests",
            value: 558,
            display: "558 ms",
            rival: true,
          },
        ],
      },
      {
        heading: "Completion p50 · large file (~18,000 lines)",
        unit: "ms",
        unitLabel: "Log scale (base 10) / Lower is better / Milliseconds",
        scale: "log",
        logDomain: [0.5, 5000],
        logTicks: [
          { value: 1, label: "1 ms" },
          { value: 10, label: "10 ms" },
          { value: 100, label: "100 ms" },
          { value: 1000, label: "1,000 ms" },
        ],
        ratioSummary: "1,670× faster",
        bars: [
          {
            label: "oxabl 10.0.1",
            sublabel: "lsp.jsonl · 4 contexts × 30 requests",
            value: 1.73,
            display: "1.73 ms",
          },
          {
            label: "Riverside 1.38.1",
            sublabel: "lsp.jsonl · 4 contexts × 30 requests",
            value: 2889,
            display: "2,889 ms",
            rival: true,
          },
        ],
      },
    ],
  },
  {
    id: "riverside-lsp-memory",
    title: "Editor settled memory",
    caption:
      "Resident memory after opening a file and serving completion requests. OpenEdge sessions are excluded from both tools.",
    meta: "2026-12-04 · Intel Core i7-11700 (8 cores / 16 threads, 32 GiB RAM) · median of 3 passes",
    footnote:
      "For oxabl, memory sums oxabl lsp and its background daemon (2 processes). For Riverside, memory is its language server JVM (1 process).",
    groups: [
      {
        heading: "Settled RSS · typical file",
        unit: "MB",
        unitLabel: "Linear scale / Lower is better / Megabytes",
        scale: "linear",
        ratioSummary: "15.8× less",
        bars: [
          {
            label: "oxabl 10.0.1",
            sublabel: "lsp + daemon · 2 processes",
            value: 78,
            display: "78 MB",
          },
          {
            label: "Riverside 1.38.1",
            sublabel: "JVM · 1 process",
            value: 1236,
            display: "1,236 MB",
            rival: true,
          },
        ],
      },
      {
        heading: "Settled RSS · large file (~18,000 lines)",
        unit: "MB",
        unitLabel: "Linear scale / Lower is better / Megabytes",
        scale: "linear",
        ratioSummary: "9.9× less",
        bars: [
          {
            label: "oxabl 10.0.1",
            sublabel: "lsp + daemon · 2 processes",
            value: 120,
            display: "120 MB",
          },
          {
            label: "Riverside 1.38.1",
            sublabel: "JVM · 1 process",
            value: 1186,
            display: "1,186 MB",
            rival: true,
          },
        ],
      },
    ],
  },
  {
    id: "riverside-build",
    title: "Workspace build CPU time and memory",
    caption:
      "Tool-only CPU time and peak RSS for a full build and a no-change rebuild of all 10,386 compile units (0 errors on every pass).",
    meta: "2026-12-04 · Intel Core i7-11700 (8 cores / 16 threads, 32 GiB RAM) · 8 OpenEdge 12.8.9 workers · median of 3 passes",
    footnote:
      "OpenEdge _progres processes are never timed or counted. Riverside's cold-build peak RSS ranged from 4,223 to 7,541 MB across passes as its JVM grew its heap before collecting.",
    groups: [
      {
        heading: "Cold build · tool CPU time (user + sys)",
        unit: "s",
        unitLabel: "Linear scale / Lower is better / CPU-seconds",
        scale: "linear",
        ratioSummary: "12.6× less CPU",
        bars: [
          {
            label: "oxabl build",
            sublabel: "build.jsonl · 107.0–108.8 s",
            value: 108,
            display: "108 s",
          },
          {
            label: "Riverside (Build everything)",
            sublabel: "build.jsonl · 1,201–1,420 s",
            value: 1357,
            display: "1,357 s",
            rival: true,
          },
        ],
      },
      {
        heading: "No-change rebuild · tool CPU time (user + sys)",
        unit: "s",
        unitLabel: "Linear scale / Lower is better / CPU-seconds",
        scale: "linear",
        ratioSummary: "9.6× less CPU",
        bars: [
          {
            label: "oxabl build",
            sublabel: "build.jsonl · 4.6–6.3 s",
            value: 5.2,
            display: "5.2 s",
          },
          {
            label: "Riverside (Build everything)",
            sublabel: "build.jsonl · 43.4–60.4 s",
            value: 50.3,
            display: "50.3 s",
            rival: true,
          },
        ],
      },
      {
        heading: "Cold build · peak RSS (tool processes only)",
        unit: "MB",
        unitLabel: "Linear scale / Lower is better / Megabytes",
        scale: "linear",
        ratioSummary: "26× less memory",
        bars: [
          {
            label: "oxabl build",
            sublabel: "build.jsonl · 261–281 MB",
            value: 267,
            display: "267 MB",
          },
          {
            label: "Riverside (Build everything)",
            sublabel: "build.jsonl · 4,223–7,541 MB",
            value: 6905,
            display: "6,905 MB",
            rival: true,
          },
        ],
      },
    ],
  },
  {
    id: "riverside-parse",
    title: "Full-workspace parse on 1 and 16 threads",
    caption:
      "Preprocess, expand includes and parse all 10,386 compile units (1.385 GB expanded, 0 errors), measured on both machines. Proparse figures are warm passes 2–3.",
    meta: "2026-12-04 (Intel Core i7-11700, unpinned workers) & 2026-12-11 (24-core Intel Xeon Platinum 8462Y+ VM, core-pinned)",
    footnote:
      "Pinning the JVM to 1 core on the Xeon VM makes OpenJDK 21 switch from G1GC to SerialGC and run JIT on that core (698.0 s, 637 MB RSS, 49.2× slower). The unpinned 1-thread i7-11700 run keeps background G1GC and JIT threads (276.5 s, 1,722 MB RSS, 20.7× slower). Batch parsing against Proparse is 21×–78× faster and uses 14×–45× less memory.",
    groups: [
      {
        heading: "Wall time · 16 threads",
        unit: "s",
        unitLabel: "Linear scale / Lower is better / Seconds",
        scale: "linear",
        ratioSummary: "47× faster (i7) · 78.4× faster (Xeon)",
        bars: [
          {
            label: "oxabl · Xeon 8462Y+ VM (2026-12-11)",
            sublabel: "conformance --preprocess · 1.28–1.35 s",
            threads: "16 threads pinned",
            value: 1.31,
            display: "1.31 s",
          },
          {
            label: "Proparse 3.11.1 · Xeon 8462Y+ VM (2026-12-11)",
            sublabel: "Java 21, G1GC · warm passes 99.81–105.69 s",
            threads: "16 threads pinned",
            value: 102.75,
            display: "102.75 s",
            rival: true,
          },
          {
            label: "oxabl 10.0.1 · Core i7-11700 (2026-12-04)",
            sublabel: "compare.sh · 2.11–2.14 s",
            threads: "16 threads",
            value: 2.13,
            display: "2.13 s",
          },
          {
            label: "Proparse 3.11.1 · Core i7-11700 (2026-12-04)",
            sublabel: "Java 21, G1GC · warm passes 98.9–100.4 s",
            threads: "16 threads",
            value: 99.7,
            display: "99.7 s",
            rival: true,
          },
        ],
      },
      {
        heading: "Wall time · 1 thread (unpinned vs core-pinned JVM)",
        unit: "s",
        unitLabel: "Linear scale / Lower is better / Seconds",
        scale: "linear",
        ratioSummary: "20.7× faster unpinned (i7) · 49.2× pinned (Xeon)",
        bars: [
          {
            label: "oxabl 10.0.1 · Core i7-11700 (2026-12-04)",
            sublabel: "compare.sh · 13.26–13.62 s",
            threads: "1 thread unpinned",
            value: 13.35,
            display: "13.35 s",
          },
          {
            label: "Proparse 3.11.1 · Core i7-11700 (2026-12-04)",
            sublabel: "Java 21, G1GC + bg JIT · warm passes 270.8–282.1 s",
            threads: "1 worker unpinned",
            value: 276.5,
            display: "276.5 s",
            rival: true,
          },
          {
            label: "oxabl · Xeon 8462Y+ VM (2026-12-11)",
            sublabel: "conformance --preprocess · warm 12.73–17.54 s",
            threads: "1 thread pinned",
            value: 14.19,
            display: "14.19 s",
          },
          {
            label: "Proparse 3.11.1 · Xeon 8462Y+ VM (2026-12-11)",
            sublabel: "Java 21, forced SerialGC · warm passes 688.8–707.1 s",
            threads: "1 core pinned",
            value: 698.0,
            display: "698.0 s",
            rival: true,
          },
        ],
      },
      {
        heading: "Peak RSS · 16 threads and 1 thread",
        unit: "MB",
        unitLabel: "Linear scale / Lower is better / Megabytes",
        scale: "linear",
        ratioSummary: "13.9×–45× less memory",
        bars: [
          {
            label: "oxabl · Xeon 8462Y+ VM (2026-12-11)",
            sublabel: "conformance --preprocess -j 16",
            threads: "16 threads pinned",
            value: 330,
            display: "330 MB",
          },
          {
            label: "Proparse 3.11.1 · Xeon 8462Y+ VM (2026-12-11)",
            sublabel: "Java 21, G1GC · default heap",
            threads: "16 threads pinned",
            value: 4588,
            display: "4,588 MB",
            rival: true,
          },
          {
            label: "oxabl 10.0.1 · Core i7-11700 (2026-12-04)",
            sublabel: "compare.sh --threads 16",
            threads: "16 threads",
            value: 212,
            display: "212 MB",
          },
          {
            label: "Proparse 3.11.1 · Core i7-11700 (2026-12-04)",
            sublabel: "Java 21, G1GC · default heap",
            threads: "16 threads",
            value: 8336,
            display: "8,336 MB",
            rival: true,
          },
          {
            label: "oxabl 10.0.1 · Core i7-11700 (2026-12-04)",
            sublabel: "compare.sh --threads 1",
            threads: "1 thread unpinned",
            value: 38,
            display: "38 MB",
          },
          {
            label: "Proparse 3.11.1 · Core i7-11700 (2026-12-04)",
            sublabel: "Java 21, G1GC · default heap",
            threads: "1 worker unpinned",
            value: 1722,
            display: "1,722 MB",
            rival: true,
          },
          {
            label: "oxabl · Xeon 8462Y+ VM (2026-12-11)",
            sublabel: "conformance --preprocess -j 1",
            threads: "1 thread pinned",
            value: 38.3,
            display: "38.3 MB",
          },
          {
            label: "Proparse 3.11.1 · Xeon 8462Y+ VM (2026-12-11)",
            sublabel: "Java 21, SerialGC · default heap",
            threads: "1 core pinned",
            value: 637,
            display: "637 MB",
            rival: true,
          },
        ],
      },
    ],
  },
] as const

export type ParserThroughputRow = {
  id: string
  name: string
  runtime: string
  scopeTag: string
  languageScope: string
  inputs: string
  minMbs: number
  maxMbs: number
  displayMbs: string
  linesPerSec: string
  highlight?: boolean
  reference?: boolean
  note?: string
}

export const PARSER_THROUGHPUT = {
  date: "2026-12-11",
  machine:
    "24-core Intel Xeon Platinum 8462Y+ VM (62 GiB RAM, Linux 7.2.15, rustc 1.100.0, OpenJDK 21.0.13.1, Go 1.27.4, GCC 16.2.1)",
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
      name: "swc-next 0.10.1",
      runtime: "Rust · bump arena · fat LTO",
      scopeTag: "Parse only",
      languageScope: "JS/TS parse only",
      inputs: "typescript.js, checker.ts, cal.com.tsx, three.module.js",
      minMbs: 315,
      maxMbs: 412,
      displayMbs: "315–412 MB/s",
      linesPerSec: "6.58M–13.60M lines/s",
    },
    {
      id: "oxabl-lex",
      name: "oxabl (tokenize only)",
      runtime: "Rust · no LTO · jemalloc",
      scopeTag: "Lex only",
      languageScope: "Preprocessed ABL lex only",
      inputs:
        "large_mixed (1.05 MB), lsp_bench (131 KB), ERP largest root (1.22 MB), ERP 10,386 units (1.385 GB)",
      minMbs: 245,
      maxMbs: 390,
      displayMbs: "245–390 MB/s",
      linesPerSec: "7.97M–9.43M lines/s",
      highlight: true,
      note: "343 MB/s across all 10,386 expanded ERP units",
    },
    {
      id: "oxc",
      name: "oxc 0.162.0",
      runtime: "Rust · bump arena · fat LTO",
      scopeTag: "Parse only",
      languageScope: "JS/TS parse only",
      inputs: "typescript.js, checker.ts, cal.com.tsx, three.module.js",
      minMbs: 152,
      maxMbs: 225,
      displayMbs: "152–225 MB/s",
      linesPerSec: "3.45M–9.32M lines/s",
    },
    {
      id: "oxabl-parse",
      name: "oxabl (lex + parse)",
      runtime: "Rust · owned pools · no LTO · jemalloc",
      scopeTag: "Lex + parse",
      languageScope: "Preprocessed ABL lex + parse",
      inputs:
        "large_mixed (1.05 MB), lsp_bench (131 KB), ERP largest root (1.22 MB), ERP 10,386 units (1.385 GB)",
      minMbs: 93,
      maxMbs: 137,
      displayMbs: "93–137 MB/s",
      linesPerSec: "2.39M–3.24M lines/s",
      highlight: true,
      note: "104 MB/s across all 10,386 expanded ERP units",
    },
    {
      id: "oxabl-cli",
      name: "oxabl (full front end, disk CLI)",
      runtime: "Rust · no LTO · 1 core pinned",
      scopeTag: "Full front end",
      languageScope: "ABL preprocess + includes + parse",
      inputs: "ERP 10,386 units (1.385 GB expanded / 210.6 MB raw)",
      minMbs: 97.6,
      maxMbs: 97.6,
      displayMbs: "97.6 MB/s",
      linesPerSec: "2.51M lines/s exp",
      highlight: true,
      note: "14.8 MB/s raw · 14.19 s median (12.73–17.54 s)",
    },
    {
      id: "oxabl-inmem",
      name: "oxabl (full front end, in-memory)",
      runtime: "Rust · no LTO · 1 core pinned",
      scopeTag: "Full front end",
      languageScope: "ABL preprocess + includes + parse",
      inputs: "ERP 10,386 units (1.385 GB expanded / 210.6 MB raw)",
      minMbs: 88.3,
      maxMbs: 88.3,
      displayMbs: "88.3 MB/s",
      linesPerSec: "2.27M lines/s exp",
      highlight: true,
      note: "13.4 MB/s raw · 15.69 s median (15.23–16.70 s)",
    },
    {
      id: "ruff",
      name: "ruff 0.17.7",
      runtime: "Rust · ruff_python_parser · fat LTO",
      scopeTag: "Parse only",
      languageScope: "Python parse only",
      inputs:
        "dataset.py (43 KB), pydantic_types.py (27 KB), test_descr.py (202 KB)",
      minMbs: 62,
      maxMbs: 103,
      displayMbs: "62–103 MB/s",
      linesPerSec: "2.15M–3.21M lines/s",
      note: "77–122 MB/s without AST drop",
    },
    {
      id: "swc",
      name: "swc 48.1.1",
      runtime: "Rust · classic heap AST · fat LTO",
      scopeTag: "Parse only",
      languageScope: "JS/TS parse only",
      inputs: "typescript.js, checker.ts, cal.com.tsx, three.module.js",
      minMbs: 64,
      maxMbs: 99,
      displayMbs: "64–99 MB/s",
      linesPerSec: "1.34M–2.93M lines/s",
      note: "64–120 MB/s without AST drop",
    },
    {
      id: "esbuild",
      name: "esbuild v0.28.2",
      runtime: "Go 1.27.4 · GOMAXPROCS=1",
      scopeTag: "Parse + bind",
      languageScope: "JS/TS parse + scope binding + Go GC",
      inputs: "typescript.js, checker.ts, three.module.js",
      minMbs: 20,
      maxMbs: 26,
      displayMbs: "20–26 MB/s",
      linesPerSec: "409K–873K lines/s",
      note: "cal.com.tsx excluded (1,330 duplicate export errors)",
    },
    {
      id: "tree-sitter",
      name: "tree-sitter 0.27.2",
      runtime: "C (GCC 16.2.1) · JS grammar 0.25",
      scopeTag: "Full CST",
      languageScope: "JS concrete syntax tree (GLR)",
      inputs: "typescript.js (8.21 MB), three.module.js (1.31 MB)",
      minMbs: 8.1,
      maxMbs: 9.6,
      displayMbs: "8.1–9.6 MB/s",
      linesPerSec: "169K–397K lines/s",
    },
    {
      id: "proparse-unpinned",
      name: "Proparse 3.11.1 (unpinned ref.)",
      runtime: "Java 21 · G1GC + bg JIT · i7-11700",
      scopeTag: "Full front end",
      languageScope: "ABL preprocess + includes + parse (warm passes 2–3)",
      inputs: "ERP 10,386 units (1.385 GB expanded / 210.6 MB raw)",
      minMbs: 5.01,
      maxMbs: 5.01,
      displayMbs: "5.01 MB/s",
      linesPerSec: "129K lines/s exp",
      reference: true,
      note: "0.76 MB/s raw · 276.5 s median (1 worker unpinned, 2026-12-04)",
    },
    {
      id: "proparse-pinned",
      name: "Proparse 3.11.1 (1 core pinned)",
      runtime: "Java 21 · forced SerialGC · Xeon VM",
      scopeTag: "Full front end",
      languageScope: "ABL preprocess + includes + parse (warm passes 2–3)",
      inputs: "ERP 10,386 units (1.385 GB expanded / 210.6 MB raw)",
      minMbs: 1.98,
      maxMbs: 1.98,
      displayMbs: "1.98 MB/s",
      linesPerSec: "51.1K lines/s exp",
      note: "0.30 MB/s raw · 698.0 s median (SerialGC due to 1-core pin)",
    },
  ] as readonly ParserThroughputRow[],
  stageSplit: {
    totalSeconds: "15.69 s",
    totalRate: "88.3 MB/s",
    stages: [
      {
        name: "Preprocess",
        seconds: "1.04 s",
        rate: "1,338 MB/s",
        share: 6.6,
      },
      {
        name: "Lex",
        seconds: "4.04 s",
        rate: "343 MB/s",
        share: 25.7,
      },
      {
        name: "Parse + AST build & drop",
        seconds: "~10.6 s",
        rate: "131 MB/s",
        share: 67.7,
      },
    ] as const,
  },
} as const

export type HistoryStep = {
  commit: string
  label: string
  detail: string
  largeMixedMs: number
  largeMixedMbs: string
  lspBenchMs: number
  lspBenchMbs: string
  allocs?: string
  isCurrent?: boolean
}

export const HISTORY_STEPS: readonly HistoryStep[] = [
  {
    commit: "888c13a4~1",
    label: "Before pools",
    detail: "48 B Token · heap String · Box<Expression> · 744 B Statement",
    largeMixedMs: 25.66,
    largeMixedMbs: "40.9 MB/s",
    lspBenchMs: 2.19,
    lspBenchMbs: "59.9 MB/s",
    allocs: "11,877 allocs (3.9 MB)",
  },
  {
    commit: "fb7bc657~1",
    label: "NamePool + ExprPool (#632)",
    detail: "Flat identifier & expression pools · 48 B Copy Expression",
    largeMixedMs: 18.74,
    largeMixedMbs: "55.9 MB/s",
    lspBenchMs: 1.46,
    lspBenchMbs: "89.6 MB/s",
  },
  {
    commit: "fb7bc657",
    label: "12-byte Copy Token (#639)",
    detail: "Zero-copy {kind, start: u32, end: u32} · on-demand slicing",
    largeMixedMs: 14.14,
    largeMixedMbs: "74.2 MB/s",
    lspBenchMs: 1.04,
    lspBenchMbs: "125.3 MB/s",
  },
  {
    commit: "f163ceb4",
    label: "StmtPool + 112 B Statement (#643–#663)",
    detail: "Contiguous statement pool · pooled ASSIGN/RUN lists",
    largeMixedMs: 11.0,
    largeMixedMbs: "95.3 MB/s",
    lspBenchMs: 0.95,
    lspBenchMbs: "137.3 MB/s",
    allocs: "26 allocs (0.80 MB · 457× fewer)",
    isCurrent: true,
  },
] as const

export type TechniqueRow = {
  id: string
  title: string
  source: string
  input: string
  beforeLabel: string
  beforeValue: number
  beforeDisplay: string
  afterLabel: string
  afterValue: number
  afterDisplay: string
  speedup: string
  scope: string
}

export const TECHNIQUES: readonly TechniqueRow[] = [
  {
    id: "ast-pools",
    title: "Flat AST pools and compact nodes",
    source: "Real commits #632, #643, #656, #663 (888c13a4~1 → f163ceb4)",
    input: "Parse on large_mixed (1.05 MB); lsp_bench (131 KB): 1.52 → 0.61 ms",
    beforeLabel: "Heap String + Box<Expression> + 744 B Statement",
    beforeValue: 16.07,
    beforeDisplay: "16.07 ms",
    afterLabel: "NamePool + ExprPool + StmtPool + 112 B Statement",
    afterValue: 6.52,
    afterDisplay: "6.52 ms",
    speedup: "2.46×–2.50× parse",
    scope:
      "Cuts total lex + parse by 38–42% and cuts allocations on lsp_bench by 457× (11,877 → 26).",
  },
  {
    id: "token-12b",
    title: "Zero-copy 12-byte Copy Token",
    source: "Single commit fb7bc657 (#639)",
    input: "Lex on large_mixed (1.05 MB); lsp_bench (131 KB): 0.545 → 0.355 ms",
    beforeLabel: "48-byte Token carrying TokenValue",
    beforeValue: 7.65,
    beforeDisplay: "7.65 ms",
    afterLabel: "12-byte Copy {kind, start: u32, end: u32}",
    afterValue: 4.86,
    afterDisplay: "4.86 ms",
    speedup: "1.54×–1.57× lex",
    scope:
      "Cuts total lex + parse by 24.6–28.5% (18.74 → 14.14 ms on 1 MB) in one change.",
  },
  {
    id: "codegen-keyword",
    title: "Build-time codegen keyword match",
    source: "oxabl_codegen → match_keyword",
    input:
      "All 111,200 word tokens in large_mixed (67.7% keywords, 1,001 entries)",
    beforeLabel: "HashMap<String> with to_ascii_lowercase()",
    beforeValue: 4.52,
    beforeDisplay: "4.52 ms",
    afterLabel: "Generated (len, byte[0]) match on stack [u8; 64]",
    afterValue: 1.4,
    afterDisplay: "1.40 ms",
    speedup: "3.23× lookup",
    scope:
      "Saves 42.9% of lex (22.2% of lex + parse) vs HashMap<String>; 2.85× vs HashMap<&str> (3.99 ms); 2.07× vs FxHashMap<&str> (2.90 ms, 12.0% of lex + parse).",
  },
  {
    id: "simd-memchr",
    title: "SIMD memchr trigger-byte scan",
    source: "oxabl_preprocessor/src/scan.rs (#641)",
    input: "Scanning large_mixed (1.05 MB, 6,160 trigger hits)",
    beforeLabel: "Byte-by-byte loop (735 MB/s)",
    beforeValue: 1.427,
    beforeDisplay: "1.43 ms",
    afterLabel: "memchr / memchr2 / memchr3 SIMD (7,972 MB/s)",
    afterValue: 0.1315,
    afterDisplay: "0.13 ms",
    speedup: "10.85× scan",
    scope:
      "Saves 81.1% of preprocess on a no-include file (10.3% of pp + lex + parse on 1 MB; smaller share on include-heavy ERP units where preprocess is 6.6% of front end).",
  },
  {
    id: "folded-name-id",
    title: "Case-folded interned symbol IDs",
    source: "FoldedNameId(u32) + FxHashMap (#649)",
    input:
      "lsp_bench (6,620 identifier ops, 121 spellings: 1 declare + 3 lookups)",
    beforeLabel: "HashMap<String, u32> with lowercase per op",
    beforeValue: 0.72,
    beforeDisplay: "0.720 ms",
    afterLabel: "NameId → FoldedNameId array cache + FxHashMap",
    afterValue: 0.0606,
    afterDisplay: "0.061 ms",
    speedup: "11.88× lookup",
    scope:
      "Saves 75.9% of declare + resolve (0.210 ms total on lsp_bench). Outside lex + parse; large win in semantic, lint and LSP passes.",
  },
] as const

export const CAVEATS = [
  {
    title: "Languages and grammars differ",
    body: "ABL is case-insensitive, accepts minimum-prefix abbreviations across 1,001 keyword spellings (67.7% of words in large_mixed), has space-separated multi-word tokens (NO LOCK, SHARE LOCK), context-sensitive keywords, and a C-like textual preprocessor. JS/TS and Python are case-sensitive with ~40–65 fixed keywords and no preprocessor.",
  },
  {
    title: "Each project uses its own release profile",
    body: "oxc, swc, swc-next and ruff all build with lto = \"fat\" and codegen-units = 1 (mimalloc for oxc/swc, jemalloc for ruff). oxabl builds with Cargo's default release profile (opt-level = 3, no LTO, codegen-units = 16, jemalloc). oxc and swc-next also use lifetime-tied bump arenas, while oxabl keeps owned 'static Vec pools for Salsa queries and background LSP threads (adding ~4–9% drop cost).",
  },
  {
    title: "Parsers do different amounts of work",
    body: "esbuild's js_parser.Parse is a two-pass parser that also binds scopes, folds constants and checks module exports, with Go's GC sharing the single pinned core (GOMAXPROCS=1); cal.com.tsx triggers 1,330 duplicate export errors in esbuild (0.50 MB/s) and is excluded from its range. tree-sitter builds a full concrete syntax tree with a GLR table interpreter designed for incremental editor reparsing.",
  },
  {
    title: "Core-pinning changes the JVM collector",
    body: "Pinning OpenJDK 21 to one core makes availableProcessors() return 1, switching GC from G1GC to SerialGC and forcing JIT compilation onto that core (698.0 s, 637 MB RSS, 49.2× slower than oxabl). Unpinned 1-worker Proparse on the i7-11700 keeps background G1GC and JIT threads (276.5 s, 1,722 MB RSS, 20.7× slower). Both machines run G1GC and parallel JIT at 16 threads.",
  },
  {
    title: "VM scheduling noise and synthetic inputs",
    body: "The 24-core Xeon Platinum 8462Y+ is a shared KVM VM; single-core multi-second wall times varied 10–25% between back-to-back runs from host turbo scaling and scheduling. The ABL workspace is synthetic, generated by oxabl's gen-workspace --preset erp from a fixed seed, so every number is reproducible without private code. OpenEdge itself is never timed or counted.",
  },
  {
    title: "Where 100× does and does not apply",
    body: "Batch parsing against Proparse is 21×–78× faster and uses 14×–45× less memory, not 100×. Multiples above 100× appear in interactive editor completion latency (775×–1,670× faster than Riverside) and in oxabl's own allocation count after pooling (457× fewer allocations per file).",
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
      ["CPU", "11th Gen Intel Core i7-11700, 8 cores / 16 threads"],
      ["Memory & OS", "32 GiB RAM, Linux 7.2"],
      [
        "Toolchain",
        "oxabl 10.0.1 (VS Code extension 0.17.1, commit 34f5685), rustc 1.100.0",
      ],
      [
        "Comparison",
        "Riverside OpenEdge ABL 1.38.1 (language server 1.28.1, Proparse 3.11.1, Adoptium Java 21.0.13)",
      ],
      ["Compiler", "OpenEdge 12.8.9 (8 workers; OpenEdge itself never timed)"],
      [
        "Measures",
        "LSP latency & RSS, build CPU & RSS, unpinned 1 & 16-thread parse",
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
        "CPU",
        "Intel Xeon Platinum 8462Y+ KVM VM, 24 cores (1 thread/core), 96 MiB L2, 16 MiB L3",
      ],
      ["Memory & OS", "62 GiB RAM, Linux 7.2.15"],
      ["Toolchains", "rustc 1.100.0, OpenJDK 21.0.13.1, Go 1.27.4, GCC 16.2.1"],
      [
        "ABL build",
        "oxabl commit f163ceb4 (default release, no LTO, tikv-jemallocator 0.7.0)",
      ],
      [
        "Parsers",
        "Proparse 3.11.1, swc-next 0.10.1, oxc 0.162.0, ruff 0.17.7, swc 48.1.1, esbuild v0.28.2, tree-sitter 0.27.2",
      ],
      [
        "Measures",
        "Core-pinned MB/s per core, 1 & 16-thread ERP parse, git-history & isolated techniques",
      ],
    ] as const,
  },
] as const
