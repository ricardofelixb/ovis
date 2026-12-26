import { describe, expect, it } from "bun:test";

import type { InlineNode } from "../../../../../packages/protocol/markdown.ts";
import { linear } from "../../lib/linearTime.test-helpers.ts";
import { parseGithubMarkdown, type GithubMarkdownSection } from "./githubMarkdown.ts";

function textOf(nodes: readonly InlineNode[]): string {
  return nodes.map((node) => node.type === "text" || node.type === "code" || node.type === "math"
    ? node.value
    : node.type === "image"
      ? node.alt
      : textOf(node.children)).join("");
}

describe("parseGithubMarkdown", () => {
  it("hides CommonMark reference definitions including multiline payloads and resolves references inside details", () => {
    const source = [
      "[vc]:",
      "#zMhe8Y9Q1IVN4P/mLDufWBap9t=",
      "[docs]: https://example.com/docs",
      "",
      "<details><summary>Links</summary>",
      "Read [the docs][docs].",
      "</details>",
    ].join("\n");
    const sections = parseGithubMarkdown(source);
    expect(sections).toHaveLength(1);
    const details = sections[0]!;
    expect(details.type).toBe("details");
    if (details.type !== "details") return;
    expect(details.open).toBe(false);
    expect(textOf(details.summary ?? [])).toBe("Links");
    expect(details.body).toEqual([{
      type: "blocks",
      blocks: [{
        type: "paragraph",
        lines: [[
          { type: "text", value: "Read " },
          { type: "link", href: "https://example.com/docs", children: [{ type: "text", value: "the docs" }] },
          { type: "text", value: "." },
        ]],
      }],
    }]);
  });

  it("handles nested details, missing summary, unclosed details, and stray closing tags", () => {
    const source = [
      "</details>",
      "<details><summary>Outer</summary>",
      "",
      "<details open>",
      "",
      "Inner body",
      "",
      "</details>",
    ].join("\n");
    const sections = parseGithubMarkdown(source);
    expect(sections).toHaveLength(1);
    const outer = sections[0]!;
    expect(outer.type).toBe("details");
    if (outer.type !== "details") return;
    expect(textOf(outer.summary ?? [])).toBe("Outer");
    expect(outer.body).toHaveLength(1);
    const inner = outer.body[0]!;
    expect(inner.type).toBe("details");
    if (inner.type !== "details") return;
    expect(inner.open).toBe(true);
    expect(inner.summary).toBeNull();
    expect(inner.body).toEqual([{ type: "blocks", blocks: [{ type: "paragraph", lines: [[{ type: "text", value: "Inner body" }]] }] }]);
  });

  it("parses HTML tables with spans, headerless rows, blank lines, and multi-paragraph cells", () => {
    const spanned = [
      "<table>",
      "<tr><th colspan=\"2\">Comparison</th></tr>",
      "<tr><td><p>Line 1</p><p>Line 2</p></td><td>After</td></tr>",
      "</table>",
    ].join("\n");
    const sections = parseGithubMarkdown(spanned);
    expect(sections).toEqual([{
      type: "html_table",
      rows: [
        { head: false, cells: [{ header: true, colSpan: 2, content: [{ type: "text", value: "Comparison" }] }] },
        { head: false, cells: [{ header: false, content: [{ type: "text", value: "Line 1\nLine 2" }] }, { header: false, content: [{ type: "text", value: "After" }] }] },
      ],
    }]);

    const splitAcrossBlankLines = [
      "<details><summary>Split table</summary>",
      "<table>",
      "<thead><tr><th>Col</th></tr></thead>",
      "<tbody><tr><td>",
      "",
      "Cell **value**",
      "",
      "</td></tr></tbody>",
      "</table>",
      "</details>",
    ].join("\n");
    const splitSections = parseGithubMarkdown(splitAcrossBlankLines);
    expect(splitSections).toHaveLength(1);
    expect(splitSections[0]?.type).toBe("details");
    if (splitSections[0]?.type !== "details") return;
    expect(splitSections[0].body).toEqual([{
      type: "blocks",
      blocks: [{
        type: "table",
        header: [[{ type: "text", value: "Col" }]],
        rows: [[[{ type: "text", value: "Cell " }, { type: "strong", children: [{ type: "text", value: "value" }] }]]],
      }],
    }]);
  });

  it("preserves escaped <br> and inline code while converting real HTML <br> in cells", () => {
    const source = "| A | B |\n| - | - |\n| one<br/>two | `x<br>y` \\<br> &lt;br&gt; |";
    const sections = parseGithubMarkdown(source);
    expect(sections).toEqual([{
      type: "blocks",
      blocks: [{
        type: "table",
        header: [[{ type: "text", value: "A" }], [{ type: "text", value: "B" }]],
        rows: [[
          [{ type: "text", value: "one\ntwo" }],
          [{ type: "code", value: "x<br>y" }, { type: "text", value: " <br> <br>" }],
        ]],
      }],
    }]);
  });

  it("handles linked badges, deduplicates icon+link pairs, drops empty icon links, and avoids double entity decoding", () => {
    const source = [
      "[![MIT](https://img.shields.io/badge/license-MIT-blue)](https://example.com/license)",
      "![Skipped](https://vercel.com/s.svg) [Skipped](https://vercel.com/dep)",
      '<a href="https://example.com/?a=1&amp;b=2&amp;amp;c=3">query</a>',
      "[md-query](https://example.com/?a=1&amp;amp;b=2)",
      '<a href="https://vercel.com/proj"><sup><img src="https://vercel.com/icon.png" width="16" height="16" alt="" /></sup></a>',
    ].join("\n\n");
    const sections = parseGithubMarkdown(source);
    expect(sections).toEqual([{
      type: "blocks",
      blocks: [
        { type: "paragraph", lines: [[{ type: "link", href: "https://example.com/license", children: [{ type: "text", value: "MIT" }] }]] },
        { type: "paragraph", lines: [[{ type: "link", href: "https://vercel.com/dep", children: [{ type: "text", value: "Skipped" }] }]] },
        { type: "paragraph", lines: [[{ type: "link", href: "https://example.com/?a=1&b=2&amp;c=3", children: [{ type: "text", value: "query" }] }]] },
        { type: "paragraph", lines: [[{ type: "link", href: "https://example.com/?a=1&amp;b=2", children: [{ type: "text", value: "md-query" }] }]] },
      ],
    }]);
  });

  it("parses HTML pre/code with language, HTML lists with checkboxes, and centered headings", () => {
    const source = [
      '<h2 align="center">Release &amp; Notes</h2>',
      "",
      '<pre><code class="language-ts">const x = &lt;T&gt;();</code></pre>',
      "",
      '<ul><li><input type="checkbox" checked disabled /> Done</li><li><input type="checkbox" disabled /> Todo</li></ul>',
    ].join("\n");
    const sections = parseGithubMarkdown(source);
    expect(sections).toEqual([{
      type: "blocks",
      blocks: [
        { type: "heading", level: 2, align: "center", content: [{ type: "text", value: "Release & Notes" }] },
        { type: "code", language: "ts", value: "const x = <T>();" },
        {
          type: "list",
          ordered: false,
          items: [
            { content: [{ type: "text", value: "Done" }], checked: true },
            { content: [{ type: "text", value: "Todo" }], checked: false },
          ],
        },
      ],
    }]);
  });

  it("keeps unknown angle-bracket generics and fenced HTML as literal text", () => {
    const source = "Use Array<string> or <user-id>.\n\n```html\n<details><summary>raw</summary></details>\n```";
    const sections = parseGithubMarkdown(source);
    expect(sections).toEqual([{
      type: "blocks",
      blocks: [
        { type: "paragraph", lines: [[{ type: "text", value: "Use Array<string> or <user-id>." }]] },
        { type: "code", language: "html", value: "<details><summary>raw</summary></details>" },
      ],
    }]);
  });

  it.each<[string, (size: number) => string, number]>([
    ["repeated unclosed HTML tags", (size) => `${"<b>".repeat(size)}text${"</i>".repeat(size)}`, 5_000],
    ["many unclosed tables", (size) => `${"<table>\n\n".repeat(size)}end`, 2_000],
    ["deeply nested details", (size) => `${"<details><summary>x</summary>\n".repeat(size)}body${"\n</details>".repeat(size)}`, 2_000],
    ["many angle brackets in HTML block", (size) => `<div>${"<".repeat(size)}</div>`, 10_000],
    ["huge Vercel reference payload", (size) => `[vc]: #${"A".repeat(size)}\nHello`, 50_000],
  ])("runs in linear time on %s", (_, make, size) => {
    const result = linear<GithubMarkdownSection[]>(make, size, (input) => parseGithubMarkdown(input));
    expect(result).not.toBeNull();
  });
});
