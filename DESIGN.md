# oxabl.org — design laws

This document is the authority for the visual identity of oxabl.org. It exists because the previous version of this site drifted into framework defaults — shadcn tokens untouched, rounded cards, soft shadows, a single hue tinting every neutral, seven identical sections — and read as generated rather than authored. The cause was the absence of written rules, not a lack of effort.

Read this before changing anything visual. If a change conflicts with a law below, the law wins, or the law gets amended here first. Do not resolve a conflict silently in a component.

## Who the site is for

**Primary: the working ABL/OpenEdge developer.** Likely on Windows, in an editor from another decade, has never had a formatter or a linter that understood their code. The job of the page is _"this exists, it works on your code, here's how to run it in sixty seconds."_ The emotion is relief.

**Secondary: the Rust/tooling audience.** They will never write ABL. They are here to admire an engineering artifact, and they are the ones who share the link. The middle of the page is theirs.

**Incidental: adopters and contributors.** One CI snippet and one footer line respectively. Neither gets a section, and neither shapes the design.

No block on the site tries to serve two audiences at once.

## The laws

1. **One grid law.** The 24px vertical baseline governs vertical spacing and layout. The five named type roles retain their specified line-heights as deliberate exceptions. Rules are 1px at full opacity. Corners are square everywhere. Boxes are made of lines meeting at true corners — never a fill, never a shadow, never a radius.
2. **The chrome is colorless. All color is real output.** Structure is ink on paper. Every colored pixel on the site comes from something oxabl actually emits: syntax highlighting, or diagnostic severity. No accent-colored buttons, no colored eyebrow labels, no colour-gradient washes, no decorative charts. An alpha mask that fades overflowing content, such as the keyword field, is permitted: it controls content visibility and is not a decorative colour gradient. Named exception: **the engine hero** (see _The engine hero_), whose core and its light are the icon's green.
3. **Dark means interactive.** Dark panels are _screens_ — you touch them. Light areas are _printed_ — you read them. This is functional, not aesthetic: it teaches the reader where to put their hands without a single "try it!" label. Static copyable snippets are printed, not dark terminals, because darkness has to keep meaning something. Named exception: **the social card's mark plate** (see _The icon_), a dark ground in a static image that claims no interactivity.
4. **Nothing moves on its own. Everything moves when you touch it.** No entrance animations, no scroll-triggered reveals, no autoplay, no carousels, no counters ticking up. The playground parses when you type. Honor `prefers-reduced-motion` by removing the transition entirely, not by shortening it. Named exceptions: **the engine hero**, which turns slowly by itself, and **the build bar**, which fills as the reader scrolls (see _The engine hero_ and _The build bar_). Under `prefers-reduced-motion` the hero stands still and turns only when dragged.
5. **Only real output. No gimmicks, no stunts.** Every number, transcript, token stream, diagnostic and benchmark figure on the page was produced by oxabl. If it is illustrated, it is real. Nothing is mocked up, and nothing is a fabricated diagram of a thing that doesn't run. Named exception: **the engine hero** is a stylised picture, not output. Its data is real (every crate name, description and line count is generated from the oxabl workspace), but its shape is not how the code runs.
6. **The era flavor lives in the small type.** The '80s machine-panel reference (Michroma, Martian Mono) belongs in chrome: labels, part numbers, captions, readouts. Never in prose, never in code, never as a giant display headline. There is one named exception: **the single numeral** — one large numeric readout per page may be set in Martian Mono at display size, because it is the instrument-panel readout idiom rather than a sci-fi display headline. The keyword count in the vocabulary block is that exception. Eurostile and OCR are one step from sci-fi cosplay, and scale is what separates the two.
7. **Green means clean.** Green is not a brand wash — it is the linter's pass state, and it appears only where code passes: the playground gutter, the check summary, the CI tab. The green phosphor heritage of the OpenEdge world is carried instead as _material_, in the faint hue cast of the screen grounds. Ambient green tints nothing. Named exceptions: the icon's own green, in the favicon and the social card (see _The icon_), in oxabl's bars in the speed block (see _The speed block_), and in the core and light of the engine hero (see _The engine hero_). The build bar's green at 100% is the pass state and follows the law.

## Typography

Four faces, each with one job. Geist and JetBrains Mono are removed.

| Role              | Face                   | Usage                                                                                                                                                                                                                                                                                                                             |
| ----------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wordmark          | **Michroma** (OFL)     | The single word `oxabl`, lowercase. A loaded webfont is acceptable for this version; optically corrected SVG outlines are a deferred refinement. One named exception: the **"what is oxabl"** heading, set lowercase at `heading` size — never larger — because that block's job is to name the thing, so the name sets the line. |
| Structural chrome | **Martian Mono** (OFL) | Section labels, crate names, table headers, figure captions, numeric readouts. Small, uppercase, tracked. Subset to uppercase + digits + punctuation.                                                                                                                                                                             |
| Display and prose | **IBM Plex Sans**      | Headlines and body text. Quiet and confident.                                                                                                                                                                                                                                                                                     |
| Real oxabl output | **IBM Plex Mono**      | Code, token streams, diagnostics, AST, shell transcripts.                                                                                                                                                                                                                                                                         |

**Hard rule: Martian Mono never appears in prose or in code.** It is chrome only. The moment it lands in a paragraph or a code block, the whole thing tips into costume.

Five sizes, and only five. The old site set every heading at `text-3xl sm:text-4xl`, which is why it read flat — seven sections all shouting at the same volume.

| Token     | Size / line-height           | Face         | Notes                               |
| --------- | ---------------------------- | ------------ | ----------------------------------- |
| `display` | 72 / 72, `-0.03em`           | Plex Sans    | 40 / 48 below `md`. One per page.   |
| `heading` | 24 / 32                      | Plex Sans    | Block headings.                     |
| `body`    | 17 / 28                      | Plex Sans    | Prose. Generous measure, ~68ch max. |
| `chrome`  | 12 / 16, `0.14em`, uppercase | Martian Mono | Labels and readouts.                |
| `code`    | 14 / 24                      | Plex Mono    | All emitted output.                 |

Nothing in between. If a size feels needed, the hierarchy is wrong. There are two narrow named exceptions: the social card sets its thesis at `64 / 72` (see _The icon_), and Monaco's inline inlay hints in the playground may render at `12 / 16` in `IBM Plex Mono` (`400`) inside `14 / 24` code lines so inline compiler annotations stay visually subordinate to the source code without breaking line height.

