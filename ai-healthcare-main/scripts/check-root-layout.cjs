const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const layoutPath = path.join(__dirname, "..", "app", "layout.tsx");
const source = readFileSync(layoutPath, "utf8");
const sourceFile = ts.createSourceFile(
  layoutPath,
  source,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);
const assistantParents = [];

function visit(node, jsxParents = []) {
  let parents = jsxParents;
  if (ts.isJsxElement(node)) {
    parents = [...jsxParents, node.openingElement.tagName.getText(sourceFile)];
  }
  if (
    ts.isJsxSelfClosingElement(node) &&
    node.tagName.getText(sourceFile) === "FloatingAssistant"
  ) {
    assistantParents.push(parents.at(-1));
  }
  ts.forEachChild(node, (child) => visit(child, parents));
}

visit(sourceFile);
assert.deepEqual(
  assistantParents,
  ["body"],
  "FloatingAssistant must be rendered inside the root layout's <body>.",
);
console.log("Root layout keeps FloatingAssistant inside <body>.");
