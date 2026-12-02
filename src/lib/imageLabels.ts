import { imageMentions } from "./chatImages.ts";
import { followMention, mentionWhole, type PlacedMention, type TextEdit } from "./compose.ts";

/** Never localized: it is the box's own text, which goes out as the image's path. */
export const imageLabel = (n: number): string => `[Image #${n}]`;

/** An upload's file name (server/paste.ts: `<name>-<YYYYMMDD>-<HHMMSS>-<8 hex>.<ext>`): another image path stays the user's text. */
const UPLOAD = /[\\/][^\s\\/]*-\d{8}-\d{6}-[0-9a-f]{8}\.(?:png|jpe?g|gif|webp)$/i;
/** the box texts whose labels an undo back to them brings back */
const KEPT = 100;

/** Whether the box shows the uploaded file at `path` as a label: another file goes in as its path. */
export function labelsUpload(machineId: string, path: string): boolean {
  return UPLOAD.test(path) && imageMentions(machineId, `@${path}`).length === 1;
}

/** How the box went from one text to the next: the edit it made, read from its selection, or an undo or redo. */
export interface BoxEdit { readonly edit?: TextEdit; readonly undo?: boolean }

/** Whether `edit` turns `before` into `after`. */
function turns(before: string, after: string, { start, removed, inserted }: TextEdit): boolean {
  return after.length - before.length === inserted - removed && before.slice(0, start) === after.slice(0, start)
    && before.slice(start + removed) === after.slice(start + inserted);
}

/** A label in the box and the image it stands for. */
interface Label extends PlacedMention { readonly path: string }

/**
 * The edit that turned `before` into `after`, by the text both keep at each end. A text only put in or
 * only taken out could have been at several places: it is read at the last one that cuts none of the
 * `labels` in `before`, so taking out the first of `[Image #1] [Image #2] ` takes out its label, not the
 * end of one and the start of the next.
 */
function changed(before: string, after: string, labels: readonly Label[]): TextEdit {
  const most = Math.min(before.length, after.length);
  let start = 0;
  while (start < most && before[start] === after[start]) start++;
  let kept = 0;
  while (kept < most - start && before[before.length - 1 - kept] === after[after.length - 1 - kept]) kept++;
  const removed = before.length - start - kept, inserted = after.length - start - kept;
  const moved = removed === 0 ? after : inserted === 0 ? before : null;
  const size = removed + inserted;
  const cuts = (at: number): boolean => labels.some((label) => removed === 0 ? label.start < at && at < label.end
    : at < label.end && at + removed > label.start && !(at <= label.start && at + removed >= label.end));
  for (let at = start; moved !== null; at--) {
    if (!cuts(at)) return { start: at, removed, inserted };
    if (at === 0 || moved[at - 1] !== moved[at - 1 + size]) break;
  }
  return { start, removed, inserted };
}

/**
 * The images of one message box's draft as `[Image #n]` labels, as Claude Code's prompt labels a pasted
 * image. The saved draft keeps each upload's `@path` (lib/composerDraft.ts), so a reload, another tab, a
 * queued or held send and the agent read exactly what they read before; only the box shows the label.
 * A label stands for its image only where the box put it, followed through the user's edits: one typed by
 * hand, or one left after its image was deleted, is text. An image keeps its number while the box is open.
 */
export class ImageLabels {
  /** each image's number */
  private readonly numbers = new Map<string, number>();
  /** the labels of each box text shown lately */
  private readonly shown = new Map<string, readonly Label[]>();
  /** the labels each box text last showed images with, which an undo back to that text brings back, though it was typed again as text since */
  private readonly undone = new Map<string, readonly Label[]>();
  /** the box text an image's label was just put in, which the box writes next */
  private placed: string | null = null;

  constructor(private readonly machineId: string) {}

  /** The box's text for the saved draft: each upload's path as its label, a new one numbered as the sent message numbers it. */
  box(saved: string): string {
    const found = imageMentions(this.machineId, saved);
    const taken = new Set(found.flatMap(({ path }) => this.numbers.get(path) ?? []));
    const labels: Label[] = [];
    let box = "", from = 0;
    for (const { start, end, path, n: order } of found) {
      if (!UPLOAD.test(path)) continue;
      let n = this.numbers.get(path);
      if (n === undefined) {
        n = taken.has(order) ? Math.max(...taken) + 1 : order;
        this.numbers.set(path, n);
        taken.add(n);
      }
      box += saved.slice(from, start);
      const bare = imageLabel(n);
      labels.push({ start: box.length, end: box.length + bare.length, bare, lead: false, trail: false, path });
      box += bare;
      from = end;
    }
    box += saved.slice(from);
    this.remember(box, labels);
    return box;
  }

  /**
   * The saved draft for the box's `box`, edited from `from`: each label still standing for its image as that
   * image's path. `how`: the edit the box made, read from its selection, or an undo or redo. Only an undo
   * brings back the labels a text had before: the same text typed again keeps them text.
   */
  draft(box: string, from?: string, how: BoxEdit = {}): string {
    const known = from === undefined || box === from || how.undo === true || box === this.placed;
    if (box === this.placed) this.placed = null;
    const labels = (how.undo === true ? this.undone.get(box) : undefined) ?? (known ? this.shown.get(box) : undefined) ?? this.follow(box, from, how.edit);
    let saved = "", at = 0;
    for (const { start, end, path } of labels) {
      saved += `${box.slice(at, start)}@${path}`;
      at = end;
    }
    return saved + box.slice(at);
  }

  /** The number for an image put in the saved draft `saved`: after the images in it, so the sent message numbers it the same when it goes last. */
  next(saved: string): number {
    const paths = new Set(imageMentions(this.machineId, saved).map(({ path }) => path));
    return Math.max(paths.size, ...[...paths].map((path) => this.numbers.get(path) ?? 0)) + 1;
  }

  /** The box's edit from `from` to `box` that put the label `label` in for the image at `path`, numbered `n`. */
  place(from: string, box: string, label: PlacedMention, path: string, n: number): void {
    this.numbers.set(path, n);
    const labels = [...this.follow(box, from), { ...label, path }].sort((a, b) => a.start - b.start);
    this.remember(box, labels);
    this.placed = box;
  }

  /** Its label, typed again or brought back by an undo, is text from now on. */
  forget(path: string): void {
    this.numbers.delete(path);
    for (const texts of [this.shown, this.undone]) for (const [box, labels] of texts) texts.set(box, labels.filter((label) => label.path !== path));
  }

  /** Forgets every image the saved draft `saved` no longer holds (a send, or a draft replaced from elsewhere). */
  keepOnly(saved: string): void {
    const kept = new Set(imageMentions(this.machineId, saved).map(({ path }) => path));
    for (const path of [...this.numbers.keys()]) if (!kept.has(path)) this.forget(path);
  }

  private follow(box: string, from: string | undefined, made?: TextEdit): readonly Label[] {
    const before = from === undefined ? undefined : this.shown.get(from);
    if (from === undefined || before === undefined) return [];
    const edit = made !== undefined && turns(from, box, made) ? made : changed(from, box, before);
    const labels = before.flatMap((label) => {
      const moved = followMention(label, edit);
      return moved !== null && mentionWhole(box, moved) ? [{ ...moved, path: label.path }] : [];
    });
    this.remember(box, labels);
    return labels;
  }

  private remember(box: string, labels: readonly Label[]): void {
    for (const texts of labels.length > 0 ? [this.shown, this.undone] : [this.shown]) {
      texts.delete(box);
      texts.set(box, labels);
      if (texts.size > KEPT) texts.delete(texts.keys().next().value!);
    }
  }
}
