import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { act } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { paneStorageId, type Machine } from "../../../shared/machines.ts";
import { VoiceRecordingPill, type Dictation, type DictationOptions } from "../../components/VoiceInput.tsx";
import { composerDraftKey, composerDrafts } from "../../lib/composerDraft.ts";
import type { Translate } from "../../lib/i18n.ts";
import { openPage, type Page } from "../../lib/page.fixture.ts";
import { SettingsProvider, type Settings } from "../../lib/settings.ts";
import type { ConversationPart } from "../../../shared/protocol.ts";
import { forkSpeakRepliesItem, replyToSpeak, talkTo, useSpeakReplies } from "./speakReplies.tsx";
import { useForkReadBack } from "./readBack.tsx";
import { stopSpeech } from "./speech.ts";
import { fakeBuffer, silentWav } from "./speech.fixture.ts";

const t = ((key: string) => key) as Translate;

describe("Speak replies menu item", () => {
  const settings = (readAloud: boolean, speakingAgents: string[] = [], speakEveryone = false, mutedAgents: string[] = []) => ({ readAloud, speakingAgents, speakEveryone, mutedAgents });

  it("is offered only while Read aloud is on", () => {
    expect(forkSpeakRepliesItem("pc:a", settings(false), () => {}, t)).toEqual([]);
    expect(forkSpeakRepliesItem("pc:a", settings(true), () => {}, t).map(({ label, icon }) => ({ label, icon }))).toEqual([{ label: "Speak replies", icon: Volume2 }]);
    expect(forkSpeakRepliesItem("pc:a", settings(true, ["pc:a"]), () => {}, t).map(({ label, icon }) => ({ label, icon }))).toEqual([{ label: "Stop speaking replies", icon: VolumeX }]);
  });

  it("switches the agent's own key, leaving the others", () => {
    const changes: ((current: Settings) => Partial<Settings>)[] = [];
    const update = (change: Partial<Settings> | ((current: Settings) => Partial<Settings>)) => { if (typeof change === "function") changes.push(change); };
    forkSpeakRepliesItem("pc:a", settings(true), update, t)[0]!.run();
    expect(changes[0]!({ speakingAgents: ["pc:b"] } as Settings)).toEqual({ speakingAgents: ["pc:b", "pc:a"] });
    forkSpeakRepliesItem("pc:a", settings(true, ["pc:a"]), update, t)[0]!.run();
    expect(changes[1]!({ speakingAgents: ["pc:a", "pc:b"] } as Settings)).toEqual({ speakingAgents: ["pc:b"] });
  });

  it("mutes just that agent while Speak everyone is on, keeping the agents switched on for when it is off", () => {
    const changes: ((current: Settings) => Partial<Settings>)[] = [];
    const update = (change: Partial<Settings> | ((current: Settings) => Partial<Settings>)) => { if (typeof change === "function") changes.push(change); };
    const item = (muted: string[]) => forkSpeakRepliesItem("pc:a", settings(true, ["pc:a"], true, muted), update, t)[0]!;
    expect([item([]), item(["pc:a"])].map(({ label, icon, checked }) => ({ label, icon, checked }))).toEqual([
      { label: "Mute replies", icon: VolumeX, checked: true }, { label: "Speak replies", icon: Volume2, checked: false }]);
    item([]).run();
    expect(changes[0]!({ speakingAgents: ["pc:a"], mutedAgents: ["pc:b"] } as Settings)).toEqual({ mutedAgents: ["pc:b", "pc:a"] });
    item(["pc:a"]).run();
    expect(changes[1]!({ speakingAgents: ["pc:a"], mutedAgents: ["pc:a"] } as Settings)).toEqual({ mutedAgents: [] });
  });
});

