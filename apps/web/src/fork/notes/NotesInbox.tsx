import { lazy, Suspense, type ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Plus, Search, Trash2, X } from "lucide-react";

import { noteTitle, type Note, type NoteFile } from "../../../../../packages/protocol/fork/notes.ts";
import { ConfirmDialog } from "../../components/ConfirmDialog.tsx";
import { ApiError } from "@ovis/sdk/host";
import { useT } from "../../lib/i18n.ts";
import { useSettings } from "../../lib/settings.ts";
import { ago } from "../github/github.ts";
import { useKeptScroll } from "../github/github.ts";
import { usePhoneSheetBack } from "../../lib/sheetHistory.ts";
import { closePlace, onPlaceLeft, usePlace } from "../navigation/place.ts";
import { PlaceReadFailed, PlaceRowsLoading, PlaceTextLoading } from "../navigation/PlaceLoading.tsx";
import { onPlaceListsForgotten, signedOutOf } from "../navigation/placeList.ts";
import { deleteNote, keepNotes, keptNotes, listNotes, newNote, readNote, renameNote, saveNote, searchedNotes } from "./notes.ts";
import "./Notes.css";

const NoteEditor = lazy(() => import("./NoteEditor.tsx"));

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
onPlaceLeft((from) => { if (from === "notes" && open !== null) { open = null; emit(); } });

interface ViewProps { wide: boolean; watching: boolean }

/** The Notes list, newest first, with search and New. */
export function NotesInbox({ wide, watching, back, onOpenItem }: ViewProps & { back?: ReactNode; onOpenItem?: ((this: void) => void) | undefined }) {
  const t = useT();
  const list = useNotes();
  const current = useOpen();
  const [error, setError] = useState(false);
  const [tries, setTries] = useState(0);
  const [query, setQueryState] = useState(searched);
  const setQuery = (next: string): void => { searched = next; setQueryState(next); };
  const [searchAsked, setSearchAsked] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const searchToggle = useRef<HTMLButtonElement>(null);
  const scroll = useKeptScroll<HTMLDivElement>("notes", list !== null);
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
      onOpenItem?.();
    } catch { setError(true); }
  };

  const searchLabel = t("Search notes");
  const searchOpen = !wide || searchAsked || query !== "";
  const searchField = (searchOpen || wide) && <div className="inbox-search" role="search">
    {!wide && <Search className="inbox-search-glass" aria-hidden="true" />}
    <input ref={search} className="input inbox-search-input" type="search" value={query} placeholder={searchLabel} aria-label={searchLabel}
      autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" onChange={(event) => setQuery(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (query !== "") setQuery("");
        else if (wide && searchToggle.current?.getClientRects().length) { setSearchAsked(false); searchToggle.current.focus(); }
        else event.currentTarget.blur();
      }} />
    {query !== "" && <button type="button" className="inbox-search-clear" aria-label={t("Clear search|fork")} onClick={() => { setQuery(""); search.current?.focus(); }}><X aria-hidden="true" /></button>}
  </div>;
  const newButton = !watching && <button type="button" className="icon-button inbox-round fork-notes-new" aria-label={t("New note")} title={t("New note")} onClick={() => void create()}><Plus aria-hidden="true" /></button>;
  const shown = list === null ? [] : searchedNotes(list, query);
  const row = (note: Note) => <li key={note.path} className={`fork-github-row${current === note.path ? " is-current" : ""}`}>
    <button type="button" className="fork-github-summary" aria-current={current === note.path ? "true" : undefined} title={note.path} onClick={() => { openNote(note.path); onOpenItem?.(); }}>
      <span className="fork-github-row-title" dir="auto">{note.title}</span>
      <span className="fork-github-row-sub">{note.folder !== "" && <>{note.folder} · </>}{ago(note.updated_at)}</span>
    </button>
  </li>;
  return <section className={`fork-github fork-notes${wide ? " is-wide" : ""}`} aria-label={t("Notes")}>
    <header className={`inbox-top${wide && searchOpen ? " is-search-open" : ""}`}>
      {wide ? <>
        {back}
        {searchField}
        <button type="button" ref={searchToggle} className="icon-button inbox-round inbox-search-toggle" aria-label={searchLabel} title={searchLabel} aria-expanded={searchOpen}
          onClick={() => { if (!searchOpen) setSearchAsked(true); else if (query === "") setSearchAsked(false); else search.current?.focus(); }}><Search aria-hidden="true" /></button>
        {newButton}
      </> : <>
        <button type="button" className="icon-button inbox-round" aria-label={t("Back|fork inbox")} title={t("Back|fork inbox")} onClick={closePlace}><ArrowLeft aria-hidden="true" /></button>
        <span className="fork-github-gap" />
        {newButton}
      </>}
    </header>
    <div ref={scroll} className="inbox-scroll">
      {error && list !== null && <p className="fork-github-note" role="alert">{t("Could not read the notes")}</p>}
      {list === null && error ? <PlaceReadFailed words={t("Could not read the notes")} onRetry={() => { setError(false); setTries((value) => value + 1); }} />
        : list === null || shown.length === 0 && !listRead && !error ? <PlaceRowsLoading label={t("Reading notes…")} />
        : shown.length > 0 ? <ul className="fork-github-list">{shown.map(row)}</ul>
        : <p className="inbox-empty" role="status">{query.trim() !== "" ? t("No notes match") : t("No notes yet")}</p>}
    </div>
    {!wide && <div className="inbox-foot">{searchField}</div>}
  </section>;
}

