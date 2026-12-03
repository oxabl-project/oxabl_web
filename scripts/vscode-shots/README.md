# Screenshots of the VS Code page

The figures of `/vscode/` (`src/assets/vscode/`) are screenshots of a real VS Code with the released oxabl extension, on a real project and a real OpenEdge AVM. `DESIGN.md`, "The VS Code page", says why they look as they do. This folder holds what takes them again.

| File                                | What it is                                                                                                                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `make-project.mjs`                  | Writes the sample project: the playground's Sports2000 programs, the classes and `credit-review.p` of `project/`, the schema, and the files that load a database from it. |
| `gen-theme.mjs`                     | Writes the "oxabl paper" theme extension, light and dark, from the tokens of `DESIGN.md`.                                                                                 |
| `settings.json`, `keybindings.json` | The VS Code user settings and key bindings of the shot window. The bindings give the scenes a fixed key for each command they run.                                        |
| `drive.mjs`                         | Connects to VS Code over the Chrome DevTools protocol and runs a scene script with Playwright.                                                                            |
| `scenes.js`                         | The scenes. Each one sets up the editor and takes a light and a dark shot.                                                                                                |

## What the environment needs

- Linux x86_64 with Xvfb, VS Code, and the fonts IBM Plex Sans and IBM Plex Mono (make IBM Plex Sans the `sans-serif` and `system-ui` font in fontconfig, because the workbench uses the system font).
- OpenEdge 12.8 with a 4GL development licence, `DLC` set and `$DLC/bin` on the `PATH`. Debugging must be enabled once, as root: `proDebugEnable -enable-all`.
- The oxabl CLI on the `PATH` or in `~/.local/bin`, and the extension VSIX of the release.
- The project at `/work/sports2000`. The worker command of `project/oxabl.toml` connects to the database by name on port 20931.

The shots of the page were taken in a container with all of this, as user 1000, with `--network host`.

## Take the shots

1. Write the project and the theme:

   ```
   node scripts/vscode-shots/make-project.mjs /work/sports2000
   node scripts/vscode-shots/gen-theme.mjs /tmp/oxabl-paper-theme
   ```

   Package the theme folder as a VSIX, or copy it into the extensions folder as `local.oxabl-paper-theme-0.0.1`.

2. Make and serve the database:

   ```
   cd /work/sports2000/db
   prodb sports2000 $DLC/empty8
   _progres -b -db sports2000 -1 -p load.p
   _progres -b -db sports2000 -1 -p seed.p
   proserve sports2000 -S 20931 -H localhost
   ```

   `seed.p` writes 12 customers, 8 items and 24 orders with their lines. Every name is made up.

3. Start VS Code in a 2880×1800 Xvfb screen at a scale of 2, so the window is 1440×900 CSS pixels:

   ```
   Xvfb :99 -screen 0 2880x1800x24 &
   code --extensions-dir /tmp/ext --user-data-dir /tmp/ud --no-sandbox --disable-gpu \
     --force-device-scale-factor=2 --remote-debugging-port=9339 \
     --disable-renderer-backgrounding --disable-background-timer-throttling \
     --disable-backgrounding-occluded-windows --disable-workspace-trust /work/sports2000
   ```

   Install the extension and the theme into `/tmp/ext` first, and copy `settings.json` and `keybindings.json` into `/tmp/ud/User/`. Wait for the first build to end.

4. Run the scenes from the repository root. `ONLY` picks scenes by name:

   ```
   SHOTS_OUT=/tmp/shots node scripts/vscode-shots/drive.mjs scripts/vscode-shots/scenes.js
   ONLY=hover,debug SHOTS_OUT=/tmp/shots node scripts/vscode-shots/drive.mjs scripts/vscode-shots/scenes.js
   ```

   A theme switch writes the settings file inside the environment with `docker exec`: `SHOTS_CONTAINER` (default `oxabl-web-shots`) names the container and `SHOTS_SETTINGS` (default `/tmp/ud/User/settings.json`) the file. `SHOTS_CDP` is the DevTools address (default `http://127.0.0.1:9339`).

5. Look at every shot before you copy it to `src/assets/vscode/`. A scene can catch the editor in the middle of a change. Run that scene again.

The first debug launch asks to approve the command of `oxabl.toml`; the debug scene clicks **Debug**. The scenes revert their edits, but run `File: Revert File` if a scene stops half way, or the next scene opens a changed file.
