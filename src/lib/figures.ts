// Benchmark figures that appear in more than one place on the home page. The
// speed block's bars and the masthead's readout read them from here, so the
// two can never disagree. Every figure comes from the run that the speed
// block's footer names.
export const LINT_FILE = {
  lines: "3,385",
  display: "3.1 ms",
  value: 3.1,
  bench: "check/file",
}

export const LINT_WORKSPACE = {
  files: "10,386",
  lines: "4.07 million",
  threads: 16,
  display: "6.2 s",
  value: 6.2,
  bench: "scripts/bench/cli.sh check-ws",
}