The 24px baseline applies to vertical spacing and layout, not the internal metrics of type. The named role line-heights—72px, 32px, 28px, 16px, and 24px—are deliberate exceptions and must remain as specified.

**Amended: `display` is 72 / 72, set tight.** At 56 / 60 the thesis was smaller than the headline of nearly every developer-tool page a reader compares oxabl with, and it read as unsure of itself. The new size is three baseline units, with `-0.03em` tracking because Plex Sans opens up at this size. It is still one line of Plex Sans 500 per page, so law 6 is untouched.

Only two weights are permitted: 400 and 500. Wordmark, structural chrome, body, and code use 400. Display and heading roles use 500. Weight does not create additional roles or sizes.

The Michroma webfont is an accepted delivery choice for this version. Replacing the wordmark with optically corrected SVG outlines remains a deferred payload and optical-refinement task, not a current specification violation.

### Fonts

**Nothing on the page moves after it first paints.** The four faces load through Astro's font API (`fonts` in `astro.config.mjs`) from the installed `@fontsource` packages, latin subset only. Each face is preloaded, and Astro adds a fallback face with matched metrics. Each face is `font-display: optional`: a face that is not there for the first paint is not swapped in later, so the reader keeps the matched fallback for that page view, and the next page has the face from cache. `swap` was measured and rejected: a matched fallback has the same average width, not the same line breaks, so a late swap rewrapped the masthead and moved the figure under it.

The same law covers scripts. An element that a script shows reserves its space before the script runs (`invisible`, not `hidden`, for the copy button), and an island renders the same markup on the server as after hydration. `pnpm layout:check` fails on any shift: it loads each page with the fonts held back and lays it out with and without JavaScript.

Astro gives each face a generated family name. Code that names a face reads it from its CSS variable (`--font-plex-mono` in `monacoAbl.ts`), never from a string.

## Color

Two materials: **paper** and **screen**. Paper is warm-neutral with near-zero chroma. Screen is near-black with a whisper of hue 150 — a green-phosphor cast that is unmistakable when you look at it and invisible as "a green website."

Screens stay dark in both themes. A screen is a screen; it does not recolor when the page theme changes. In dark mode the screen ground goes _below_ the page ground so it still reads as a distinct object.

### Paper (light theme)

```
--paper            oklch(0.985 0.002 80)
--paper-sunk       oklch(0.965 0.003 80)
--ink              oklch(0.20  0.006 80)
--ink-muted        oklch(0.48  0.006 80)
--rule             oklch(0.86  0.004 80)
--rule-strong      oklch(0.72  0.005 80)
```

### Paper (dark theme)

```
--paper            oklch(0.17  0.004 80)
--paper-sunk       oklch(0.14  0.004 80)
--ink              oklch(0.94  0.004 80)
--ink-muted        oklch(0.66  0.005 80)
--rule             oklch(0.30  0.005 80)
--rule-strong      oklch(0.42  0.006 80)
```

### Screen (both themes; darker variant under dark)

```
--screen           oklch(0.16  0.010 150)   /* dark theme: 0.13 */
--screen-raised    oklch(0.21  0.012 150)
--screen-rule      oklch(0.32  0.014 150)
--screen-ink       oklch(0.93  0.006 150)
--screen-ink-muted oklch(0.66  0.008 150)
```

### Syntax theme

Four roles, one spot hue. Indigo carries structure; identifiers are plain ink. Red is not used for syntax, because red has to mean broken.

```
/* on screen */
--syn-keyword      oklch(0.72 0.10  265)
--syn-literal      oklch(0.80 0.055 265)
--syn-comment      oklch(0.61 0.008 150)
--syn-ident        var(--screen-ink)

/* printed on light paper */
--syn-keyword-print oklch(0.42 0.11  265)
--syn-literal-print oklch(0.52 0.07  265)
--syn-comment-print oklch(0.58 0.005  80)
--syn-ident-print   var(--ink)

/* printed on dark paper */
--syn-keyword-print oklch(0.74 0.10  265)
--syn-literal-print oklch(0.82 0.055 265)
--syn-comment-print oklch(0.62 0.005  80)
--syn-ident-print   var(--ink)
```

The paper syntax palette needs its own dark values because it is printed on paper, and paper is the material that moves between themes. The light-paper indigo sits at L 0.42, which measures 2.2:1 against dark paper — it does not survive the theme change, it disappears into it. `--syn-ident-print` needs no dark value: it is declared as `var(--ink)` and follows ink for free.

### Signal — severity only

These appear in diagnostics and check summaries. Never in chrome, never as a button, never as a label.

```
                paper (light)            paper (dark)             screen
--ok            oklch(0.62 0.14 150)     oklch(0.76 0.14 150)     oklch(0.78 0.15 150)
--error         oklch(0.55 0.20  25)     oklch(0.70 0.18  25)     oklch(0.70 0.18  25)
--warn          oklch(0.62 0.13  75)     oklch(0.80 0.12  75)     oklch(0.80 0.12  75)
```

`--ok` is the payoff of the entire site. It is the only green, and it fires when the reader's code passes.

On a `screen` surface, lower-severity diagnostics (`info` and `hint`) reuse existing screen tokens rather than introducing new accent colours: `info` uses `--syn-keyword` (the existing screen indigo) and `hint` uses `--screen-ink-muted`. `--ok`, `--error`, and `--warn` remain untouched.

On dark paper the signal colours converge with their screen counterparts, and `--error` and `--warn` land on exactly the same values. That is a consequence of the definition rather than a shortcut: these values are chosen to sit legibly on a dark ground, and under the dark theme both grounds are dark. The tokens stay separate because the _reason_ to use one or the other is the material, not the colour, and paper will move again if the palette is ever retuned.

**Known gap, light theme.** `--ok` measures 3.28:1 and `--warn` 3.57:1 against light paper — both clear AA for large text but not for body-sized text. Every other paper token clears AA in both themes. This predates the dark palette work and is recorded here rather than quietly fixed, because moving `--ok` is a change to the payoff colour of the site and deserves its own decision.

### Deleted

