// The install commands, shared by the masthead and the install block. The
// two paths redirect to the scripts in the oxabl repository (public/_redirects),
// so the scripts have one copy and the commands stay short.
export const INSTALL_SCRIPT = "curl -fsSL https://oxabl.org/install | sh"
export const INSTALL_SCRIPT_WINDOWS = "irm https://oxabl.org/install.ps1 | iex"
// The oldest OpenEdge release oxabl supports.
export const OPENEDGE_MIN = "12.8"
export const CARGO_INSTALL = "cargo install oxabl --locked"
export const RELEASES = "https://github.com/oxabl-project/oxabl/releases"
// The VS Code extension: one identifier on both marketplaces.
export const VSCODE_EXTENSION_ID = "oxabl-project.oxabl"
export const VSCODE_MARKETPLACE = `https://marketplace.visualstudio.com/items?itemName=${VSCODE_EXTENSION_ID}`
export const OPEN_VSX = "https://open-vsx.org/extension/oxabl-project/oxabl"
export const VSCODE_INSTALL = `code --install-extension ${VSCODE_EXTENSION_ID}`
// The release the CI snippet pins. scripts/update-cli-version.mjs keeps it at
// the newest oxabl-v* release (the cli-version workflow runs it every night).
export const CLI_VERSION = "10.0.1"