describe("the reply read aloud", () => {
  const text = (words: string): ConversationPart => ({ kind: "text", text: words });
  const failed = (words: string): ConversationPart => ({ kind: "text", text: words, failed: true });
  const tool = (): ConversationPart => ({ kind: "tool", name: "bash", summary: "ls", input: "ls", output: "" });
  const words = (...parts: ConversationPart[]) => replyToSpeak("p1", { role: "assistant", ts: "t1", parts })?.text;

  it("is only the turn's final message, after its last work", () => {
    expect(words(text("Checking the VPS."), tool(), text("Not there. Trying the other PCs."), tool(), text("Found it on omarchy."), text("It runs."))).toBe("Found it on omarchy.\n\nIt runs.");
  });

  it("is the whole answer of a turn that did no work", () => {
    expect(words(text("One."), text("Two."))).toBe("One.\n\nTwo.");
  });

  it("is the last prose of a turn that ends on work", () => {
    expect(words(text("First."), tool(), text("Last words."), tool())).toBe("Last words.");
  });

  it("leaves out a failed request before the final message", () => {
    expect(words(text("Working."), tool(), failed("Error: 529 overloaded"), text("Done."))).toBe("Done.");
  });

  it("is nothing for a turn that is only a failed request", () => {
    expect(replyToSpeak("p1", { role: "assistant", ts: "t1", parts: [failed("Error: 401 unauthorized")] })).toBeNull();
  });

  it("is nothing for a turn without prose", () => {
    expect(replyToSpeak("p1", { role: "assistant", ts: "t1", parts: [tool()] })).toBeNull();
  });
});