`--radius`, `--card-shadow`, `--chart-1` through `--chart-5`, `--oxabl-green`, `--oxabl-green-soft`, and every hue-150-tinted neutral. Nothing on the site has a border radius or a shadow.

## Theme default

**The default follows the reader's system preference.** This section used to read _"light is the default … if both end up equally strong, switch the default to follow the user's system preference"_ — and that condition is now met. Every paper-side token has a dark value, and on dark paper all of them clear AA.

Light is still the identity: it is where the ink-on-paper language comes from, it is what the screenshots show, and it is what a reader whose system expresses no preference receives. Following the system is a courtesy to the reader's own configuration, not a claim that the site is dark-first.

### The theme control

Three states, not two: **Auto · Light · Dark**. A two-state switch cannot express "follow the system", so the first touch would permanently strand the reader on an explicit choice and make the default unreachable. Auto is therefore stored as the _absence_ of a preference rather than as a third value, which is what lets a reader on Auto keep following their system — including when it changes mid-visit, which the control listens for.

It is one bordered three-cell control, built from the same parts as everything else on the site: 1px rules, square corners, chrome type, `ink-muted` for the inactive cells, `ink` on `paper-sunk` for the active one. From 640px up it sits at the right end of the bar, where it has always sat. Below 640px it sits inside the menu panel instead — it is the widest object on the bar and the reason the wordmark and the links no longer fit beside it, so leaving it there would not have fixed anything. The component is the same one in both places; what changes inside the panel is the size of its cells. On the bar they are sized for a cursor, which is a smaller target than a thumb can reliably hit, so in the panel each cell takes a 44px minimum. The type, the rules, the colours and the three-state behaviour are untouched — only the hit area grows, and it grows from outside the component so the bar's own instance keeps its metrics exactly.

It carries **no icon**, and that does not change. A sun-and-moon pair is the single most framework-default set of glyphs available — the exact look this document exists to prevent.

**Amended: the surface icons in block 4 are no longer the only pictograms.** The menu control below 640px is a second one — three 1px bars. The objection recorded above is semantic rather than technical: the sun and moon are refused for being the default glyph set, and the hamburger is open to precisely the same charge. Pretending otherwise would be the dishonest version of this amendment. It is admitted anyway, for a reason the sun and moon cannot claim: it is the one affordance a phone reader recognises without a label, where a chrome-type `menu` word would be a novel control every reader has to stop and read. It is drawn from the site's own 1px rules at the site's own scale rather than lifted from an icon set, and it exists only below 640px. It is an exception and it is the last one — a third pictogram needs its own amendment here first.

The theme is resolved by a small inline script in the head, before first paint, because a flash of the wrong material costs the reader more than the script weighs. Nothing about the change is animated: a whole-page colour crossfade is the page moving on its own, which law 4 forbids.

### Where dark mode is weakest

Under the dark theme, page ground (L 0.17) and screen ground (L 0.13) sit 1.05:1 apart. Law 3 asks darkness to mean _interactive_, and when the whole page is dark that signal is carried almost entirely by the 1px `--screen-rule` frame rather than by the ground beneath it. This is inherent to putting a dark theme on a paper-and-screen metaphor, and it is the honest cost of shipping one. If it proves too subtle in use, the lever is to take the dark-theme screen further down — not to lighten the page, which would break the light theme's identity.

## Page structure

Twelve blocks. No two share a shape — that is what gives the page rhythm under a single grid law. Density varies per block: uniform `py-24` is what made the old page read as one long section.

| #   | Block             | Shape                                                                                                                              | Material |
| --- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------- |
| —   | **Announcement**  | One line above the bar, only while there is news; see **The announcement**                                                         | paper    |
| 1   | **Engine hero**   | The thesis, two actions and the speed readout over a full-window drawing of the oxabl crates; see **The engine hero**              | paper    |
| 1a  | **Get started**   | One bordered panel: the VS Code cell and the install cell side by side from `lg` up, the full-width completion figure beneath them | paper    |
| 1b  | **What it is**    | Centered wordmark-face heading, a full-width lead line, one ruled band of three icons                                              | paper    |
| 1c  | **Proparse**      | The Proparse comparison chart of the speed block, alone, with a link down to every benchmark                                       | paper    |
| 1d  | **Replaces**      | A ruled table: the job, the tool an ABL shop uses for it today, and what in oxabl does it; see **The replaces block**              | paper    |
| 2   | **Built for ABL** | Three VS Code figures of what oxabl knows about the database, and a link to the VS Code page                                       | paper    |
| 3   | **Playground**    | Interactive project workbench on a `screen` band that runs the full width of the window; see **The playground**                    | screen   |
| 3a  | **Lint rules**    | Eight rules in a ruled two-column grid, with a link to every rule; see **The lint block**                                          | paper    |
| 4   | **Vocabulary**    | One enormous keyword count, beneath it the real keyword list as a dense monospace field                                            | paper    |
| 6   | **Pipeline**      | Five boxed stages in order (read, preprocess, parse, analyze, answer); see **The pipeline block**                                  | paper    |
| 7   | **Speed**         | Ruled bar charts, one per thing a developer measures, each bar a measured figure; see **The speed block**                          | paper    |
| 8   | **Run it**        | Install (VS Code first, then the CLI for Linux and Windows, then from source), CLI invocations, an `oxabl.toml`, and a CI snippet  | paper    |
| —   | **Build bar**     | Fixed to the foot of the window: fills as the reader scrolls; see **The build bar**                                                | paper    |
| —   | **Footer**        | Contribute line, license, crates links, the no-affiliation disclaimer                                                              | paper    |

Block 7 needs no second rendering below `md`: a bar chart reflows by itself, and each label moves above its bar. Block 6's stages stack in one column.

**Amended: the pipeline comes before the speed block.** The hero already gives the speed claim two numbers and the Proparse chart backs it under the hero, so by the lint rules the reader has the speed answer. The pipeline then says how oxabl reads their code, and the full benchmarks close the case before the install block.

**Long blocks start closed below `md`.** A block that would run several phone screens — the secondary cells of the install block (VS Code, from source, CLI, `oxabl.toml`, CI) — is a native `<details>` (`MobileCollapse.astro`). Closed, it shows its chrome label, a `Show`/`Hide` state word in chrome on the same row, and one `body` sentence saying what is inside, so the closed page still reads as a summary of everything on it. The state word is a word, not a chevron: the pictogram list stays closed. The install command itself never collapses — it is the primary audience's job. From `md` up every such block is always open and its summary is not rendered (`::details-content`); a browser without that pseudo-element keeps the summary as a working toggle at every width rather than hiding content it could not open. Opening and closing is instant, with no height animation.