/** The note pane: fullscreen on narrow screens when a note is open, or beside the wide list. */
export function NotesPane({ wide, watching, onOpenList }: { wide: boolean; watching: boolean; onOpenList?: ((this: void) => void) | undefined }) {
  const { settings } = useSettings();
  const place = usePlace();
  const t = useT();
  const current = useOpen();
  const shown = settings.notes && place === "notes";
  const detailOnPhone = !wide && shown && current !== null;
  const closeOnPhone = useCallback(() => {
    closeNote();
    onOpenList?.();
  }, [onOpenList]);
  usePhoneSheetBack(closeOnPhone, detailOnPhone);
  if (!shown || (!wide && current === null)) return null;
  return <div className="fork-github-pane fork-notes-pane">
    {current === null ? <p className="inbox-unchosen" role="status">{t("Choose a note, or make a new one with +.")}</p>
      : <NotePage key={current} path={current} wide={wide} watching={watching} onClose={wide ? undefined : closeOnPhone} />}
  </div>;
}

/** Saved this long after the last key, and at once when the note is left or the page hidden. */
const SAVE_AFTER_MS = 800;

function NotePage({ path, wide, watching, onClose }: { path: string; wide: boolean; watching: boolean; onClose?: ((this: void) => void) | undefined }) {
  const t = useT();
  const [file, setFile] = useState<NoteFile | null>(() => files.get(path) ?? null);
  const [failed, setFailed] = useState<string | null>(null);
  const [unread, setUnread] = useState(false);
  const [tries, setTries] = useState(0);
  const [title, setTitle] = useState(() => noteTitle(path));
  const [deleting, setDeleting] = useState(false);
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

  const loading = <PlaceTextLoading className="fork-note-editor" label={t("Reading notes…")} />;
  return <article className="fork-note" aria-label={title}>
    <header className="fork-note-top">
      {!wide && <button type="button" className="icon-button inbox-round" aria-label={t("Back|fork inbox")} title={t("Back|fork inbox")} onClick={() => { void flush(); (onClose ?? closeNote)(); }}><ArrowLeft aria-hidden="true" /></button>}
      <input ref={titleField} className="fork-note-title" value={title} aria-label={t("Note name")} readOnly={watching} dir="auto"
        onChange={(event) => setTitle(event.target.value)} onBlur={() => void rename()}
        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } else if (event.key === "Escape") { setTitle(noteTitle(where.current)); event.currentTarget.blur(); } }} />
      {!watching && <button type="button" className="icon-button inbox-round" aria-label={t("Delete note")} title={t("Delete note")} onClick={() => setDeleting(true)}><Trash2 aria-hidden="true" /></button>}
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
    {deleting && <ConfirmDialog title={t("Delete {name}?", { name: title })} body={t("Removes its file from the notes folder.")} confirmLabel={t("Delete note")}
      onClose={() => setDeleting(false)} onConfirm={async () => {
        pending.current = null; clearTimeout(timer.current);
        const was = where.current;
        await deleteNote(was);
        // nor a save that failed meanwhile
        pending.current = null;
        files.delete(was);
        if (notes !== null) setNotes(notes.filter((note) => note.path !== was));
        setDeleting(false);
        if (!wide) (onClose ?? closeNote)(); else { open = null; emit(); }
      }} />}
  </article>;
}
