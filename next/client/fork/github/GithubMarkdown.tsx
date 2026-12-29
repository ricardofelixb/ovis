import { memo } from "react";
import { withHtml } from "../../box/html.tsx";
import { Html, Markdown } from "../../chat/markdown.tsx";

/** A description or comment, drawn as a file that is read as a page is: GitHub writes inline HTML, tables and folds. */
export const GithubMarkdown = memo(function GithubMarkdown({ children }: { children: string }) {
  return children.trim() ? <div className="says of-file fork-github-markdown"><Html.Provider value={withHtml}><Markdown text={children} /></Html.Provider></div> : null;
});