The thesis sentence is **"Cutting-edge, fast ABL tooling."** It leads the engine hero, and the social card repeats it. Under it, one sentence says what oxabl does, and the supported OpenEdge version stands alone in `chrome` (`OpenEdge 12.8+`), so a reader can rule oxabl in or out before reading on.

Under those, a ruled two-cell readout gives the claim in the thesis a number at once: lint of one program (milliseconds) and of a whole 4-million-line workspace (seconds). Each cell is a figure in `heading` over a `chrome` label. The figures come from `src/lib/figures.ts`, which the speed block reads too, so the two can never disagree. The small figure is first, because a developer judges speed by the file in front of them; the large one shows it holds at the size of their codebase.

**The install commands for the reader's system come first.** The theme script in the layout sets `data-os="windows"` on the root before the first paint when the browser reports Windows, and CSS moves the Windows command above the Linux one. Nothing moves after paint, and without JavaScript the order is Linux, Windows. The commands fetch `oxabl.org/install` and `oxabl.org/install.ps1`, which `public/_redirects` sends to the scripts in the oxabl repository, so the scripts have one copy.

**The Proparse chart sits under the get-started panel.** It is the one comparison an ABL developer already has a reference for, so it is the first evidence after the thesis. It is the speed block's chart, rendered alone (`SpeedCharts only`), and the speed block skips it, so it appears once.

**The reader is an ABL developer, so the page leads with the editor.** The hero's first action and the get-started panel's first cell are the VS Code extension, and the CLI comes second, because most ABL developers meet oxabl in their editor. Block 2 shows, in real screenshots, what no other ABL tool shows: the index a search uses, the lock a read takes, the tables a routine touches. Rust internals belong in the repository and the docs, not on this page. The one exception is the engine hero, which shows the crates as a picture for the secondary audience; nothing on the page asks the ABL reader to know them.

### The playground

Block 3 is a `screen`-material project workbench running `oxabl_wasm` inside a dedicated Web Worker over a multi-file virtual Sports2000 project.

**Amended: the band is full width.** The section itself is `screen` material from one edge of the window to the other, and the workbench sits inside it on the page grid. Every other block is paper inside the grid, so a long page of ruled paper boxes had no change of material until the footer. The band gives it one, at the one place the reader can touch, which is what law 3 says dark means.

**It loads on a click, never by itself.** The editor and the engine are about 1.7 MB, so the page never downloads them on load, on scroll into view, or by prefetch. Until the click, block 2 is a static `screen` panel with the same chrome bar, one button, `Load demo playground`, and one `code` line that says what the click loads and how much. A visitor who never clicks pays nothing for the playground. `pnpm playground:check` fails if any of these files is requested before the click.

- **Chrome bar:** top bar in `chrome` type (`Playground / sports2000 project`, `WebAssembly, web worker`), followed by an action/status bar carrying the live severity dot, summary readout, and square-bordered chrome controls: `Format`, `Hints` (`On`/`Off`), and `Reset`.
- **Three-pane desktop layout:** divided by 1px `--screen-rule` lines, with no shadows and no border radius — including CSS overrides that strip `border-radius` and `box-shadow` from Monaco's `.monaco-hover` and `.suggest-widget` overlays.
  - **Left rail (`~200px`):** plain-text virtual file list (`oxabl.toml`, `src/order-fulfillment.p`, `src/credit-check.p`, `inc/order-totals.i`, `schema/sp2k.df`) with diagnostic counts per file and **no file icons**, honoring the closed pictogram list.
  - **Center:** Monaco editor (`min-h-[528px]`, 22 × 24px grid units), loaded by the button and mounted at once, with no entrance animation (law 4). Minimap is always off.
  - **Right/bottom pane:** live Problems list (clickable rows jumping to `file:line:col`) and the crash/timeout recovery panel when the worker fails.
- **Below `md`:** the left rail collapses to a horizontal wrapped file-tab strip above the editor, and the Problems list stacks below the editor.
- **Named pictogram exception:** Monaco's built-in completion suggest-widget kind icons (rendered monochrome in `--screen-ink-muted`) are accepted as internal editor UI rather than site chrome. The site's own file tree and toolbar carry zero pictograms.

### The what-it-is block

It sits between the vocabulary and pipeline blocks and answers the plainest question on the page. Only the heading is centered — it is the one place where the page states its reason rather than demonstrating it — and it is set in Michroma at `heading` size. The line below it is left-aligned; centered prose is never correct on this site.

That line is a **lead**, not prose, and it is the one named exception to the ~68ch measure: one or two short sentences set at `heading` size in weight 400, spanning the full grid width so the line runs left-to-right across the block. It is sized to be read at a glance and measured to the box beneath it, so it reads as that box's caption rather than as a column of text someone has to settle into. The exception is narrow on purpose — it holds for the sentences that state what oxabl is, and it must land in two lines; a third line means the copy is too long, not that the measure should grow. Any paragraph the reader is expected to actually read stays at `body` and ~68ch.

Beneath it, one bordered box split into three cells by 1px rules, built to the same shape as the install block: CLI, LSP, CI. It is a single short horizontal band — three equal cells at every width, never stacking. Each cell holds a centered line-drawn icon and one `chrome` caption beneath it naming where that surface runs: _for your terminal_, _for your editor_, _for your CI_. Nothing else — no command, no prose. The install block already prints the commands, and repeating them here would make the two boxes the same object twice. The caption says where it runs and the icon says what it is, so the surface acronym itself is needed only as the icon's accessible name.

These icons, and the menu control that appears below 640px, are the only pictograms on the site, and both follow law 2 without exception: 1px strokes in `--ink-muted`, no fill, no radius, no colour, drawn on the same grid as everything else. A filled or coloured icon set would reintroduce exactly the framework-default look this document exists to prevent. This block once claimed the icons were the only pictograms full stop; the menu control's exception is argued in full under **The theme control**, admitted on the same terms it was once refused, and it buys nothing here — an icon set in this band is still refused.

### Removed: the consumer block

