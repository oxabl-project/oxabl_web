// The README's install commands, shared by the masthead and the install block.
export const INSTALL_SCRIPT =
  "curl -fsSL https://raw.githubusercontent.com/oxabl-project/oxabl/master/scripts/install.sh | sh"
export const INSTALL_SCRIPT_WINDOWS =
  "irm https://raw.githubusercontent.com/oxabl-project/oxabl/master/scripts/install.ps1 | iex"
// The oldest OpenEdge release oxabl supports.
export const OPENEDGE_MIN = "12.8"
export const CARGO_INSTALL = "cargo install oxabl --locked"
export const RELEASES = "https://github.com/oxabl-project/oxabl/releases"
// The VS Code extension: one identifier on both marketplaces.
export const VSCODE_EXTENSION_ID = "oxabl-project.oxabl"
export const VSCODE_MARKETPLACE = `https://marketplace.visualstudio.com/items?itemName=${VSCODE_EXTENSION_ID}`
export const OPEN_VSX = "https://open-vsx.org/extension/oxabl-project/oxabl"
export const VSCODE_INSTALL = `code --install-extension ${VSCODE_EXTENSION_ID}`
export const VSCODE_README =
  "https://github.com/oxabl-project/oxabl/blob/master/clients/vscode/README.md"
// The release the CI snippet pins. scripts/update-cli-version.mjs keeps it at
// the newest oxabl-v* release (the cli-version workflow runs it every night).
export const CLI_VERSION = "9.0.0"
