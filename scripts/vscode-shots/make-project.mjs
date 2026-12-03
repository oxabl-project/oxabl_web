// node scripts/vscode-shots/make-project.mjs <dir>
// Writes the sample project of the /vscode/ screenshots into <dir>: the
// playground's Sports2000 programs, the classes and the program in project/,
// the schema, and the files that load a database from it (db/).
import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"

const dir = process.argv[2]
if (!dir) {
  console.error("usage: make-project.mjs <dir>")
  process.exit(2)
}
const root = join(import.meta.dirname, "..", "..")
const playground = join(root, "src", "data", "playground")

mkdirSync(join(dir, "schema"), { recursive: true })
mkdirSync(join(dir, ".vscode"), { recursive: true })
for (const sub of ["src", "inc"]) {
  mkdirSync(join(dir, sub), { recursive: true })
  for (const file of readdirSync(join(playground, sub))) {
    cpSync(join(playground, sub, file), join(dir, sub, file))
  }
}
cpSync(join(import.meta.dirname, "project"), dir, { recursive: true })

// The UPDATE INDEX and UPDATE TABLE blocks at the end of sp2k.df set a buffer
// pool and encryption, which an empty database cannot take. The database is
// loaded without them, so the schema of the project leaves them out too.
const df = readFileSync(join(playground, "sp2k.df"), "utf8").replace(
  /UPDATE (INDEX|TABLE) "[^"]+"( OF "[^"]+")?\n( {2}[^\n]*\n)+\n/g,
  ""
)
writeFileSync(join(dir, "schema", "sports2000.df"), df)

// The load file: no storage areas (an empty database has one), and no
// trailing blank in the one datetime-tz format, which the loader refuses.
const load = df
  .split("\n")
  .filter((line) => !/^\s*AREA /.test(line))
  .join("\n")
  .replace('HH:MM:SS.SSS+HH:MM "', 'HH:MM:SS.SSS+HH:MM"')
writeFileSync(join(dir, "db", "load.df"), load)
writeFileSync(join(dir, "db", "load.p"), 'RUN prodict/load_df.p ("load.df").\n')
writeFileSync(
  join(dir, ".vscode", "settings.json"),
  '{\n  "editor.formatOnSave": true\n}\n'
)
writeFileSync(join(dir, ".gitignore"), ".oxabl/\ndb/\n")
console.log(`wrote the sample project to ${dir}`)
