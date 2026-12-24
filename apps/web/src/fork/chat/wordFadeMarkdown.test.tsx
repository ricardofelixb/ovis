import { afterAll, beforeAll, describe, expect, it, spyOn } from "bun:test";
import { StrictMode, type ComponentProps, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { ConversationPart } from "../../../../../packages/protocol/protocol.ts";
import { Turn } from "../../components/ChatTurn.tsx";
import { InlineImagesContext, InlineMarkdown, Markdown } from "../../components/Markdown.tsx";
import { CollieNamesContext, WorktreeWords } from "../../lib/collieWords.ts";
import { OpenFileContext } from "../../lib/filePaths.ts";
import { openPage, type Page } from "../../lib/page.fixture.ts";
import { SettingsProvider } from "../../lib/settings.ts";
import { FadeBlock, FadePart, MarkdownTextContext, useFadePiece, WordFade } from "./wordFade.ts";

// bun's navigator has no languages; the i18n under the code block's copy button reads them
const saved = Object.getOwnPropertyDescriptor(navigator, "languages");
beforeAll(() => Object.defineProperty(navigator, "languages", { configurable: true, value: ["en"] }));
afterAll(() => { if (saved) Object.defineProperty(navigator, "languages", saved); else Reflect.deleteProperty(navigator, "languages"); });

const say = (text: string): ConversationPart => ({ kind: "text", text });

function reply(parts: ConversationPart[], props: Partial<ComponentProps<typeof Turn>> = {}): ReactNode {
  return <SettingsProvider><OpenFileContext.Provider value={() => {}}>
    <Turn paneId="test" turn={{ role: "assistant", ts: null, parts }} rowKey="answer"
      live={false} waiting={false} showThinking={false} arrived animateReplyWords {...props} />
  </OpenFileContext.Provider></SettingsProvider>;
}

/** The fades of a reply that arrives whole, in the order the page shows them, each with the element it sits on. */
function fades(text: string, props?: Partial<ComponentProps<typeof Turn>>): { tag: string; container: boolean; delay: number }[] {
  const html = renderToStaticMarkup(reply([say(text)], props));
  return [...html.matchAll(/<(\w+)[^>]*data-fork-fade="(\w*)"[^>]*animation-delay:(-?\d+)ms/g)]
    .map((match) => ({ tag: match[1]!, container: match[2] === "container", delay: Number(match[3]) }));
}

const LEAF = "[data-fork-fade]:not([data-fork-fade='container'])";

/**
 * When each character of the reply starts to fade, on the test's clock: an animation runs from the moment its element
 * is mounted, so one mounted again counts from then. null: drawn as it is, with no fade.
 */
function reader(page: Page, clock: () => number) {
  const born = new Map<Element, number>();
  return (): { char: string; start: number | null }[] => {
    for (const element of page.container.querySelectorAll("[data-fork-fade]")) if (!born.has(element)) born.set(element, clock());
    return [...page.container.querySelectorAll(".chat-turn-agent > .markdown")].flatMap((root) => {
      const chars: { char: string; start: number | null }[] = [];
      const walk = (node: Node): void => {
        if (node.nodeType !== 3) { node.childNodes.forEach(walk); return; }
        const piece = node.parentElement!.closest(LEAF);
        const delay = /(-?\d+)ms/.exec(piece?.getAttribute("style") ?? "")?.[1];
        for (const char of node.textContent!.replace(/\s/g, "")) chars.push({ char, start: piece === null ? null : born.get(piece)! + Number(delay) });
      };
      walk(root as unknown as Node);
      return chars;
    });
  };
}

const rising = (values: readonly number[]): void => expect(values).toEqual([...values].sort((a, b) => a - b));

it("a bullet, inline code and a code block fade in their turn after the words before them", () => {
  const shown = fades("Some words first.\n\n- item with `code`\n\n```ts\nconst x = 1;\n```\n\nAfter.");
  const delays = shown.map((piece) => piece.delay);
  expect(delays).toEqual([...delays].sort((a, b) => a - b));
  expect(shown.map((piece) => piece.tag)).toEqual(["span", "span", "span", "li", "span", "span", "span", "div", "span"]);
  expect(shown.map((piece) => piece.container)).toEqual([false, false, false, true, false, false, false, false, false]);
});

it.each([
  ["bold text", "Before **bold words** after."],
  ["nested emphasis", "Before **bold with *italic words* inside** after."],
  ["a link label", "Before [linked words](https://example.com) after."],
  ["a hard line break", "First line.  \nSecond line."],
  ["a list", "- First item\n- Second item"],
  ["a rule between paragraphs", "Before the rule.\n\n---\n\nAfter the rule."],
  ["a multilevel list", "- First item\n  - Nested **bold** item\n- Last item"],
  ["a quote", "> First **bold** line.\n> Second line."],
  ["a table", "| First | Second |\n| --- | --- |\n| **Bold** | Last |"],
  ["a heading and CJK prose", "## Heading\n\n先に **太字** を表示します。"],
])("reveals %s in reading order", (_label, text) => {
  const delays = fades(text).map((piece) => piece.delay);
  expect(delays.length).toBeGreaterThan(2);
  expect(delays).toEqual([...delays].sort((a, b) => a - b));
});

it("keeps a bold word's node and delay when its closing marks stream in", async () => {
  const page = openPage();
  try {
    const render = (text: string) => page.render(<SettingsProvider>
      <Turn paneId="test" turn={{ role: "assistant", ts: null, parts: [{ kind: "text", text }] }} rowKey="answer"
        live waiting={false} showThinking={false} arrived animateReplyWords />
    </SettingsProvider>);
    await render("Before **bold");
    const bold = page.one("strong [data-fork-fade]");
    const delay = bold.getAttribute("style");
    await render("Before **bold words** after.");
    expect(page.container.querySelector("strong [data-fork-fade]")).toBe(bold);
    expect(bold.getAttribute("style")).toBe(delay);
    expect(page.one(".markdown").textContent).toBe("Before bold words after.");
  } finally { await page.close(); }
});

it("keeps a period after bold text from taking the next word's fade", async () => {
  const page = openPage();
  try {
    await page.render(<SettingsProvider>
      <Turn paneId="test" turn={{ role: "assistant", ts: null, parts: [{ kind: "text", text: "Before **bold words**. After." }] }} rowKey="answer"
        live={false} waiting={false} showThinking={false} arrived animateReplyWords />
    </SettingsProvider>);
    const words = [...page.container.querySelectorAll("[data-fork-fade]")];
    expect(words.map((word) => word.textContent?.trim())).toEqual(["Before", "bold", "words", ".", "After."]);
    expect(words.map((word) => word.getAttribute("style")?.match(/\d+ms/)?.[0])).toEqual(["0ms", "60ms", "120ms", "120ms", "180ms"]);
  } finally { await page.close(); }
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

it.each([
  ["a list", "Before.\n\n- First item\n  - Nested item\n- Last item", 3],
  ["a quote holding a list", "Before.\n\n> Quoted words.\n>\n> - Item words", 2],
  ["an alert", "Before.\n\n> [!NOTE]\n> Alert words.", 1],
  ["a table", "Before.\n\n| First | Second |\n| --- | --- |\n| Third | Last |", 1],
])("reveals %s with its first word, and fades no word twice", async (_label, text, containers) => {
  const page = openPage();
  try {
    await page.render(reply([say(text)]));
    const boxes = [...page.container.querySelectorAll("[data-fork-fade='container']")];
    expect(boxes).toHaveLength(containers);
    // a frame takes no turn of its own: it shows as its first word starts, after every word ahead of it
    for (const box of boxes) expect(box.getAttribute("style")).toBe(box.querySelector(LEAF)!.getAttribute("style"));
    const words = [...page.container.querySelectorAll(LEAF)];
    expect(words.filter((word) => word.parentElement!.closest(LEAF) !== null)).toEqual([]);
    const delays = words.map((word) => Number(/(\d+)ms/.exec(word.getAttribute("style")!)![1]));
    rising(delays);
    expect(new Set(delays).size).toBe(delays.length);
  } finally { await page.close(); }
});

describe("chips and other pieces fade in their turn", () => {
  const skills = (text: string) => text.split(/(\/tidy)/).filter((piece) => piece !== "").map((piece) => piece === "/tidy" ? { raw: piece, name: "tidy" } : piece);
  it.each([
    ["a file path", "Open src/lib/a.ts now.", ".markdown-file"],
    ["a skill", "Run /tidy now.", ".markdown-skill"],
    ["a bare link", "See https://github.com/acme/app/pull/12 now.", ".is-chip"],
    ["a display formula", "Before.\n\n$$\nx^2\n$$\n\nAfter.", ".markdown-math-source, .markdown-math-display"],
    ["a formula in a fence", "Before.\n\n```math\nx^2\n```\n\nAfter.", ".markdown-code, .markdown-math-display"],
    ["a visualization", `Before.\n\n\uE200visualize\uE202${JSON.stringify({ path: "/tmp/plot.html" })}\uE201\n\nAfter.`, ".markdown-visualization"],
  ])("%s", async (_label, text, selector) => {
    const page = openPage();
    // Rendering KaTeX can take part of an interval. Compare the schedule against a fixed clock.
    const clock = spyOn(performance, "now").mockReturnValue(10_000);
    try {
      await page.render(reply([say(text)], { skills }));
      const pieces = [...page.container.querySelectorAll(LEAF)];
      expect(pieces.map((piece) => piece.getAttribute("style")?.match(/\d+ms/)?.[0])).toEqual(pieces.map((_, index) => `${index * 60}ms`));
      expect(page.one(selector).closest(LEAF)).toBe(pieces[pieces.length - 2]!);
      expect(pieces.filter((piece) => piece.parentElement!.closest(LEAF) !== null)).toEqual([]);
    } finally { clock.mockRestore(); await page.close(); }
  });

  it("a worktree's name in text, code and bold", async () => {
    const page = openPage();
    try {
      const names = { words: new WorktreeWords(new Map([["fix-login", "w1"]])), beside: false, shown: null, open: () => {} };
      await page.render(<CollieNamesContext.Provider value={names}>{reply([say("In fix-login and `fix-login` and **fix-login** too.")])}</CollieNamesContext.Provider>);
      const pieces = [...page.container.querySelectorAll(LEAF)];
      expect(pieces.map((piece) => piece.textContent?.trim())).toEqual(["In", "fix-login", "and", "fix-login", "and", "fix-login", "too."]);
      expect(pieces.map((piece) => piece.getAttribute("style")?.match(/\d+ms/)?.[0])).toEqual(pieces.map((_, index) => `${index * 60}ms`));
      expect(page.container.querySelectorAll(`:is(${LEAF}) .worktree-name`)).toHaveLength(3);
    } finally { await page.close(); }
  });

  it("an image's chip", () => {
    const mention = { start: 4, end: 10, path: "/a.png", n: 1 };
    const images = { text: "See @a.png now.", source: "See @@ now.", open: () => {}, token: () => "@@", restore: (text: string) => text,
      split: (text: string) => text.split(/(@@)/).map((piece) => piece === "@@" ? mention : piece) };
    const fade = new WordFade();
    fade.update(0, 3, true, false, 0);
    const html = renderToStaticMarkup(<SettingsProvider><InlineImagesContext.Provider value={images}><MarkdownTextContext.Provider value={fade}>
      <Markdown fadePart={0}>{images.text}</Markdown>
    </MarkdownTextContext.Provider></InlineImagesContext.Provider></SettingsProvider>);
    expect([...html.matchAll(/animation-delay:(\d+)ms/g)].map((match) => Number(match[1]))).toEqual([0, 60, 120]);
    expect(html).toMatch(/animation-delay:60ms[^>]*><button[^>]*markdown-image-chip/);
  });

  it("an image drawn as its text fades word by word, not twice", () => {
    expect(fades("See ![the plot](plot.png) now.").map((piece) => piece.delay)).toEqual([0, 60, 60, 120, 180]);
  });

  it("a link's icon and first word share one turn", async () => {
    const page = openPage();
    try {
      await page.render(reply([say("See [linked words](https://example.com) now.")]));
      const read = reader(page, () => 0)();
      expect([...new Set(read.map((one) => one.start))]).toEqual([0, 60, 120, 180]);
      expect(read.slice(3, 9).map((one) => one.start)).toEqual([60, 60, 60, 60, 60, 60]);
      expect(page.one(".markdown-link-icon").closest(LEAF)!.getAttribute("style")).toContain("60ms");
    } finally { await page.close(); }
  });

  it("text drawn outside a reply's own parts stays as it was", () => {
    const plain = renderToStaticMarkup(<SettingsProvider><InlineMarkdown>{"some **bold** `code`"}</InlineMarkdown></SettingsProvider>);
    const fade = new WordFade();
    fade.update(0, 3, true, false, 0);
    const inTurn = renderToStaticMarkup(<SettingsProvider><MarkdownTextContext.Provider value={fade}><InlineMarkdown>{"some **bold** `code`"}</InlineMarkdown></MarkdownTextContext.Provider></SettingsProvider>);
    expect(inTurn).toBe(plain);
    expect(plain).not.toContain("data-fork-fade");
  });
});

describe("a reply drawn again as it streams", () => {
  const streaming = { live: true };
  const steps: [string, string, string, string, Partial<ComponentProps<typeof Turn>>, Partial<ComponentProps<typeof Turn>>][] = [
    ["a link closes", "see [the docs](https://ex", "see [the docs](https://example.com) now ok", "nowok", streaming, streaming],
    ["a file path completes", "open src/a", "open src/a/b.ts now please", "nowplease", streaming, streaming],
    ["a file path in parentheses completes", "open (src/a", "open (src/a/b.ts) now please", "nowplease", streaming, streaming],
    ["a file path after an equals sign completes", "with in=src/a", "with in=src/a/b.ts now please", "nowplease", streaming, streaming],
    ["a link in parentheses closes", "see ([the docs](https://ex", "see ([the docs](https://example.com)) now ok", "nowok", streaming, streaming],
    ["a reference definition ends the split", "# Title\nIntro words\n- item one\n\nSecond block", "# Title\nIntro words\n- item one\n\nSecond block goes on\n\n[d]: https://example.com", "goeson[d]:https://example.com", streaming, streaming],
    ["an answer ends a wait", "# Title\nIntro words\n- item one\n\nSecond block", "# Title\nIntro words\n- item one\n\nSecond block goes on", "goeson", { live: true, waiting: true }, streaming],
    ["the reply ends", "First words\n\nSecond", "First words\n\nSecond block ends.", "blockends.", streaming, {}],
  ];
  for (const [when, wait] of [["while its words still fade", 30], ["after they faded", 5_000]] as const) {
    it.each(steps)(`%s, ${when}`, async (label, before, after, fresh, first, then) => {
      const page = openPage();
      let now = 10_000;
      const clock = spyOn(performance, "now").mockImplementation(() => now);
      try {
        const read = reader(page, () => now);
        await page.render(reply([say(before)], first));
        const old = read();
        await page.render(reply([say(before)], first));
        now += wait;
        await page.render(reply([say(after)], then));
        const shown = read();
        const text = (chars: typeof shown) => chars.map((one) => one.char).join("");
        expect(text(shown).startsWith(text(old))).toBe(true);
        // what was on the page keeps its fade, or is drawn as it is once that has played
        shown.slice(0, old.length).forEach((one, index) => {
          if (wait > 1_000 && one.start === null) return;
          expect({ label, ...one }).toEqual({ label, ...old[index]! });
        });
        expect(text(shown).endsWith(fresh)).toBe(true);
        const added = shown.slice(-fresh.length).map((one) => one.start);
        expect(added).not.toContain(null);
        rising([...old.map((one) => one.start!), ...added as number[]]);
        expect(Math.min(...added as number[])).toBeGreaterThanOrEqual(now);
      } finally { clock.mockRestore(); await page.close(); }
    });
  }

  it("a paragraph becomes a table, whose next row still fades", async () => {
    const page = openPage();
    let now = 10_000;
    const clock = spyOn(performance, "now").mockImplementation(() => now);
    try {
      const read = reader(page, () => now);
      const table = "| One | Two |\n| --- | --- |";
      for (const text of ["| One | Two |", table]) {
        await page.render(reply([say(text)], streaming));
        now += 5_000;
      }
      await page.render(reply([say(`${table}\n| three | four |`)], streaming));
      const starts = read().map((one) => one.start);
      expect(starts.slice(0, 6)).toEqual([null, null, null, null, null, null]);
      // after the cells come the labels of the table's copy buttons
      expect([...new Set(starts.slice(6, 15))]).toEqual([now, now + 60]);
    } finally { clock.mockRestore(); await page.close(); }
  });

  it("a quote that becomes an alert shows no later than the words after it", async () => {
    const page = openPage();
    let now = 10_000;
    const clock = spyOn(performance, "now").mockImplementation(() => now);
    try {
      await page.render(reply([say("Read these words first.\n\n> [!NOT")], streaming));
      expect(page.one("blockquote").getAttribute("style")).toContain("240ms");
      now += 1_000;
      await page.render(reply([say("Read these words first.\n\n> [!NOTE]\n> This matters.\n\nNext steps.")], streaming));
      expect(page.one(".markdown-alert").hasAttribute("data-fork-fade")).toBe(false);
      const added = [...page.container.querySelectorAll(LEAF)].filter((word) => /matters|Next|steps/.test(word.textContent!));
      expect(added.map((word) => word.getAttribute("style")?.match(/-?\d+ms/)?.[0])).toEqual(["0ms", "60ms", "120ms"]);
    } finally { clock.mockRestore(); await page.close(); }
  });

  it.each([
    ["a raw address becomes a link's", ["を[文書](https://example.co", "を[文書](https://example.com)で表示"]],
    ["a lone bullet joins the list above it", ["- one two three four\n-", "- one two three four\n- five six\n\n1. next words"]],
    ["a lone bullet's paragraph becomes the next one", ["- one two three four\n-", "- one two three four\n- five six\n\nNext words"]],
    ["a lone bullet joins the list, and a block follows later", ["- one two three four\n-", "- one two three four\n- five", "- one two three four\n- five six\n\n1. next words"]],
  ])("%s: the words stay in order while they fade", async (_, texts) => {
    const page = openPage();
    let now = 10_000;
    const clock = spyOn(performance, "now").mockImplementation(() => now);
    try {
      const read = reader(page, () => now);
      for (const text of texts) {
        now += 40;
        await page.render(reply([say(text)], streaming));
        const starts = read().map((one) => one.start);
        expect(starts).not.toContain(null);
        rising(starts as number[]);
      }
    } finally { clock.mockRestore(); await page.close(); }
  });

  it("a chart in place of its source goes on with the fade", async () => {
    const Piece = ({ as: Tag }: { as: "pre" | "figure" }) => <Tag {...useFadePiece("leaf", Tag)} />;
    const page = openPage();
    let now = 10_000;
    const clock = spyOn(performance, "now").mockImplementation(() => now);
    try {
      const fade = new WordFade();
      fade.update(0, 1, true, false, now);
      const render = (tag: "pre" | "figure") => page.render(<MarkdownTextContext.Provider value={fade}><FadePart part={0}><FadeBlock block={0}><Piece as={tag} /></FadeBlock></FadePart></MarkdownTextContext.Provider>);
      await render("pre");
      expect(page.one("pre").getAttribute("style")).toContain("0ms");
      fade.commit();
      now += 100;
      await render("figure");
      expect(page.one("figure").getAttribute("style")).toContain("-100ms");
      now += 300;
      await render("pre");
      expect(page.one("pre").hasAttribute("data-fork-fade")).toBe(false);
    } finally { clock.mockRestore(); await page.close(); }
  });

  it("StrictMode's second render gives each word the same fade", async () => {
    const text = "First **bold** words.\n\n- item with `code`\n- [the docs](https://example.com)";
    const run = async (strict: boolean) => {
      const page = openPage();
      const clock = spyOn(performance, "now").mockReturnValue(10_000);
      try {
        const read = reader(page, () => 10_000);
        const render = (words: string) => page.render(strict ? <StrictMode>{reply([say(words)], streaming)}</StrictMode> : reply([say(words)], streaming));
        await render(text);
        await render(`${text}\n- and more`);
        return read();
      } finally { clock.mockRestore(); await page.close(); }
    };
    const strict = await run(true);
    expect(strict).toEqual(await run(false));
    rising(strict.map((one) => one.start!));
  });
});

describe("what a reply does not draw takes no turn", () => {
  const thought = "word ".repeat(40);
  const update: ConversationPart = { kind: "text", text: thought, phase: "commentary" };
  it.each([
    ["hidden thinking", { kind: "thinking", text: thought } as ConversationPart, {}],
    ["shown thinking", { kind: "thinking", text: thought } as ConversationPart, { showThinking: true, expandThinking: true }],
    ["folded updates", update, { foldWork: true, foldUpdates: true }],
  ])("%s", async (_label, part, props) => {
    const page = openPage();
    let now = 10_000;
    const clock = spyOn(performance, "now").mockImplementation(() => now);
    try {
      const read = reader(page, () => now);
      await page.render(reply([part], { live: true, ...props }));
      now += 30;
      await page.render(reply([part, say("Three visible words")], { live: true, ...props }));
      expect([...new Set(read().map((one) => one.start))]).toEqual([now, now + 60, now + 120]);
      expect(page.container.querySelector(".work-block [data-fork-fade]")).toBeNull();
    } finally { clock.mockRestore(); await page.close(); }
  });
});