The install block used to end with one `oxabl check --json` payload beside tabs of what read it (`jq`, `grep`, a CI gate, an agent). It argued a point the reader had not raised and took a screen to do it, so it is removed with its component, its vendored output and its fixture. The home page now has no AI or agent mention; the VS Code page keeps its agents block.

### The speed block

**Amended: the speed block is bar charts, not a table.** It used to be one table of fixtures, bytes and milliseconds. That answered a question nobody asks. A reader wants to know whether the editor lags, how long autocomplete takes, how much memory it uses and how oxabl compares with the parser they already have. Each chart answers one of those questions. Its title is a plain name for what it measures (_In-editor performance_, _Find references_, _Memory_), not a question: the page states facts. Its caption is one short sentence that fits on one line at desktop width, so it is a caption and not prose, and the ~68ch measure does not apply.

Law 2 forbids _decorative_ charts, and these are not decorative: every bar is a measured figure, printed beside the bar, so the chart is real output under law 5. The bars obey law 1. A bar is a box of 1px `--rule-strong` lines with no fill, its length the figure on a linear scale that starts at zero. Lower is better, and the chart says so. A reference line, where a chart has one, is a 2px vertical rule in `--ink` that runs unbroken from the top of the chart to its last row. Its `chrome` label sits at the top of the chart beside the line, on the side with room, and names the value and what it marks (_16.7 ms · one frame at 60 Hz_, _100 ms · a response stops feeling instant_), so the reader sees what the bars are measured against before reading a bar. It is the one heavier line in the block, because it is the comparison. **Amended: oxabl's bars are filled with the icon's green** (`--mark`, the green of `public/favicon.svg`), and another tool's bar stays a 1px `--rule-strong` outline. In a comparison the reader must find oxabl's bar first, and a label alone did not do that: the winning bar was a one-pixel sliver among outlines. `--mark` is not `--ok`: it marks whose figure a bar is, never that code passed, so law 7 keeps its meaning.

Each bar names the benchmark that produced it in `code` type beneath its label, so every figure can be traced to a bench in the oxabl repository. A bar whose run used a set number of threads carries a tag beside its label, a 1px `--ink` box with the count in `chrome` (_1 thread_, _16 threads_): a one-thread and a sixteen-thread run share one chart and must never be read as the same kind of run.

One chart can hold several groups, each under a `chrome` heading row with its own unit and its own scale, when one scale would hide the smaller figures (one file in milliseconds beside a whole codebase in seconds). Bars that are compared with each other always share a group and a scale. A comparison with another tool shows that tool's version, and the number of files each tool failed to parse, because a parser that gives up early reads as fast. Comparisons run only through the public harness in the oxabl repository (`scripts/bench/compare/`), on code that can be published.

### Removed: the hex shader

The masthead used to give most of its width to a WebGL hex shader. On a machine without a GPU, which includes many locked-down and remote desktops in ABL shops, it drew an empty dark panel, and it showed the reader nothing about ABL. It is removed with its component and its CSS. The masthead then used the shape of the VS Code page's masthead, and its figure was a real screenshot of the editor, which law 5 prefers to any illustration. That panel is now the get-started block under the engine hero.

**Amended: the engine hero is not the hex shader again.** It uses zero-dependency WebGL2 when hardware-accelerated (`failIfMajorPerformanceCaveat: true`) and lazily falls back to Canvas 2D on machines without a GPU; it shows the reader something real (the crates, their descriptions, their proportional sizes and their workspace dependency links); and on a machine that cannot keep up it lowers its resolution and then stands still instead of drawing an empty panel. The two reasons the shader was removed are the two rules it must keep.

### The engine hero

`src/components/EngineSphere.astro`. The first screen is one full-window canvas: the published crates of the oxabl workspace as proportional architectural modules along seven nested bands (inner containment trusses, middle solar collector arrays, outer telemetry rings) around a boiling phosphor star carrying the icon's `o`, over a field of stars. The crate data and dependency graph are vendored in `src/data/crates.json` (see `CLAUDE.md`). It exists for the secondary audience — the one that shares the link — and it is the one place on the site that is allowed to show off. Everything the primary reader needs is laid over it as printed text.

- **Over it:** the thesis, its sentence, `OpenEdge 12.8+`, two actions — _Get the VS Code extension_ (`ink` fill) then _Install the CLI_ (ruled, links to the get-started block) — and the two-cell speed readout. The two actions sit on the readout's two columns. From `lg` up they lie over the left side and the sphere's centre moves to 64% of the width; below `lg` they sit above the canvas, which is 60% of the screen high, so both actions are in the first screen of a phone.
- **Colour:** ink, paper and rules for the megastructure and the lettering; the icon's green (`--mark`) only for the boiling star, its organic corona, the light it casts on the inner faces and the dependency conduits. No other hue.
- **Motion:** the shells turn slowly, by themselves, from the first input or 4 s after load. Dragging turns the whole sphere with momentum. Pointing at a crate eases the turn to rest, illuminates its real workspace dependencies with phosphor conduit arcs, and prints `crate: description / N lines` under the sphere, wrapped to two lines (three on a phone), never cut off mid-line by the box. `prefers-reduced-motion` stops the turn, the breathing and the twinkle; dragging still works.
- **Cost:** it must not cost the page its Lighthouse scores (99 or more in every category, mobile and desktop) or move anything after the first paint. No frame runs before the turn starts, setup runs in tasks under 50 ms, the Canvas 2D fallback loads lazily only when hardware WebGL2 is unavailable, the loop stops off screen and in a hidden tab, and a governor lowers the canvas ratio from 2 to 1.5 to 1 and then shows a still frame when frames keep running long. `scripts/bench-engine-sphere.mjs` measures it.

### The build bar

`src/components/BuildProgress.astro`. A 48px strip fixed to the foot of the window, ruled above, paper ground: `oxabl build` in `chrome`, a bar of 24 ruled cells that fill in `ink` as the reader scrolls, and the percentage. At the end of the page the cells and the readout turn green and read `Build 100% complete`: the pass state, which law 7 allows. It shows no error or warning count, because it measures nothing. A spacer of the same height at the end of the page keeps the footer clear of it.

### The pipeline block

