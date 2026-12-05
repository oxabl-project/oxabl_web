// Benchmark figures that appear in more than one place on the home page. The
// speed block's bars and the masthead's readout read them from here, so the
// two can never disagree. Every figure comes from the run that the speed
// block's footer names.
export const LINT_FILE = {
  lines: "3,385",
  display: "2.9 ms",
  value: 2.9,
  bench: "check/file",
}

export const LINT_WORKSPACE = {
  files: "10,386",
  lines: "4.07 million",
  threads: 16,
  display: "5.1 s",
  value: 5.1,
  bench: "scripts/bench/cli.sh check-ws",
}
