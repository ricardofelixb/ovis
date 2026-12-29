import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { ChevronRight, FileDiff, FileMinus, FilePlus, FileSymlink, LoaderCircle, MessageSquare } from "lucide-react";

import type { GithubEntry, GithubFilePatch, GithubPull, GithubPullDetail, GithubThread } from "../../../../packages/protocol/github.ts";
import { hunksOf } from "../../../protocol/patch.ts";
import { getJson } from "../http.ts";
import { BTN } from "../../buttons.ts";
import { GithubThreadView, onDiff } from "./GithubConversation.tsx";
import { t } from "./words.ts";
import "../../box/lines.css";

/** Every file's patch of a pull request at one head commit, read once and kept for this visit to the app: the last 20. */
const patchCache = new Map<string, Promise<Map<string, GithubFilePatch>>>();
/** The same patches once read, so a page opened again draws its open files at once. */
const patchesRead = new Map<string, Map<string, GithubFilePatch>>();
function readPatches(pull: GithubPull, key: string, head: string, base: string): Promise<Map<string, GithubFilePatch>> {
  const hit = patchCache.get(key);
  if (hit) return hit;
  const query = new URLSearchParams({ repo: pull.repository, number: String(pull.number), account: pull.account ?? "", head, base });
  const value = getJson<{ files: GithubFilePatch[] }>(`/api/fork/github/pull/files?${query}`, { cache: "no-store" })
    .then(({ files }) => { const read = new Map(files.map((file) => [file.path, file])); if (patchCache.get(key) === value) patchesRead.set(key, read); return read; });
  patchCache.set(key, value);
  if (patchCache.size > 20) {
    const oldest = patchCache.keys().next().value!;
    patchCache.delete(oldest); patchesRead.delete(oldest);
  }
  value.catch(() => { if (patchCache.get(key) === value) patchCache.delete(key); });
  return value;
}
const patchKey = (pull: GithubPull, detail: GithubPullDetail): string => `${pull.url}@${detail.base}@${detail.head_sha}`;
/** Reads a page's patches before its Files tab is opened. A failure says nothing here: the tab reads them again. */
export function prefetchPatches(pull: GithubPull, detail: GithubPullDetail): void {
  if (!pull.account || !detail.head_sha || !detail.base || detail.changed_files === 0) return;
  readPatches(pull, patchKey(pull, detail), detail.head_sha, detail.base).catch(() => {});
}

/** How long a jump waits for its file's patch and diff to draw the thread, in frames (about 3s) */
const JUMP_FRAMES = 180;

/** The files each pull request's tab was left with open. */
const views = new Map<string, ReadonlySet<string>>();

/** One file's diff, each thread under the line it is on. */
function Diff({ patch, notes }: { patch: string; notes: { side: "old" | "new"; line: number; node: ReactNode }[] }) {
  return <pre className="lines wraps fork-github-diff">{hunksOf(patch).map((hunk, at) => <Fragment key={at}>
    <div className="numbered text-dim" data-n="">@@ -{hunk.was} +{hunk.from} @@</div>
    {hunk.lines.map((line, index) => {
      const under = notes.filter((note) => note.line === line.n && (note.side === "old") === (line.sign === "-"));
      return <Fragment key={index}>
        <div className="numbered" data-n={line.n} data-s={line.sign}>{line.text || "\u00a0"}</div>
        {under.map((note, key) => <div key={key} className="fork-github-diff-note">{note.node}</div>)}
      </Fragment>;
    })}
  </Fragment>)}</pre>;
}

/** The line threads of every review, by the file they are on. */
function threadsByFile(entries: GithubEntry[]): Map<string, GithubThread[]> {
  const byFile = new Map<string, GithubThread[]>();
  for (const entry of entries) {
    if (entry.kind !== "review") continue;
    for (const thread of entry.threads) byFile.set(thread.path, [...byFile.get(thread.path) ?? [], thread]);
  }
  return byFile;
}

/** A line to bring into view: a thread's, asked for from the conversation; `seq` tells one ask from the next. */
export interface FilesJump { path: string; side: "old" | "new"; line: number; seq: number }

type Patches = { status: "idle" } | { status: "loading" } | { status: "ready"; files: Map<string, GithubFilePatch> } | { status: "failed" };

const changeIcons = { added: FilePlus, deleted: FileMinus, renamed: FileSymlink, copied: FileSymlink, modified: FileDiff } as const;

