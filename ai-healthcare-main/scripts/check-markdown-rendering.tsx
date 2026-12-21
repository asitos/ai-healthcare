import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MarkdownContent } from "../components/markdown-content";

const html = renderToStaticMarkup(
  createElement(MarkdownContent, {
    content: "Consult **General Medicine**.\n\n- Bring your report",
  }),
);

assert.match(html, /<strong>General Medicine<\/strong>/);
assert.match(html, /<ul>\s*<li>Bring your report<\/li>\s*<\/ul>/);

const unsafeHtml = renderToStaticMarkup(
  createElement(MarkdownContent, {
    content: '<img src=x onerror="alert(1)">',
  }),
);
assert.doesNotMatch(unsafeHtml, /<img\b/);
console.log("Assistant Markdown renders emphasis and lists without enabling raw HTML.");