describe("agents that speak their replies", () => {
  class FakeAudioContext {
    state = "running";
    currentTime = 0;
    destination = {};
    async resume() { this.state = "running"; }
    async suspend() { this.state = "suspended"; }
    sampleRate = 24_000;
    createBuffer(channels: number, frames: number, rate: number) { return fakeBuffer(channels, frames, rate); }
    createBufferSource() { return { onended: null, connect() {}, start() {}, stop() {} }; }
  }
  const realFetch = globalThis.fetch;
  const realContext = (globalThis as { AudioContext?: unknown }).AudioContext;
  let page: Page;
  let read: string[];
  let spoken: string[];
  let speechRequested: ReturnType<typeof Promise.withResolvers<void>>;
  beforeAll(() => { Object.assign(globalThis, { AudioContext: FakeAudioContext }); });
  afterAll(() => { Object.assign(globalThis, { AudioContext: realContext }); });
  beforeEach(() => {
    stopSpeech();
    page = openPage();
    read = [];
    spoken = [];
    speechRequested = Promise.withResolvers<void>();
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/speech")) {
        spoken.push((JSON.parse(String(init?.body)) as { text: string }).text);
        speechRequested.resolve();
        return new Response(silentWav());
      }
      const paneId = new URL(url, "http://ovis").searchParams.get("pane_id")!;
      read.push(paneId);
      return Response.json({ source: "pi-transcript", turns: [
        { role: "user", ts: "2026-11-30T10:00:00Z", parts: [{ kind: "text", text: "Go" }] },
        { role: "assistant", ts: `2026-11-30T10:00:0${read.length}Z`, parts: [{ kind: "text", text: `Reply ${read.length} of ${paneId}.` }] },
      ] });
    }) as typeof fetch;
  });
  afterEach(async () => {
    stopSpeech();
    await page.close();
    globalThis.fetch = realFetch;
  });

  const machines = (statuses: Record<string, string>): Machine[] => [{ id: "pc", name: "pc", state: "connected", snapshot: {
    panes: Object.entries(statuses).map(([pane_id, agent_status]) => ({ pane_id, agent: "pi", agent_status, workspace_id: "w1" })),
    workspaces: [{ workspace_id: "w1", label: "ovis" }],
  } }] as unknown as Machine[];
  function Watcher({ at }: { at: Machine[] }) { useSpeakReplies(at); return null; }
  const show = (statuses: Record<string, string>) => page.render(<SettingsProvider><Watcher at={machines(statuses)} /></SettingsProvider>);

  it("speaks each finished turn of an agent switched on once, and nothing that was there on load", async () => {
    window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ readAloud: true, speakingAgents: ["pc:a"] }));
    await show({ a: "idle", b: "idle" });
    expect(read).toEqual([]);
    await show({ a: "working", b: "working" });
    await show({ a: "done", b: "done" });
    await speechRequested.promise;
    expect(read).toEqual(["a"]);
    expect(spoken).toEqual(["Hey, it's pi from ovis.", "Reply 1 of a."]);
    await show({ a: "done", b: "idle" });
    await show({ a: "idle", b: "idle" });
    expect(read).toEqual(["a"]);
  });

  it("speaks for nobody while Read aloud is off", async () => {
    window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ readAloud: false, speakingAgents: ["pc:a"] }));
    await show({ a: "working" });
    await show({ a: "idle" });
    expect(read).toEqual([]);
  });

  it("speaks for the agent talked to in talk mode while it is open, its own switch untouched", async () => {
    window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ readAloud: true, speakingAgents: [] }));
    talkTo("pc:t", { readAloud: true, speakingAgents: [], speakEveryone: false, mutedAgents: [] });
    await show({ t: "idle" });
    await show({ t: "working" });
    await show({ t: "done" });
    await speechRequested.promise;
    expect(spoken).toEqual(["Reply 1 of t."]);
    talkTo(null, { readAloud: true, speakingAgents: [], speakEveryone: false, mutedAgents: [] });
    await show({ t: "working" });
    await show({ t: "done" });
    expect(read).toEqual(["t"]);
    expect(JSON.parse(window.localStorage.getItem("ovis:fork-settings")!).speakingAgents).toEqual([]);
  });

  it("speaks for every agent but the muted ones while Speak everyone is on", async () => {
    window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ readAloud: true, speakEveryone: true, mutedAgents: ["pc:f"] }));
    await show({ e: "idle", f: "idle" });
    await show({ e: "working", f: "working" });
    await show({ e: "idle", f: "idle" });
    await speechRequested.promise;
    expect(read).toEqual(["e"]);
  });

  it("reads replies in the order their turns ended, however late a transcript comes", async () => {
    window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ readAloud: true, speakEveryone: true }));
    const late = Promise.withResolvers<void>(), fetchNow = globalThis.fetch;
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      if (String(input).includes("pane_id=g")) await late.promise;
      const response = await fetchNow(input, init);
      if (String(input).includes("pane_id=h")) late.resolve();
      return response;
    }) as typeof fetch;
    await show({ g: "idle", h: "idle" });
    await show({ g: "working", h: "working" });
    await show({ g: "idle", h: "working" });
    await show({ g: "idle", h: "idle" });
    await speechRequested.promise;
    expect(spoken).toEqual(["Hey, it's pi from ovis.", "Reply 2 of g."]);
  });

  it("reads back only the reply to an accepted message holding text the composer's mic wrote, once", async () => {
    window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ readAloud: true, readBackDictation: true }));
    const key = composerDraftKey(paneStorageId("pc", "c"));
    let dictate: DictationOptions["write"] = () => {};
    let composer: Dictation | undefined;
    const fakeDictation = (options: DictationOptions) => { dictate = options.write; return { voice: { state: "idle" }, forget() {} } as unknown as Dictation; };
    const options: DictationOptions = { mode: "chat", connected: true, polish: false, box: { current: null }, onNote() {}, read: () => composerDrafts.read(key).text, write: (value) => composerDrafts.set(key, value, "box") };
    function Mic() { composer = useForkReadBack(fakeDictation, options, "pc", "c"); return null; }
    const view = (statuses: Record<string, string>) => page.render(<SettingsProvider><Mic /><Watcher at={machines(statuses)} /></SettingsProvider>);
    // as Composer's send: the claim, then the agent's answer settles the draft, or refuses it
    const send = (text: string, accepted: boolean) => {
      composerDrafts.set(key, text, "box");
      expect(composerDrafts.claim(key, text)).toBe(true);
      const id = composerDrafts.sendOf(key);
      composer!.forget();
      if (accepted) composerDrafts.settle(key, text, id);
      composerDrafts.end(key, id);
    };
    const turn = async () => { await view({ c: "working" }); await view({ c: "idle" }); };
    await view({ c: "idle" });
    // a take that wrote nothing, or whose words were deleted, then a typed message
    dictate("scratch that", 12);
    send("typed words", true);
    await turn();
    expect(read).toEqual([]);
    // a dictated message the agent refused, then an unrelated turn
    dictate("dictated words", 14);
    send("dictated words", false);
    await turn();
    expect(read).toEqual([]);
    send("dictated words", true);
    await turn();
    await speechRequested.promise;
    expect(spoken).toEqual(["Hey, it's pi from ovis.", "Reply 1 of c."]);
    await turn();
    expect(read).toEqual(["c"]);
    composerDrafts.set(key, "", "box");
  });

  it("switches read back from a speaker in the composer's recording pill, leaving the take running", async () => {
    window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ readAloud: true }));
    const taken: string[] = [];
    const recording = (options?: DictationOptions) => ({
      voice: { state: "recording", elapsedMs: 0, silent: false, bindBars() {}, bindMeter() {}, cancel: () => taken.push("cancel"), finish: () => taken.push("finish") },
      partial: "", forget() {}, options,
    }) as unknown as Dictation;
    const options: DictationOptions = { mode: "chat", connected: true, polish: false, box: { current: null }, onNote() {}, read: () => "", write() {} };
    function Pills() {
      const composer = useForkReadBack(recording, options, "pc", "p");
      return <><div className="composer"><VoiceRecordingPill dictation={composer} align="start" /></div><div className="terminal"><VoiceRecordingPill dictation={recording()} align="end" /></div></>;
    }
    await page.render(<SettingsProvider><Pills /></SettingsProvider>);
    expect(page.container.querySelector(".terminal .fork-read-back")).toBeNull();
    const toggle = page.one<HTMLButtonElement>(".composer .fork-read-back");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    await act(async () => { toggle.click(); });
    expect(page.one(".composer .fork-read-back").getAttribute("aria-pressed")).toBe("true");
    expect(JSON.parse(window.localStorage.getItem("ovis:fork-settings")!)).toMatchObject({ readBackDictation: true });
    expect(taken).toEqual([]);
    window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ readAloud: false, readBackDictation: true }));
    await page.render(<SettingsProvider key="off"><Pills /></SettingsProvider>);
    expect(page.container.querySelector(".fork-read-back")).toBeNull();
  });

  const onScreenChat = async (pane: string, covered: boolean) => {
    window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ readAloud: true, speakingAgents: [`pc:${pane}`] }));
    const shown = { left: 0, top: 0, right: 200, bottom: 200, width: 200, height: 200, x: 0, y: 0 };
    page.window.HTMLElement.prototype.getBoundingClientRect = (() => shown) as never;
    // what lies on top there: the chat, or a full-screen surface over it (the office's talk mode)
    document.elementFromPoint = () => document.querySelector(covered ? ".cover" : ".terminal-stack");
    const Chat = () => <><div className="terminal-stack" data-pane-owner={paneStorageId("pc", pane)} /><div className="cover" /></>;
    const view = (statuses: Record<string, string>) => page.render(<SettingsProvider><Chat /><Watcher at={machines(statuses)} /></SettingsProvider>);
    await view({ [pane]: "idle" });
    await view({ [pane]: "working" });
    await view({ [pane]: "idle" });
    await speechRequested.promise;
  };

  it("says no intro while the agent's chat is on screen", async () => {
    await onScreenChat("d", false);
    expect(spoken).toEqual(["Reply 1 of d."]);
  });

  it("says the intro while another surface covers the agent's chat", async () => {
    await onScreenChat("i", true);
    expect(spoken).toEqual(["Hey, it's pi from ovis.", "Reply 1 of i."]);
  });

  it("forgets the agents whose panes are gone", async () => {
    window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ readAloud: true, speakingAgents: ["pc:a", "pc:gone"], mutedAgents: ["pc:gone"] }));
    await show({ a: "idle" });
    expect(JSON.parse(window.localStorage.getItem("ovis:fork-settings")!)).toMatchObject({ speakingAgents: ["pc:a"], mutedAgents: [] });
  });
});
