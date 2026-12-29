import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Plus, Search, Trash2, X } from "lucide-react";

import { ApiError } from "@ovis/sdk/host";
import { noteTitle, type Note, type NoteFile } from "../../../../packages/protocol/fork/notes.ts";
import type { ScreenProps } from "../../main.tsx";
import { ownOf, isOn } from "../../pcs.ts";
import { TOOL, useNarrow } from "../../parts.tsx";
import { INPUT } from "../../settings-parts.tsx";
import { Ask } from "../../screens/tabs.tsx";
import { language } from "../../words.ts";
import { SERVED } from "../../way.ts";
import { ago } from "../github/relativeTime.ts";
import { useDeviceChoices } from "../device-choices.ts";
import { PlaceLoading, PlaceReadFailed, PlaceTitle } from "../place-parts.tsx";
import { onPlaceListsForgotten, signedOutOf } from "../place-list.ts";
import { NOTES_I18N } from "./notesI18n.ts";
import { deleteNote, keepNotes, keptNotes, listNotes, newNote, readNote, renameNote, saveNote, searchedNotes } from "./notes.ts";
import "./Notes.css";

const NoteEditor = lazy(() => import("./NoteEditor.tsx"));
const t = (key: string, values?: Record<string, string>): string => {
  const text = language === "en" ? key : NOTES_I18N[language][key] ?? key;
  return text.replace(/\{(\w+)\}/g, (word, name: string) => values?.[name] ?? word);
};

/* What Notes keeps while the app is open: the list, each note read, the open one and the search. */
let notes: Note[] | null = null;
/** read this visit: the list an earlier one left on this device has no texts to search */
let listRead = false;
/** counts the times they were forgotten: a list asked for before is not kept after */
let forgotten = 0;
const files = new Map<string, NoteFile>();
let open: string | null = null;
let searched = "";
const listeners = new Set<() => void>();
const emit = () => { for (const listener of listeners) listener(); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const useNotes = () => useSyncExternalStore(subscribe, () => notes ??= keptNotes(), () => null);
const useOpen = () => useSyncExternalStore(subscribe, () => open, () => null);

function setNotes(next: Note[]): void { notes = next; keepNotes(next); }
/** A device that may no longer read the notes keeps none of them. */
export function forgetNotes(): void { notes = null; listRead = false; forgotten++; files.clear(); keepNotes(null); emit(); }
/** Saves what the open note has unsaved. */
let saveOpen: (() => Promise<void>) | null = null;
onPlaceListsForgotten(() => { const saved = saveOpen?.(); open = null; forgetNotes(); return saved; });

/** A note as the server now has it: kept, and moved to the top of the list. */
function kept(file: NoteFile, was = file.path): void {
  files.delete(was);
  files.set(file.path, file);
  if (notes !== null) {
    const listed = notes.find((note) => note.path === was);
    const note: Note = { path: file.path, title: noteTitle(file.path), folder: listed?.folder ?? "", updated_at: file.updated_at, text: file.text };
    setNotes([note, ...notes.filter((other) => other.path !== was && other.path !== file.path)]);
  }
  if (open === was) open = file.path;
  emit();
}

export function openNote(path: string): void { open = path; emit(); }
export function closeNote(): void { open = null; emit(); }
export const useHasOpenNote = (): boolean => useOpen() !== null;
export function NotesScreen({ pcs }: ScreenProps) {
  const { notes: shown } = useDeviceChoices(), narrow = useNarrow(), current = useOpen(), pc = ownOf(pcs);
  useEffect(() => () => { closeNote(); }, []);
  if (!shown || !SERVED || !isOn(pc)) return <main className="pane h-full bg-panel"><PlaceTitle title={t("Notes")} /></main>;
  return <main className="pane fork-notes-screen flex h-full min-h-0 flex-col bg-panel">
    {(!narrow || current === null) && <NotesInbox wide={!narrow} watching={pc.watch} />}
    {current !== null && <NotePage key={current} path={current} wide={!narrow} watching={pc.watch} />}
  </main>;
}

interface ViewProps { wide: boolean; watching: boolean }

/** The Notes list, newest first, with search and New. */
function NotesInbox({ wide, watching }: ViewProps) {
  const list = useNotes();
  const current = useOpen();
  const [error, setError] = useState(false);
  const [tries, setTries] = useState(0);
  const [query, setQueryState] = useState(searched);
  const setQuery = (next: string): void => { searched = next; setQueryState(next); };
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // coming back shows the last list at once and reads it again behind it: an agent may have written one
    let cancelled = false;
    const asked = forgotten;
    listNotes().then((next) => { if (!cancelled && asked === forgotten) { setNotes(next); listRead = true; setError(false); emit(); } }, (reason: unknown) => {
      if (signedOutOf(reason)) forgetNotes();
      if (!cancelled) setError(true);
    });
    return () => { cancelled = true; };
  }, [tries]);
  const create = async (): Promise<void> => {
    const asked = forgotten;
    try {
      const file = await newNote();
      if (asked !== forgotten) return;
      kept(file);
      openNote(file.path);
    } catch { setError(true); }
  };

  const searchLabel = t("Search notes");
  const searchField = <div className="flex items-center gap-2 px-3 py-1" role="search">
    <Search size={16} className="text-dim" aria-hidden="true" />
    <input ref={search} className={`${INPUT} flex-1`} type="search" value={query} placeholder={searchLabel} aria-label={searchLabel}
      autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" onChange={(event) => setQuery(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (query !== "") setQuery("");
        else event.currentTarget.blur();
      }} />
    {query !== "" && <button type="button" className={TOOL} aria-label="Clear search" onClick={() => { setQuery(""); search.current?.focus(); }}><X aria-hidden="true" /></button>}
  </div>;
  const newButton = !watching && <button type="button" className={TOOL} aria-label={t("New note")} title={t("New note")} onClick={() => void create()}><Plus aria-hidden="true" /></button>;
  const shown = list === null ? [] : searchedNotes(list, query);
  const row = (note: Note) => <li key={note.path}>
    <button type="button" className="flex w-full flex-col p-2 text-start hover:bg-row-hover aria-[current]:bg-row" aria-current={current === note.path ? "true" : undefined} title={note.path} onClick={() => openNote(note.path)}>
      <span dir="auto">{note.title}</span>
      <span className="text-xs text-dim">{note.folder !== "" && <>{note.folder} · </>}{ago(note.updated_at)}</span>
    </button>
  </li>;
  return <section className={`flex min-h-0 flex-col ${wide && current ? "max-h-52 border-b border-line" : "flex-1"}`} aria-label={t("Notes")}>
    <PlaceTitle title={t("Notes")}>{newButton}</PlaceTitle>
    {searchField}
    <div className="min-h-0 overflow-y-auto">
      {error ? <PlaceReadFailed words={t("Could not read the notes")} onRetry={() => { setError(false); setTries((value) => value + 1); }} /> : null}
      {!error && (list === null || shown.length === 0 && !listRead) ? <PlaceLoading label={t("Reading notes…")} />
        : shown.length > 0 ? <ul>{shown.map(row)}</ul>
        : !error && <p className="p-3 text-dim" role="status">{query.trim() !== "" ? t("No notes match") : t("No notes yet")}</p>}
    </div>
  </section>;
}

