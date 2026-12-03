// node gen-theme.mjs <dir>: writes the "oxabl paper" VS Code theme extension
// (light and dark) into <dir>. Every colour is a paper, print-syntax or signal
// token of DESIGN.md, converted from oklch to sRGB hex.
import fs from "node:fs"
function oklch(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180),
    b = C * Math.sin((h * Math.PI) / 180)
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.291485548 * b
  const l = l_ ** 3,
    m = m_ ** 3,
    s = s_ ** 3
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((x) => {
    const v = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055
    return Math.round(Math.min(1, Math.max(0, v)) * 255)
  })
  return "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("")
}
const light = {
  paper: oklch(0.985, 0.002, 80),
  sunk: oklch(0.965, 0.003, 80),
  ink: oklch(0.2, 0.006, 80),
  muted: oklch(0.48, 0.006, 80),
  rule: oklch(0.86, 0.004, 80),
  strong: oklch(0.72, 0.005, 80),
  kw: oklch(0.42, 0.11, 265),
  lit: oklch(0.52, 0.07, 265),
  com: oklch(0.58, 0.005, 80),
  ok: oklch(0.62, 0.14, 150),
  err: oklch(0.55, 0.2, 25),
  warn: oklch(0.62, 0.13, 75),
}
const dark = {
  paper: oklch(0.17, 0.004, 80),
  sunk: oklch(0.14, 0.004, 80),
  ink: oklch(0.94, 0.004, 80),
  muted: oklch(0.66, 0.005, 80),
  rule: oklch(0.3, 0.005, 80),
  strong: oklch(0.42, 0.006, 80),
  kw: oklch(0.74, 0.1, 265),
  lit: oklch(0.82, 0.055, 265),
  com: oklch(0.62, 0.005, 80),
  ok: oklch(0.76, 0.14, 150),
  err: oklch(0.7, 0.18, 25),
  warn: oklch(0.8, 0.12, 75),
}
function theme(name, type, t) {
  const c = {}
  const set = (keys, v) => keys.forEach((k) => (c[k] = v))
  set(
    [
      "editor.background",
      "editorGutter.background",
      "tab.activeBackground",
      "panel.background",
      "editorWidget.background",
      "editorHoverWidget.background",
      "editorSuggestWidget.background",
      "quickInput.background",
      "menu.background",
      "dropdown.background",
      "input.background",
      "peekViewEditor.background",
      "peekViewResult.background",
      "peekViewTitle.background",
      "notifications.background",
      "debugToolBar.background",
      "breadcrumb.background",
      "editorStickyScroll.background",
      "terminal.background",
      "sideBySideEditor.horizontalBorder",
      "editorGroupHeader.tabsBackground",
      "titleBar.activeBackground",
      "titleBar.inactiveBackground",
      "sideBar.background",
      "sideBarSectionHeader.background",
      "activityBar.background",
      "statusBar.background",
      "statusBar.noFolderBackground",
      "statusBar.debuggingBackground",
      "tab.inactiveBackground",
      "editorPane.background",
      "list.inactiveSelectionBackground",
      "welcomePage.background",
      "keybindingLabel.background",
      "editorGroupHeader.noTabsBackground",
      "banner.background",
      "statusBarItem.remoteBackground",
      "panelStickyScroll.background",
      "sideBarStickyScroll.background",
      "editorInlayHint.background",
      "editorInlayHint.parameterBackground",
      "editorInlayHint.typeBackground",
    ],
    t.paper
  )
  set(
    [
      "editor.foreground",
      "foreground",
      "sideBar.foreground",
      "sideBarTitle.foreground",
      "activityBar.foreground",
      "tab.activeForeground",
      "titleBar.activeForeground",
      "statusBar.foreground",
      "statusBar.debuggingForeground",
      "editorLineNumber.activeForeground",
      "list.activeSelectionForeground",
      "list.inactiveSelectionForeground",
      "list.highlightForeground",
      "editorSuggestWidget.highlightForeground",
      "editorSuggestWidget.focusHighlightForeground",
      "input.foreground",
      "menu.foreground",
      "panelTitle.activeForeground",
      "debugTokenExpression.name",
      "debugTokenExpression.value",
      "debugTokenExpression.string",
      "debugTokenExpression.number",
      "debugTokenExpression.boolean",
      "textLink.foreground",
      "textLink.activeForeground",
      "breadcrumb.foreground",
      "breadcrumb.focusForeground",
      "breadcrumb.activeSelectionForeground",
      "peekViewTitleLabel.foreground",
      "editorSuggestWidget.selectedForeground",
      "quickInputList.focusForeground",
      "icon.foreground",
      "editorLightBulb.foreground",
      "editorLightBulbAutoFix.foreground",
      "debugIcon.breakpointForeground",
      "debugIcon.continueForeground",
      "debugIcon.stepOverForeground",
      "debugIcon.stepIntoForeground",
      "debugIcon.stepOutForeground",
      "debugIcon.restartForeground",
      "debugIcon.pauseForeground",
      "debugIcon.stopForeground",
      "debugIcon.startForeground",
      "debugIcon.disconnectForeground",
      "editorCodeLens.foreground",
      "symbolIcon.functionForeground",
      "activityBar.activeBorder",
      "panelTitle.activeBorder",
      "terminal.foreground",
      "notifications.foreground",
      "statusBarItem.remoteForeground",
      "debugConsole.infoForeground",
      "debugView.stateLabelForeground",
      "editorBracketHighlight.foreground1",
      "editorBracketHighlight.foreground2",
      "editorBracketHighlight.foreground3",
      "editorBracketMatch.border",
      "button.secondaryForeground",
      "badge.foreground",
      "activityBarBadge.foreground",
    ],
    t.ink
  )
  set(
    [
      "editorLineNumber.foreground",
      "descriptionForeground",
      "tab.inactiveForeground",
      "titleBar.inactiveForeground",
      "activityBar.inactiveForeground",
      "panelTitle.inactiveForeground",
      "editorInlayHint.foreground",
      "editorInlayHint.parameterForeground",
      "editorInlayHint.typeForeground",
      "editorCodeLens.foreground",
      "breadcrumb.foreground",
      "input.placeholderForeground",
      "editorGhostText.foreground",
      "debugTokenExpression.type",
      "disabledForeground",
      "editorHint.foreground",
      "list.deemphasizedForeground",
      "debugConsole.sourceForeground",
      "editorWhitespace.foreground",
      "editorIndentGuide.activeBackground1",
      "debugView.valueChangedHighlight",
      "problemsInfoIcon.foreground",
      "scmGraph.historyItemRefColor",
    ],
    t.muted
  )
  set(
    [
      "editorGroup.border",
      "sideBar.border",
      "activityBar.border",
      "statusBar.border",
      "titleBar.border",
      "tab.border",
      "editorGroupHeader.tabsBorder",
      "panel.border",
      "editorWidget.border",
      "editorHoverWidget.border",
      "editorSuggestWidget.border",
      "peekView.border",
      "input.border",
      "dropdown.border",
      "menu.border",
      "widget.border",
      "sideBarSectionHeader.border",
      "contrastBorder",
      "notifications.border",
      "editorIndentGuide.background1",
      "tree.indentGuidesStroke",
      "editorRuler.foreground",
      "debugToolBar.border",
      "quickInput.border",
      "editorStickyScroll.border",
      "breadcrumbPicker.background",
      "checkbox.border",
      "button.border",
      "keybindingLabel.border",
      "keybindingLabel.bottomBorder",
      "menu.separatorBackground",
      "editorOverviewRuler.border",
      "settings.dropdownBorder",
      "notificationCenter.border",
      "notificationToast.border",
      "editorHoverWidget.statusBarBackground",
    ],
    t.rule
  )
  set(
    [
      "focusBorder",
      "list.focusOutline",
      "list.focusAndSelectionOutline",
      "inputOption.activeBorder",
      "editorCursor.foreground",
      "tab.activeBorderTop",
      "tab.activeBorder",
      "sash.hoverBorder",
    ],
    t.strong
  )
  set(
    [
      "editor.lineHighlightBackground",
      "list.hoverBackground",
      "list.activeSelectionBackground",
      "list.focusBackground",
      "editorSuggestWidget.selectedBackground",
      "quickInputList.focusBackground",
      "menu.selectionBackground",
      "toolbar.hoverBackground",
      "editor.rangeHighlightBackground",
      "peekViewResult.selectionBackground",
      "statusBarItem.hoverBackground",
      "button.secondaryBackground",
      "editor.stackFrameHighlightBackground",
      "editor.focusedStackFrameHighlightBackground",
      "inputOption.activeBackground",
      "editorInlayHint.background",
      "keybindingLabel.background",
      "activityBarBadge.background",
      "badge.background",
      "editor.wordHighlightBackground",
      "editor.wordHighlightTextBackground",
      "editor.findMatchHighlightBackground",
      "peekViewEditor.matchHighlightBackground",
      "peekViewResult.matchHighlightBackground",
      "editor.hoverHighlightBackground",
      "checkbox.background",
      "editor.selectionHighlightBackground",
    ],
    t.sunk
  )
  set(
    [
      "editor.selectionBackground",
      "editor.inactiveSelectionBackground",
      "editor.wordHighlightStrongBackground",
      "editor.findMatchBackground",
      "menu.selectionBorder",
      "scrollbarSlider.background",
    ],
    t.rule
  )
  set(
    ["scrollbarSlider.hoverBackground", "scrollbarSlider.activeBackground"],
    t.strong
  )
  c["button.background"] = t.ink
  c["button.foreground"] = t.paper
  c["button.hoverBackground"] = t.muted
  c["badge.background"] = t.ink
  c["badge.foreground"] = t.paper
  c["activityBarBadge.background"] = t.ink
  c["activityBarBadge.foreground"] = t.paper
  c["editorError.foreground"] = t.err
  c["editorWarning.foreground"] = t.warn
  c["editorInfo.foreground"] = t.kw
  c["problemsErrorIcon.foreground"] = t.err
  c["problemsWarningIcon.foreground"] = t.warn
  c["problemsInfoIcon.foreground"] = t.kw
  c["list.errorForeground"] = t.err
  c["list.warningForeground"] = t.warn
  c["editorOverviewRuler.errorForeground"] = t.err
  c["editorOverviewRuler.warningForeground"] = t.warn
  c["editorGutter.addedBackground"] = t.strong
  c["editorGutter.modifiedBackground"] = t.strong
  c["editorBracketHighlight.unexpectedBracket.foreground"] = t.err
  c["editor.wordHighlightBorder"] = t.strong
  c["editor.wordHighlightStrongBorder"] = t.ink
  c["editor.lineHighlightBorder"] = t.sunk
  c["widget.shadow"] = "#00000000"
  c["scrollbar.shadow"] = "#00000000"
  c["editor.stackFrameHighlightBackground"] = t.sunk
  c["debugIcon.breakpointCurrentStackframeForeground"] = t.ink
  c["debugIcon.breakpointStackframeForeground"] = t.muted
  c["debugIcon.breakpointUnverifiedForeground"] = t.muted
  c["debugExceptionWidget.background"] = t.paper
  c["debugExceptionWidget.border"] = t.err
  c["minimap.background"] = t.paper
  c["textPreformat.foreground"] = t.ink
  c["textPreformat.background"] = t.sunk
  c["textCodeBlock.background"] = t.sunk
  c["textBlockQuote.background"] = t.sunk
  c["textBlockQuote.border"] = t.rule
  c["textSeparator.foreground"] = t.rule
  c["sash.hoverBorder"] = t.strong
  c["progressBar.background"] = t.ink
  c["gitDecoration.untrackedResourceForeground"] = t.muted
  c["gitDecoration.addedResourceForeground"] = t.muted
  c["symbolIcon.arrayForeground"] = t.muted
  c["symbolIcon.booleanForeground"] = t.muted
  c["symbolIcon.classForeground"] = t.muted
  c["symbolIcon.colorForeground"] = t.muted
  c["symbolIcon.constantForeground"] = t.muted
  c["symbolIcon.constructorForeground"] = t.muted
  c["symbolIcon.enumeratorForeground"] = t.muted
  c["symbolIcon.enumeratorMemberForeground"] = t.muted
  c["symbolIcon.eventForeground"] = t.muted
  c["symbolIcon.fieldForeground"] = t.muted
  c["symbolIcon.fileForeground"] = t.muted
  c["symbolIcon.folderForeground"] = t.muted
  c["symbolIcon.functionForeground"] = t.muted
  c["symbolIcon.interfaceForeground"] = t.muted
  c["symbolIcon.keyForeground"] = t.muted
  c["symbolIcon.keywordForeground"] = t.muted
  c["symbolIcon.methodForeground"] = t.muted
  c["symbolIcon.moduleForeground"] = t.muted
  c["symbolIcon.namespaceForeground"] = t.muted
  c["symbolIcon.nullForeground"] = t.muted
  c["symbolIcon.numberForeground"] = t.muted
  c["symbolIcon.objectForeground"] = t.muted
  c["symbolIcon.operatorForeground"] = t.muted
  c["symbolIcon.packageForeground"] = t.muted
  c["symbolIcon.propertyForeground"] = t.muted
  c["symbolIcon.referenceForeground"] = t.muted
  c["symbolIcon.snippetForeground"] = t.muted
  c["symbolIcon.stringForeground"] = t.muted
  c["symbolIcon.structForeground"] = t.muted
  c["symbolIcon.textForeground"] = t.muted
  c["symbolIcon.typeParameterForeground"] = t.muted
  c["symbolIcon.unitForeground"] = t.muted
  c["symbolIcon.variableForeground"] = t.muted
  return {
    name,
    type,
    semanticHighlighting: true,
    colors: c,
    tokenColors: [
      {
        scope: ["comment", "punctuation.definition.comment"],
        settings: { foreground: t.com, fontStyle: "" },
      },
      {
        scope: [
          "keyword",
          "storage",
          "storage.type",
          "storage.modifier",
          "keyword.control",
          "keyword.operator.word",
          "support.function",
          "entity.name.function.preprocessor",
          "keyword.other",
          "constant.language",
          "support.type",
          "meta.preprocessor",
          "keyword.control.directive",
        ],
        settings: { foreground: t.kw },
      },
      {
        scope: [
          "string",
          "constant.numeric",
          "constant.character",
          "string.quoted",
          "constant.other",
        ],
        settings: { foreground: t.lit },
      },
      {
        scope: [
          "variable",
          "entity.name",
          "support.variable",
          "meta",
          "punctuation",
          "keyword.operator",
          "source",
        ],
        settings: { foreground: t.ink },
      },
    ],
    semanticTokenColors: {
      "*": { foreground: t.ink },
      keyword: t.kw,
      string: t.lit,
      number: t.lit,
      comment: t.com,
      "*.declaration": { foreground: t.ink },
    },
  }
}
const dir = process.argv[2] ?? "ext/oxabl-paper-theme"
fs.mkdirSync(`${dir}/themes`, { recursive: true })
fs.writeFileSync(
  `${dir}/themes/light.json`,
  JSON.stringify(theme("oxabl paper", "light", light), null, 1)
)
fs.writeFileSync(
  `${dir}/themes/dark.json`,
  JSON.stringify(theme("oxabl paper dark", "dark", dark), null, 1)
)
fs.writeFileSync(
  `${dir}/package.json`,
  JSON.stringify(
    {
      name: "oxabl-paper-theme",
      publisher: "local",
      version: "0.0.1",
      engines: { vscode: "^1.95.0" },
      contributes: {
        themes: [
          { label: "oxabl paper", uiTheme: "vs", path: "./themes/light.json" },
          {
            label: "oxabl paper dark",
            uiTheme: "vs-dark",
            path: "./themes/dark.json",
          },
        ],
      },
    },
    null,
    1
  )
)
