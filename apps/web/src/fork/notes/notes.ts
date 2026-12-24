import type { Note, NoteFile, NoteList } from "../../../../../packages/protocol/fork/notes.ts";
import { getJson, sendJson } from "../../lib/api.ts";
import { keptPlaceList } from "../navigation/placeList.ts";

const fileUrl = (path: string) => `/api/fork/notes/file?${new URLSearchParams({ path })}`;

export const listNotes = async (): Promise<Note[]> => (await getJson<NoteList>("/api/fork/notes", { cache: "no-store" })).notes;
export const readNote = (path: string): Promise<NoteFile> => getJson<NoteFile>(fileUrl(path), { cache: "no-store" });
export const newNote = async (): Promise<NoteFile> => (await sendJson("/api/fork/notes", "POST", {})).json() as Promise<NoteFile>;
/** keepalive lets the last save of a page being left still reach the server */
export const saveNote = async (path: string, text: string, keepalive = false): Promise<NoteFile> =>
  (await sendJson(fileUrl(path), "PUT", { text }, keepalive)).json() as Promise<NoteFile>;
export const renameNote = async (path: string, title: string): Promise<NoteFile> => (await sendJson(fileUrl(path), "PATCH", { title })).json() as Promise<NoteFile>;
export const deleteNote = async (path: string): Promise<void> => { await sendJson(fileUrl(path), "DELETE", {}); };

const isNote = (value: unknown): value is Note => {
  const note = value as Partial<Note> | null;
  return typeof note === "object" && note !== null && [note.path, note.title, note.folder, note.updated_at, note.text].every((field) => typeof field === "string");
};
const keptList = keptPlaceList<Note[]>("notes", (value) => Array.isArray(value) && value.every(isNote) ? value : null);
export const keptNotes = (): Note[] | null => keptList.read();
/** Names, folders and dates alone: what the notes say stays off the device. */
export const keepNotes = (notes: readonly Note[] | null): void => keptList.set(notes?.map((note) => ({ ...note, text: "" })) ?? null);

/** The notes every searched word is in: the title, its folder or its text. */
export function searchedNotes(notes: readonly Note[], query: string): Note[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...notes];
  return notes.filter((note) => {
    const haystack = `${note.folder}\n${note.title}\n${note.text}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}
