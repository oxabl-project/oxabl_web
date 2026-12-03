// The README's install commands, shared by the masthead and the install block.
export const INSTALL_SCRIPT =
  "curl -fsSL https://raw.githubusercontent.com/oxabl-project/oxabl/master/scripts/install.sh | sh"
export const CARGO_INSTALL = "cargo install oxabl --locked"
export const RELEASES = "https://github.com/oxabl-project/oxabl/releases"
// The VS Code extension: one identifier on both marketplaces.
export const VSCODE_EXTENSION_ID = "oxabl-project.oxabl"
export const VSCODE_MARKETPLACE = `https://marketplace.visualstudio.com/items?itemName=${VSCODE_EXTENSION_ID}`
export const OPEN_VSX = "https://open-vsx.org/extension/oxabl-project/oxabl"
export const VSCODE_INSTALL = `code --install-extension ${VSCODE_EXTENSION_ID}`
export const VSCODE_README =
  "https://github.com/oxabl-project/oxabl/blob/master/clients/vscode/README.md"
// The release the CI snippet pins; pin a version in CI, never "latest".
export const CLI_VERSION = "5.9.0"