/** Saved this long after the last key, and at once when the note is left or the page hidden. */
const SAVE_AFTER_MS = 800;

function NotePage({ path, wide, watching }: { path: string } & ViewProps) {
  const [file, setFile] = useState<NoteFile | null>(() => files.get(path) ?? null);
  const [failed, setFailed] = useState<string | null>(null);
  const [unread, setUnread] = useState(false);
  const [tries, setTries] = useState(0);
  const [title, setTitle] = useState(() => noteTitle(path));
  const [deleting, setDeleting] = useState(false), [busy, setBusy] = useState(false), [deleteError, setDeleteError] = useState<string | null>(null);
  const where = useRef(path);
  // what is typed when the notes are forgotten is still saved, but the answer is not kept
  const opened = useRef(forgotten);
  const keep = useCallback((next: NoteFile, was: string): void => { if (opened.current === forgotten) kept(next, was); }, []);
  const saved = useRef<string | null>(file?.text ?? null);
  const pending = useRef<(() => string) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** the last save sent */
  const saving = useRef(Promise.resolve());
  const titleField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    const asked = forgotten;
    const sent = saving.current;
    readNote(path).then((read) => {
      // typed or saved since: what was read may be older
      if (cancelled || pending.current !== null || saving.current !== sent) return;
      if (asked !== forgotten) { setUnread(true); return; }
      files.set(read.path, read); saved.current = read.text; setFile(read);
    }, (reason: unknown) => {
      if (signedOutOf(reason)) forgetNotes();
      if (cancelled || files.get(path) !== undefined) return;
      if (reason instanceof ApiError && reason.status === 404) setFailed(t("This note is gone"));
      else setUnread(true);
    });
    return () => { cancelled = true; };
  }, [path, t, tries]);

  const flush = useCallback((keepalive = false): Promise<void> => {
    clearTimeout(timer.current);
    const read = pending.current;
    if (read === null) return saving.current;
    pending.current = null;
    const text = read();
    if (text === saved.current) return saving.current;
    saved.current = text;
    const at = where.current;
    const save: Promise<void> = saveNote(at, text, keepalive).then((next) => { keep(next, at); setFailed(null); }, () => {
      // a newer save went out after this one: only that one's answer counts
      if (saving.current !== save) return;
      saved.current = null;
      // kept for the next save, unless more was typed since
      pending.current ??= () => text;
      setFailed(t("Not saved: check the connection"));
    });
    return saving.current = save;
  }, [keep, t]);
  useEffect(() => {
    // keepalive only where the page may go: a browser refuses one over 64 KiB
    const hidden = () => { if (document.visibilityState === "hidden") void flush(true); };
    document.addEventListener("visibilitychange", hidden);
    // a sign-out waits for it: what is unsaved, and once more what failed on its way
    const save = () => flush().then(() => flush());
    saveOpen = save;
    return () => { if (saveOpen === save) saveOpen = null; document.removeEventListener("visibilitychange", hidden); void flush(); };
  }, [flush]);
  // A new note asks for its name on the first loaded render, not on later edits.
  const titleOffered = useRef(false);
  useEffect(() => {
    if (file === null || titleOffered.current) return;
    titleOffered.current = true;
    if (file.text === "" && /^Untitled( \d+)?$/.test(title)) titleField.current?.select();
  }, [file, title]);

  const rename = async (): Promise<void> => {
    const name = title.trim();
    const was = where.current;
    if (name === "" || name === noteTitle(was)) { setTitle(noteTitle(was)); return; }
    await flush();
    try {
      const next = await renameNote(was, name);
      where.current = next.path;
      setTitle(noteTitle(next.path));
      keep(next, was);
    } catch (reason) {
      setFailed(reason instanceof ApiError && reason.code === "name_taken" ? t("Another note has that name") : t("Could not rename this note"));
      setTitle(noteTitle(was));
    }
  };

  const loading = <PlaceLoading className="fork-note-editor" label={t("Reading notes…")} />;
  return <article className="fork-note" aria-label={title}>
    <header className="fork-note-top">
      {!wide && <button type="button" className={TOOL} aria-label="Back" onClick={() => { void flush(); closeNote(); }}><ArrowLeft aria-hidden="true" /></button>}
      <input ref={titleField} className="fork-note-title" value={title} aria-label={t("Note name")} readOnly={watching} dir="auto"
        onChange={(event) => setTitle(event.target.value)} onBlur={() => void rename()}
        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } else if (event.key === "Escape") { setTitle(noteTitle(where.current)); event.currentTarget.blur(); } }} />
      {!watching && <button type="button" className={TOOL} aria-label={t("Delete note")} title={t("Delete note")} onClick={() => setDeleting(true)}><Trash2 aria-hidden="true" /></button>}
    </header>
    {failed !== null && <p className="fork-github-note" role="alert">{failed}</p>}
    <div className="fork-note-body">
      {unread ? <PlaceReadFailed words={t("Could not read this note")} onRetry={() => { setUnread(false); setTries((value) => value + 1); }} />
        : file === null ? failed === null && loading
        : <Suspense fallback={loading}>
          <NoteEditor text={file.text} editable={!watching} label={title}
            onText={(read) => { pending.current = read; clearTimeout(timer.current); timer.current = setTimeout(() => void flush(), SAVE_AFTER_MS); }} />
        </Suspense>}
    </div>
    {deleting && <Ask title={t("Delete {name}?", { name: title })} text={t("Removes its file from the notes folder.")} yes={t("Delete note")} busy={busy} said={deleteError}
      onClose={() => { setDeleting(false); setDeleteError(null); }} act={() => {
        clearTimeout(timer.current);
        const was = where.current;
        setBusy(true);
        void saving.current.then(() => deleteNote(was)).then(() => {
          pending.current = null;
          files.delete(was);
          if (notes !== null) setNotes(notes.filter((note) => note.path !== was));
          closeNote();
        }, (error: unknown) => { setBusy(false); setDeleteError(error instanceof ApiError ? error.detail : "Could not delete this note"); });
      }} />}
  </article>;
}