One ruled box with five cells, one for each stage of what oxabl does to a program: read, preprocess, parse, analyze, answer. Each cell has a `chrome` sequence number, the stage name and a short bulleted list. The cells sit in a row from `lg` up and stack below it. It replaces a 27-crate diagram that took several screens and that ABL developers had no use for. The stage order is the order the code runs in; the crates that do each stage are listed in the oxabl README.

### The supply-chain cell

The install block ends its left column with a `Supply chain and tests` cell: the licence, where the release binaries are built, the SHA-256 checksum the install script checks, no telemetry, and the number of tests and nightly fuzz targets. The test count is vendored in `src/data/test-counts.json` by `pnpm tests:generate -- <oxabl checkout>` and shown rounded down to the hundred, because it counts `#[test]` functions and misses generated cases, so it is a lower bound. A developer in an ABL shop has to clear a new tool with IT, and these are the first questions IT asks. Every item must be true of the current release; a fact that stops being true leaves the list in the same change.

### The replaces block (where oxabl fits)

An ABL developer understands a new tool fastest by the tools it replaces. Under the Proparse chart, one ruled table names the job, the tool an ABL shop may use for it today (_If you use today_) and what to try in oxabl (_Try_). The wording is gentle on purpose: it says where oxabl fits, not that the other tool is wrong: Riverside's VS Code extension, SonarQube, Proparse and PCT. Name only tools oxabl really replaces for that job. Progress Developer Studio is not on the list: VS Code replaces it, and it has features oxabl does not. Below `md` each row stacks as job, old tool, oxabl.

### The lint block

Above the pipeline block, eight lint rules that an ABL developer recognises at once (locks, transactions, `NO-UNDO`, N+1 finds), each as its code, its name in `code` and one sentence on what it reports, with a link to every rule. The codes and names must match the rule list in the oxabl repository. The link goes to that list until the docs have a rules page.

### Speed readouts

A chart that compares oxabl with another tool carries a `chrome` readout beside its title: the ratio of the two figures for each thread count, computed from the bars (_19× faster on 1 thread, 39× on 16 threads_). A group's unit is spelled out in its heading row (_Seconds_, not _s_).

### The masthead mark and the 404 message

Two quiet nods to the reader's language, both in the type the place already uses. Where the get-started panel's vertical rule meets the rule above the figure, the word `NO-UNDO` sits on the line in `chrome`, `ink-muted`, from `lg` up: the phrase every ABL developer has typed most. The 404 page prints the compiler's syntax error with the address the reader asked for: `** Unable to understand after -- "/path". (247)`. Neither is explained. There is no third; a page full of jokes stops being a reference.

### Text links

A text link is underlined in `--rule-strong`, `--ink` when hovered, and ends with a 1px arrow in the link's colour that says where it goes: down to a block of this page, across to another page of the site, or out (up and right) to another site (`.link` in `global.css`, which picks the arrow from the `href`). A reader must see a link as a link without hovering it. The arrows are a named exception to the closed pictogram list: they are part of the link, like an underline, and never stand alone. Navigation bars, the extension rows and buttons are controls, not text links, and keep their own look.

### Copy buttons

Every command or snippet that a reader would paste has a copy control: the word `Copy` in `chrome`, `ink-muted`, on the row of the snippet's label, with no box and no fill. After a press it reads `Copied` for two seconds. It is a word, so the pictogram list stays closed. Without JavaScript or a clipboard it is not rendered, and the snippet can still be selected by hand.

## The VS Code page

`/vscode/` is the page for the VS Code extension. Its reader is the primary audience at the moment of choosing an editor: _"does this do what my current ABL extension does, and what does it do that mine does not?"_ It answers with real screenshots, one feature at a time, and every block ends in something the reader can check.

| #   | Block          | Shape                                                                                                                              |
| --- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Masthead**   | One bordered panel: the heading cell and the install cell side by side from `lg` up, the full-width completion figure beneath them |
| 2   | **Schema**     | A feature list, a full-width figure, then a feature list beside a small figure                                                     |
| 3   | **Completion** | A feature list, then a feature list beside a small figure                                                                          |
| 4   | **Fix**        | A feature list, a full-width figure, then two feature lists                                                                        |
| 5   | **Navigate**   | A full-width figure, then the keys and commands beside a feature list                                                              |
| 6   | **Debug**      | A feature list, a full-width figure, then a feature list                                                                           |
| 7   | **Docs**       | A feature list beside a large figure                                                                                               |
| 8   | **Build**      | A feature list                                                                                                                     |
| 9   | **Agents**     | A ruled table of the language model tools beside the MCP cell                                                                      |
| 10  | **Install**    | Three unboxed cells and one closing line                                                                                           |

**The page names features; it does not explain them.** The reader knows what completion and a debugger are. Each block is a heading, a figure and `FeatureList` rows: one group in a 1px `--rule-strong` box, an optional `chrome` label over a bulleted list in `body` type, one feature on each item, with no prose. The box groups the features and the bullets separate them, so there are no rules between items. An item names a feature in the reader's terms (_schema_, not _`.df`_). Where the name alone does not say what the feature is, the item says it in one plain phrase (_Expanded compile unit, the source as the compiler reads it_). Every other item is the name alone: a reader does not need code completion explained. No item and no label joins two parts with a middle dot (`·`) or another separator that nobody types: write the words a person would write. A figure caption names what the figure shows in a few words (_Fig. 6 / Go to Implementation_). A row says what oxabl does (_Tables, buffers and temp-tables_), not how or why. The install block gives the two marketplaces, the platforms and the requirements, and nothing about how the extension installs or updates itself.

The install links in the masthead are rows of a bordered box: a body-type name and a chrome `Open` word, `ink-muted` until hovered. They are links, not buttons, so law 2 has nothing to forbid.

**A screenshot is a printed figure.** It sits in a 1px `--rule-strong` box with a chrome caption beneath it (`Fig. N / …`), on paper. It is a picture of the editor, not the editor, so law 3 makes it paper: nothing in it can be touched. Every shot is taken twice, in the **oxabl paper** VS Code theme, light and dark, which `scripts/vscode-shots/gen-theme.mjs` generates from the paper, print-syntax and signal tokens of this document. The page shows the one that matches the site theme (both are lazy, and the hidden one is never fetched). So every colour in a figure is a token of this document: the four syntax roles, and `--error` and `--warn` where VS Code reports a severity. The crop leaves out the title bar, which carries the VS Code logo in its own blue, and the status bar.

