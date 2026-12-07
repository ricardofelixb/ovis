import { afterAll, beforeAll, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import { Turn } from "../../components/ChatTurn.tsx";
import { Markdown } from "../../components/Markdown.tsx";
import { openPage } from "../../lib/page.fixture.ts";
import { SettingsProvider } from "../../lib/settings.ts";
import { MarkdownTextContext, turnWords, WordFade } from "./wordFade.ts";

// bun's navigator has no languages; the i18n under the code block's copy button reads them
const saved = Object.getOwnPropertyDescriptor(navigator, "languages");
beforeAll(() => Object.defineProperty(navigator, "languages", { configurable: true, value: ["en"] }));
afterAll(() => { if (saved) Object.defineProperty(navigator, "languages", saved); else Reflect.deleteProperty(navigator, "languages"); });

/** The delays in the order the page shows them, each with the element it sits on. */
function fades(text: string): { tag: string; delay: number }[] {
  const fade = new WordFade();
  const words = turnWords({ role: "assistant", parts: [{ kind: "text", text }] } as never);
  fade.update(0, words, true, false, 0);
  const draw = { text: (run: string, place: string) => fade.text(run, place), piece: (place: string) => fade.piece(place) };
  const html = renderToStaticMarkup(<SettingsProvider><MarkdownTextContext.Provider value={draw}><Markdown>{text}</Markdown></MarkdownTextContext.Provider></SettingsProvider>);
  return [...html.matchAll(/<(\w+)[^>]*data-fork-fade=""[^>]*animation-delay:(\d+)ms/g)].map((match) => ({ tag: match[1]!, delay: Number(match[2]) }));
}

it("a bullet, inline code and a code block fade in their turn after the words before them", () => {
  const shown = fades("Some words first.\n\n- item with `code`\n\n```ts\nconst x = 1;\n```\n\nAfter.");
  const delays = shown.map((piece) => piece.delay);
  expect(delays).toEqual([...delays].sort((a, b) => a - b));
  expect(shown.map((piece) => piece.tag)).toEqual(["span", "span", "span", "li", "span", "span", "span", "div", "span"]);
});

it("staggers a reply that arrives whole, without fading the user's message", async () => {
  const page = openPage();
  try {
    const text = "First paragraph.\n\nSecond paragraph.";
    await page.render(<SettingsProvider>
      <Turn paneId="test" turn={{ role: "user", ts: null, parts: [{ kind: "text", text: "My question" }] }} rowKey="user"
        live={false} waiting={false} showThinking={false} animateReplyWords />
      <Turn paneId="test" turn={{ role: "assistant", ts: null, parts: [{ kind: "text", text, phase: "final_answer" }] }} rowKey="answer"
        live={false} waiting={false} showThinking={false} arrived animateReplyWords />
    </SettingsProvider>);
    const answer = page.one(".chat-turn-agent");
    expect(answer.hasAttribute("data-fresh")).toBe(false);
    const words = [...answer.querySelectorAll("[data-fork-fade]")];
    expect(words.map((word) => word.textContent)).toEqual(["First ", "paragraph.", "Second ", "paragraph."]);
    expect(words.map((word) => word.getAttribute("style")?.match(/\d+ms/)?.[0])).toEqual(["0ms", "60ms", "120ms", "180ms"]);
    expect(page.one(".chat-turn-user").querySelector("[data-fork-fade]")).toBeNull();
  } finally { await page.close(); }
});
