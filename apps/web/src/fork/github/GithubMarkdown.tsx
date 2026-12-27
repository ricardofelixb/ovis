import { Fragment, memo, useMemo, type MouseEvent, type ReactNode } from "react";

import { ParsedMarkdown } from "../../components/Markdown.tsx";
import type { InlineNode } from "../../../../../packages/protocol/markdown.ts";
import { ExternalLink, isWebLink, openExternal } from "../../../../../next/bridge/lib/externalLink.ts";
import { useT } from "../../lib/i18n.ts";
import { useSettingsRef } from "../../lib/settings.ts";
import { openPullLink } from "./pullLinks.ts";
import { parseGithubMarkdown, type GithubHtmlTableRow, type GithubMarkdownSection } from "./githubMarkdown.ts";

/** Inline phrasing renderer for `<summary>` and span-bearing HTML table cells where `ParsedMarkdown` blocks cannot nest. */
function GithubInline({ nodes, interactive = true }: { nodes: readonly InlineNode[]; interactive?: boolean }) {
  const settingsRef = useSettingsRef();
  const handleLinkClick = (href: string) => (event: MouseEvent<HTMLAnchorElement>): void => {
    if (openPullLink(event, href, settingsRef.current.pullRequests)) return;
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && isWebLink(href) && settingsRef.current.reuseExternalLinkTab) {
      event.preventDefault();
      openExternal(href, "link", true);
    }
  };
  return <>{nodes.map((node, index) => {
    const key = `${node.type}-${index}`;
    switch (node.type) {
      case "text": return <Fragment key={key}>{node.value}</Fragment>;
      case "code": return <code key={key}>{node.value}</code>;
      case "math": return <span key={key}>{node.dollar ? `$${node.value}$` : `\\(${node.value}\\)`}</span>;
      case "strong": return <strong key={key}><GithubInline nodes={node.children} interactive={interactive} /></strong>;
      case "em": return <em key={key}><GithubInline nodes={node.children} interactive={interactive} /></em>;
      case "del": return <del key={key}><GithubInline nodes={node.children} interactive={interactive} /></del>;
      case "link":
        if (!interactive) return <GithubInline key={key} nodes={node.children} interactive={false} />;
        return <ExternalLink key={key} kind="link" href={node.href} title={node.title} onClick={handleLinkClick(node.href)}>
          <GithubInline nodes={node.children} interactive={false} />
        </ExternalLink>;
      case "image": return <Fragment key={key}>{node.alt}</Fragment>;
      case "file": return <GithubInline key={key} nodes={node.children} interactive={false} />;
    }
  })}</>;
}

function GithubHtmlTable({ rows }: { rows: GithubHtmlTableRow[] }) {
  const headRows = rows.filter((row) => row.head);
  const bodyRows = rows.filter((row) => !row.head);
  const drawRow = (row: GithubHtmlTableRow, rowIndex: number): ReactNode => (
    <tr key={rowIndex}>
      {row.cells.map((cell, cellIndex) => {
        const Cell = cell.header ? "th" : "td";
        return <Cell key={cellIndex} colSpan={cell.colSpan} rowSpan={cell.rowSpan} style={cell.align ? { textAlign: cell.align } : undefined}>
          <GithubInline nodes={cell.content} />
        </Cell>;
      })}
    </tr>
  );
  return <div className="markdown">
    <div className="markdown-table-card w-full mb-[var(--space-3)]">
      <div className="markdown-table-wrap w-full mb-0 overflow-x-auto overflow-y-hidden rounded-lg border [border-width:var(--hairline)] border-border-hairline bg-surface-frame-panel bg-clip-padding [&_thead_th]:bg-surface-well [&_tbody_tr:last-child_td]:border-b-0">
        <table>
          {headRows.length > 0 && <thead>{headRows.map(drawRow)}</thead>}
          {bodyRows.length > 0 && <tbody>{bodyRows.map(drawRow)}</tbody>}
        </table>
      </div>
    </div>
  </div>;
}

function GithubSections({ sections }: { sections: readonly GithubMarkdownSection[] }) {
  const t = useT();
  return <>{sections.map((section, index) => {
    if (section.type === "blocks") return <ParsedMarkdown key={index} blocks={section.blocks} />;
    if (section.type === "html_table") return <GithubHtmlTable key={index} rows={section.rows} />;
    return <details key={index} className="fork-github-details" open={section.open || undefined}>
      <summary>{section.summary !== null ? <GithubInline nodes={section.summary} /> : t("Details")}</summary>
      {section.body.length > 0 && <div className="fork-github-details-body"><GithubSections sections={section.body} /></div>}
    </details>;
  })}</>;
}

/** GitHub pull request descriptions, comments, reviews, and review replies rendered safely with Ovis's Markdown blocks. */
export const GithubMarkdown = memo(function GithubMarkdown({ children }: { children: string }) {
  const t = useT();
  const imageLabel = t("Image");
  const sections = useMemo(() => parseGithubMarkdown(children, imageLabel), [children, imageLabel]);
  if (sections.length === 0) return null;
  return <div className="fork-github-markdown"><GithubSections sections={sections} /></div>;
});
