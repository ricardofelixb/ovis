import type { BoxEdit } from "./imageLabels.ts";

/** The browser's undo or redo that made the box's input, if one did. */
export function undone(event: Event): BoxEdit["history"] {
  const type = "inputType" in event ? event.inputType : undefined;
  return type === "historyUndo" ? "undo" : type === "historyRedo" ? "redo" : undefined;
}

/** The textarea counts each CRLF as one character; upload places index the unmodified draft. */
export function draftOffset(text: string, offset: number): number {
  for (let cr = text.indexOf("\r\n"); cr !== -1 && cr < offset; cr = text.indexOf("\r\n", cr + 2)) offset++;
  return offset;
}

export function fieldOffset(text: string, offset: number): number {
  return text.slice(0, offset).replace(/\r\n/g, "\n").length;
}

export const fieldText = (draft: string): string => draft.replace(/\r\n?/g, "\n");