**Only real output, law 5, holds for every figure.** The shots are of a real VS Code with the released extension, on a real project (the Sports2000 sample of the playground, with a few classes added) and, for the build and the debugger, a real OpenEdge 12.8 AVM with a database loaded from that `.df`. The diagnostics, the hover text, the variables and the console output are what that run produced. `scripts/vscode-shots/README.md` says how to take them again.

**VS Code's own icons inside a figure are the figure's content,** as the Monaco suggest icons are in the playground. They are not site chrome, and they spend nothing from the closed pictogram list.

**The agents block.** On this page agents get one block, the ninth, after every feature a person uses. An editor's agent tools are a feature of the extension, and the reader who wants them needs their names and the MCP command. It is a table and a config snippet, not a claim, and nothing above it mentions agents.

## The benchmarks page

`/benchmarks/` presents the reproducible benchmark suite (`oxabl-benches`): oxabl against Riverside's ABL toolchain (16-thread parse, LSP latency and memory, tool-only build CPU and memory) and single-core throughput against other language parsers, with hardware, versions and spreads tucked behind a collapsible details panel at the end. It is linked from the home page's benchmarks section and stays out of the main navigation bar.

Two narrow amendments to the standing laws apply to `/benchmarks/`:

- **Labelled logarithmic scales:** where compared values span more than 100× on one chart (LSP completion latency and single-core parser throughput), bars may use a base-10 logarithmic scale with explicit decade tick lines and a `Log scale (base 10)` label in the chart header. Linear charts remain linear from zero.
- **One-shot hero bar reveal:** the 16-thread parse hero comparison (`BenchHeroParse.astro`) may sweep its two bars once from left to right when scrolled into view (`transform: scaleX`, zero layout shift). Under `prefers-reduced-motion: reduce` or without JavaScript, both bars render at full width with no animation.

**Below `md`** the agent tools start closed (`MobileCollapse`). The feature lists stay open: they are short rows. The figures stay: on a phone they are small, but they show the reader what the editor looks like, and the captions carry what the figure says. A press on any figure opens it in a dialog at one CSS pixel for each pixel of the VS Code window, so a phone reader can pan across it at full size. The dialog is a native `<dialog>` built like the menu panel: square, ruled, paper, with a `close` word in `chrome`, and its images are fetched only when it opens.

## Naming

`oxabl`, lowercase, everywhere. No underscore, no `ox_abl`, no `Oxidized_ABL` tagline. The repo, the domain, the crates and the binary are all `oxabl`, and what people read should be what they type. "Oxidized X" is now a genre convention and reads as derivative rather than explanatory.

