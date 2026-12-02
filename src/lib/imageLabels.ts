import { imageMentions } from "./chatImages.ts";

/**
 * The images a message box's draft holds, by the number its `[Image #n]` label shows, as Claude Code's
 * prompt labels a pasted image. The saved draft keeps each upload's `@path` (lib/composerDraft.ts), so
 * a reload, another tab, a queued or held send and the agent all read exactly what they read before;
 * only the box shows the label in its place.
 */
export type DraftImages = Map<number, string>;

/** Never localized: it is the draft's own text, which the box expands back to the path. */
export const imageLabel = (n: number): string => `[Image #${n}]`;

/** An upload's file name (server/paste.ts: `<name>-<YYYYMMDD>-<HHMMSS>-<8 hex>.<ext>`): another image path stays the user's text. */
const UPLOAD = /[\\/][^\s\\/]*-\d{8}-\d{6}-[0-9a-f]{8}\.(?:png|jpe?g|gif|webp)$/i;
/** a whole label, between spaces, as a path is a mention only between spaces */
const LABEL = /(^|\s)\[Image #([1-9]\d*)\](?=\s|$)/g;

/** The number for the draft's next image: past every held one and every label typed by hand. Labels stay stable: none is renumbered. */
export function nextImageNumber(held: DraftImages, text: string): number {
  let last = Math.max(0, ...held.keys());
  for (const match of text.matchAll(LABEL)) last = Math.max(last, Number(match[2]));
  return last + 1;
}

/** The box's text for the saved draft `text`: each upload's `@path` as its label, an upload `held` lacks numbered next. */
export function labelImages(machineId: string, text: string, held: DraftImages): string {
  const numbers = new Map([...held].map(([n, path]) => [path, n]));
  let box = "", from = 0;
  for (const { start, end, path } of imageMentions(machineId, text)) {
    if (!UPLOAD.test(path)) continue;
    let n = numbers.get(path);
    if (n === undefined) {
      n = nextImageNumber(held, text);
      held.set(n, path);
      numbers.set(path, n);
    }
    box += text.slice(from, start) + imageLabel(n);
    from = end;
  }
  return box + text.slice(from);
}

/** The saved draft for the box's `text`: each label `held` names goes back to its `@path`; an edited one, or one it does not hold, stays text. */
export function expandImageLabels(text: string, held: DraftImages): string {
  if (held.size === 0) return text;
  return text.replace(LABEL, (whole: string, lead: string, n: string) => {
    const path = held.get(Number(n));
    return path === undefined ? whole : `${lead}@${path}`;
  });
}
