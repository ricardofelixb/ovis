import { expect, test } from "bun:test";

import { Turn } from "../../components/ChatTurn.tsx";
import { Markdown } from "../../components/Markdown.tsx";
import { openPage } from "../../lib/page.fixture.ts";
import { SettingsProvider } from "../../lib/settings.ts";

const marker = "[data-fork-reply-word]";

test("reply words keep their nodes and delay as text arrives and the reply settles", async () => {
  const page = openPage();
  try {
    const render = (text: string, streaming = true) => page.render(
      <SettingsProvider><Markdown streaming={streaming} animateWords>{text}</Markdown></SettingsProvider>,
    );
    await render("First wo");
    const partial = page.container.querySelectorAll(marker)[1];
    expect(partial?.getAttribute("style")).toContain("60ms");
    await render("First word then **bold text**.");
    const words = [...page.container.querySelectorAll(marker)];
    expect(words.map((word) => word.textContent)).toEqual(["First", "word", "then", "bold", "text", "."]);
    expect(words[1]).toBe(partial);
    expect(words[1]?.getAttribute("style")).toContain("60ms");
    expect(page.one(".markdown").hasAttribute("data-streaming")).toBe(false);
    await render("First word then **bold text**.", false);
    expect([...page.container.querySelectorAll(marker)]).toEqual(words);
    expect(page.one(".markdown").textContent).toBe("First word then bold text.");
  } finally { await page.close(); }
});

test("existing words and user bubbles do not animate", async () => {
  const page = openPage();
  try {
    const render = (text: string, animateWords: boolean) => page.render(<SettingsProvider>
      <Turn paneId="test" turn={{ role: "user", ts: null, parts: [{ kind: "text", text: "A sent message" }] }} rowKey="user"
        live={false} waiting={false} showThinking={false} animateReplyWords />
      <Markdown streaming seen animateWords={animateWords}>{text}</Markdown>
    </SettingsProvider>);
    await render("Read before.", false);
    expect(page.container.querySelector(marker)).toBeNull();
    await render("Read before.", true);
    expect(page.container.querySelector(marker)).toBeNull();
    await render("Read before. New words.", true);
    expect([...page.container.querySelectorAll(marker)].map((word) => word.textContent)).toEqual(["New", "words."]);
    expect(page.one(".chat-turn-user").querySelector(marker)).toBeNull();
  } finally { await page.close(); }
});