**The name is never set in capitals.** Chrome type is uppercase, so a chrome label never names oxabl: `OXABL` is not the name, and a lowercase `oxabl` forced into a capitalised label reads as a small, misplaced word in another font. Reword the label instead (_Try_, _In daily use_, _commit 9370c94_, _Settings / project root_ with the file name as the snippet's first line). The name belongs in headings, prose and code, where it is lowercase by nature. `pnpm layout:check` fails on any visible text that CSS sets in capitals and that names oxabl.

The keycap mark is retired. Wordmark only — one fewer bespoke object to keep consistent.

### The icon

There is exactly one exception to "wordmark only", and it is not a separate mark: the icon is the wordmark's own `o`, in Michroma. It exists **only where a standalone asset is mandatory** — the favicon, the browser tab, the social card, and the marketplace and avatar icon. It never appears on the site, never sits beside the wordmark in the navbar, and is never used as a logo on a page. A five-letter wordmark cannot survive a 16px tile, so the icon is the wordmark cropped to one glyph rather than a second object to keep consistent.

The `o` is green as a quiet homage to Progress ABL's long association with the colour. This is a deliberate exception to the site's palette, contained entirely within the browser icon, the social card, and the marketplace and avatar icon. The favicon has no tile, frame, background, or theme variant: the transparent ground lets the same simple shape read naturally against light and dark browser chrome.

**Amended: the social card.** The 1200×630 image that link previews and search results show (`/og.png`, generated by `src/pages/og.png.ts`) is a second place the icon is mandatory: a preview has no page around it to carry the identity. The card is the one place the icon sits beside the wordmark, as a mark on a `--screen` plate next to a paper cell holding the wordmark and the thesis. The green is the icon's own, never `--ok`. The plate is a ground for the mark, not an interactive surface, so law 3 does not apply to it, and nothing on it claims to have passed, so law 7 does not either. The thesis is set at 64/72 rather than `display`'s 56/60 because a preview is shown at about a third of its size. The card carries no command, no output, no chrome line and no other colour. Anything beyond that needs its own amendment here first.

**Amended: the marketplace and avatar icon.** The VS Code Marketplace, Open VSX and GitHub each show a square image beside the name — the extension icon, the publisher or namespace avatar, and the organisation avatar. These are a third place the icon is mandatory. The marketplace takes only a PNG and every host puts it on its own ground (white, dark, or the page banner), so this icon is not transparent: it is the green `o` on a square `--screen` plate, the plate of the social card. The square has no radius and no border: hosts round or circle-crop it themselves. The `o` spans 56% of the tile, so its corners stay inside GitHub's circle crop. The wordmark is not used: these tiles are shown at 20–40px, and every host prints the name beside the image. The extension's marketplace banner (`galleryBanner` in its `package.json`) takes the plate's colour, dark theme, so the icon sits on its own ground on the extension page. `pnpm icon:render -- <size> <out.png>` (`scripts/render-icon.mjs`) renders it from `public/favicon.svg`: 256px for the extension, 512px for the avatars.

One artwork ships, tuned for 16px, encoded as both `favicon.svg` and `favicon.ico`. The `.ico` is not a second design — it is the same transparent artwork in the raster container Safari will load.

## Navigation

From 640px up, a single 1px-ruled bar: wordmark left, `docs` · `install` · `VS Code` · `playground` · `github` right. `crates` left the bar: an ABL developer installs a binary or an extension, not a crate. Nothing else. A sticky in-page anchor menu on a six-block single-page site is a template reflex.

**Amended: `vscode` is the second link.** The site has a second page, `/vscode/` (see **The VS Code page**), and the bar is the only way to reach it from anywhere else on the site. `playground` points at `/#playground`, so it works from both pages. The bar and the menu panel carry the same list in the same order.

**`docs` leads the links.** The bar once carried only the page's own anchor and two package hosts, because there was no manual to send anyone to. There is one now, at `docs.oxabl.org`, and it is the place a reader goes once this page has convinced them: a product site that does not link to its own documentation strands the reader at the exact moment they are ready to start. It leads because it is the destination most readers want next. The docs site's wordmark links back here, so the two read as one place.

This section used to close with _"and three links fit on a phone without a sheet."_ That was true when it was written, and it is not true now. The three-cell Auto/Light/Dark control shipped afterwards, it is the widest object on the bar, and with it there the bar wraps into two or three stacked rows on a phone — which buries the only navigation the site has under the wordmark. The reason the rule gave has expired, so the rule is amended here rather than worked around in a component.

**Below 640px the bar collapses.** It carries the wordmark on the left and a three-bar menu control on the right, on one row and one row only. That control opens a panel holding the links and the theme control — precisely the two things the bar can no longer fit. The pictogram is an exception to a standing rule and is argued under **The theme control**; the panel's own close control is a chrome word rather than a cross glyph, so it needs no exception at all. From 640px up nothing changes: the links and the theme control sit on the bar exactly as they do today, and no menu control is rendered.

The panel is built from the site's own parts, not from a component library: 1px rules, square corners, chrome type, `ink-muted` and `ink` on paper. No radius, no shadow, no backdrop blur, no rounded sheet sliding in from an edge. Its backdrop is a plain tint of the existing `--ink` token at low opacity — an existing neutral rather than a new colour, because a scrim invented for the occasion is the decorative wash law 2 forbids. It opens and closes instantly in both directions, with no transition in either, which satisfies law 4 outright and leaves `prefers-reduced-motion` nothing to strip.

**It comes up from the bottom.** The panel is anchored flush to the bottom edge of the viewport, full width, sized by its contents rather than filling the screen, with a 1px rule along its top edge and enough bottom padding to clear the iOS home indicator. Bottom is where a thumb already is, and it is where this site put the phone menu before the redesign — the pre-redesign `MobileNav.tsx` was a bottom sheet, and that placement was the one part of it worth keeping. Anchored, not sliding: the panel is simply there or not there, so no part of law 4 is bent to justify the position.

**The panel does not repeat the wordmark.** It holds the links, the theme control, and its close control — nothing else. A wordmark inside the panel lands a few pixels off the one still showing on the bar behind it, and the mismatch reads as the whole site shifting when the menu opens. The bar is already on screen; the panel does not need to introduce itself.

**The links survive without JavaScript.** Collapsing the bar put the only navigation behind a script: below 640px the links are hidden in CSS and the panel that holds them opens from a `<script>`, so a reader whose JavaScript never arrives would get a wordmark and a control that does nothing. Below 640px, therefore, a `<noscript>` row renders the same links as plain wrapped anchors and hides the menu control. It is drawn from the same link list as the panel, so the two cannot drift. The theme control has no no-script form and does not get one — it is script-driven end to end, and a reader without JavaScript keeps whatever the system asks for, which is the default the control exists to hand back.

## The announcement

When there is news, one line sits above the navigation bar: a 1px rule below it, paper ground, the same width and gutters as the bar. A `new` label in chrome type, then one sentence in body type in `ink-muted`, and the whole line is a single link to where the news is explained. Hovering it takes the sentence to `ink`, as every other link on the site does.

It is printed, not a screen (law 3): it is read, then followed, and nothing on it is touched in place. It carries no colour (law 2) — a coloured strip is the accent wash the chrome forbids, and an announcement does not become real output by being urgent. It does not slide, fade, pulse or rotate through several messages (law 4); it is simply there. It has no close control: dismissing it would need a script and stored state to keep one line of text away, and the line is cheap to read past. It is removed from the source when the news is no longer new, and there is only ever one.

## Removed components

`HoverGlow.tsx`, `MobileNav.tsx`, `ui/sheet.tsx`, `ui/card.tsx` (a card with no radius and no shadow is a bordered div), and the six feature graphics — `AstGraphic`, `TokenGraphic`, `SemanticGraphic`, `PreprocGraphic`, `SchemaGraphic`, `PerfGraphic` — along with the feature grid that hosted them.

`MobileNav.tsx` and `ui/sheet.tsx` stay removed, and the menu panel under **Navigation** does not restore them. It occupies the same role, which is exactly why the distinction has to be written down rather than assumed. What was deleted was the shadcn sheet as a _construction_ — rounded corners, a drop shadow, a blurred backdrop, a `--radius` token, an off-canvas slide — and every one of those is still forbidden. The replacement is a native `<dialog>` reset to this site's own box: square, ruled, unblurred, instant. Two things about the old component are deliberately kept — it opened from the bottom of the viewport and it did not repeat the wordmark — because both were right and neither is a shadcn default; they are recorded as rules under **Navigation** so they survive independently of the component that first had them. The role and its position came back; the construction and its defaults did not, and reaching for the library again to fill the role would undo the amendment rather than follow it.

## Content dependencies

**Keyword counts and the keyword list** come from the oxabl workspace at `~/work/oxabl`, not from this repo. Vendor a generated JSON into `src/data/` the same way the WASM artifact is vendored, and read it at build time. Record the regeneration command in `CLAUDE.md`.

**Sports2000 schema fixture (`src/data/playground/sp2k.df`)** is a verbatim vendored copy of `oxabl`'s `crates/oxabl_schema/fixtures/sp2k.df` (public Riverside Software Sports2000 fixture). Record the copy and check commands in `CLAUDE.md`.

**Benchmark figures** must come from ABL that can be published — synthetic or public sample code, generated at whatever scale makes the point honestly. Performance results are described in bytes and milliseconds; line counts are also permitted for publishable fixtures committed in the oxabl workspace because the primary ABL audience leads with lines. Do not reference any private corpus, its provenance, its size, its file count, or its pass rate; scrub the mention, not just the data.

## How this document keeps working

Every law here exists because its absence produced a specific defect in the previous site. The failure mode is not one bad decision — it is a hundred small defaults accumulating until nothing has an opinion. When adding to the site, the question is not "does this look fine?" but "which law does this follow?" If the answer is none, it does not ship.
