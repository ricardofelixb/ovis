import { useEffect, type RefObject } from "react";

import { LAYOUT_SCROLL_END, LAYOUT_SCROLL_START } from "../../lib/layoutScroll.ts";

/** how long the view takes to catch up with the words that just arrived */
const GLIDE_MS = 320;

/** The content's current shift, in px, from a running glide (a new write adds to what is left of it). */
function leftOver(content: HTMLElement): number {
  const transform = getComputedStyle(content).transform;
  if (transform === "" || transform === "none") return 0;
  return new DOMMatrixReadOnly(transform).m42;
}

/**
 * Animated replies: the chat follows a streaming reply with a glide instead of a jump. The view
 * still lands on the end at once, as the layout needs, and the content is drawn shifted back by
 * what it just scrolled and eased to rest, so the eye sees one smooth scroll. Only writes the
 * layout makes while the agent works count, and one longer than the view (a chat being opened) is
 * left alone.
 */
export function useFollowGlide(scroller: RefObject<HTMLElement | null>, enabled: boolean, remount: unknown): void {
  useEffect(() => {
    const node = scroller.current;
    if (!enabled || node === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let before = 0;
    const start = (): void => { before = node.scrollTop; };
    const end = (): void => {
      const content = node.firstElementChild;
      const moved = node.scrollTop - before;
      if (!(content instanceof HTMLElement) || typeof content.animate !== "function") return;
      if (moved < 1 || moved > node.clientHeight) return;
      const from = leftOver(content) + moved;
      for (const running of content.getAnimations()) running.cancel();
      content.animate([{ transform: `translateY(${from}px)` }, { transform: "translateY(0)" }], { duration: GLIDE_MS, easing: "ease-out" });
    };
    node.addEventListener(LAYOUT_SCROLL_START, start);
    node.addEventListener(LAYOUT_SCROLL_END, end);
    return () => {
      node.removeEventListener(LAYOUT_SCROLL_START, start);
      node.removeEventListener(LAYOUT_SCROLL_END, end);
    };
  }, [scroller, enabled, remount]);
}