/** The changed files; a tap opens a file's diff under it, in Ovis's own diff view, with the comments on its lines after it. */
export function GithubFiles({ pull, detail, jump = null }: { pull: GithubPull; detail: GithubPullDetail; jump?: FilesJump | null }) {
  // a new head commit has new patches: they are read again for it
  const key = patchKey(pull, detail);
  const kept = views.get(pull.url);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => kept ?? new Set());
  const [patches, setPatches] = useState<Patches>(() => { const read = patchesRead.get(key); return read ? { status: "ready", files: read } : { status: "idle" }; });
  const files = detail.files ?? [];
  const threads = threadsByFile(detail.conversation ?? []);
  const rows = useRef(new Map<string, HTMLLIElement>());

  const load = (): void => {
    if (patches.status === "loading" || patches.status === "ready") return;
    setPatches({ status: "loading" });
    readPatches(pull, key, detail.head_sha, detail.base).then((next) => setPatches({ status: "ready", files: next }), () => setPatches({ status: "failed" }));
  };
  useEffect(() => { views.set(pull.url, open); }, [pull.url, open]);
  // files left open whose patches are not read yet (another head commit, or the first read failed)
  useEffect(() => { if (open.size > 0) load(); }, []);
  const toggle = (path: string): void => {
    load();
    setOpen((before) => { const next = new Set(before); if (!next.delete(path)) next.add(path); return next; });
  };
  // a thread asked for from the conversation: its file opens, and the page
  // scrolls to that thread once its diff has drawn it (to the file's row until then)
  useEffect(() => {
    if (jump === null) return;
    load();
    setOpen((before) => new Set([...before, jump.path]));
    let frame = requestAnimationFrame(() => rows.current.get(jump.path)?.scrollIntoView({ block: "start" }));
    let tries = 0;
    const find = (): void => {
      const note = rows.current.get(jump.path)?.querySelector(`[data-fork-line="${jump.side}:${jump.line}"]`);
      if (note) { note.scrollIntoView({ block: "center" }); return; }
      if (++tries < JUMP_FRAMES) frame = requestAnimationFrame(find);
    };
    const wait = requestAnimationFrame(find);
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(wait); };
  }, [jump?.seq]);
  const all = open.size === files.length && files.length > 0;
  const toggleAll = (): void => {
    if (all) { setOpen(new Set()); return; }
    load();
    setOpen(new Set(files.map((file) => file.path)));
  };

  if (files.length === 0) return <p className="fork-github-pull-dim">{t("No files changed.")}</p>;
  const diffOf = (path: string) => {
    if (patches.status === "loading" || patches.status === "idle") return <p className="fork-github-pull-dim" role="status"><LoaderCircle className="fork-github-spin" aria-hidden="true" /> {t("Opening…")}</p>;
    if (patches.status === "failed") return <p className="fork-github-pull-error" role="alert">{t("Could not read this pull request's files")}</p>;
    const patch = patches.files.get(path)?.patch ?? null;
    if (patch === null) return <p className="fork-github-pull-dim">{t("GitHub shows no diff for this file: it is binary or too large.")}</p>;
    const notes = (threads.get(path) ?? []).filter(onDiff).map((thread) => ({ side: thread.side, line: thread.line ?? 0, node: <div data-fork-line={`${thread.side}:${thread.line ?? 0}`}><GithubThreadView thread={thread} inDiff /></div> }));
    return <Diff patch={patch} notes={notes} />;
  };

  return <>
    <div className="fork-github-files-bar">
      <button type="button" className={BTN} onClick={toggleAll}>{all ? t("Collapse all") : t("Expand all")}</button>
    </div>
    <ul className="fork-github-files">{files.map((file) => {
      const Icon = changeIcons[file.change];
      const expanded = open.has(file.path);
      const comments = threads.get(file.path) ?? [];
      return <li key={file.path} ref={(node) => { if (node) rows.current.set(file.path, node); else rows.current.delete(file.path); }} className={`is-${file.change}${expanded ? " is-open" : ""}`}>
        <button type="button" className="fork-github-file" aria-expanded={expanded} onClick={() => toggle(file.path)}>
          <ChevronRight className="fork-github-file-chevron" aria-hidden="true" />
          <Icon aria-hidden="true" /><code dir="auto">{file.path}</code>
          {comments.length > 0 && <span className="fork-github-file-comments" title={t("{count} threads", { count: comments.length })}><MessageSquare aria-hidden="true" />{comments.length}</span>}
          <span className="fork-github-file-lines"><span className="is-added">+{file.additions}</span> <span className="is-removed">−{file.deletions}</span></span>
        </button>
        {expanded && <div className="fork-github-file-open">
          {diffOf(file.path)}
          {(patches.status === "ready" && patches.files.get(file.path)?.patch ? comments.filter((thread) => !onDiff(thread)) : comments)
            .map((thread, index) => <GithubThreadView key={index} thread={thread} />)}
        </div>}
      </li>;
    })}</ul>
    {detail.changed_files > files.length && <p className="fork-github-pull-dim">{t("And {count} more files", { count: detail.changed_files - files.length })}</p>}
  </>;
}
