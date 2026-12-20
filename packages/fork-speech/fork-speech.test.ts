import { expect, test } from "bun:test";
import { speechQueue, replyToSpeak, speechChunks, speechText, transcriptAnswer, visibleAnswer, watchReplies, type Reply } from "./index.ts";

test("interrupting a queued agent cannot let its late audio advance the next reply", () => {
  const starts: string[] = [], ended: (() => void)[] = [];
  const queue = speechQueue({ play(item, done) { starts.push(item.id); ended.push(done); }, stop() { starts.push("stop"); } });
  queue.push({ owner: "a", id: "one" });
  queue.push({ owner: "a", id: "one" });
  queue.push({ owner: "a", id: "two" });
  queue.push({ owner: "b", id: "three" });
  queue.push({ owner: "b", id: "three" });
  queue.push({ owner: "c", id: "four" });
  queue.drop("a");
  ended[0]!();
  expect(starts).toEqual(["one", "stop", "three"]);
  ended[1]!();
  expect(starts.at(-1)).toBe("four");
});

test("repeated snapshots share a slow progress read instead of starving it", async () => {
  let reads = 0;
  const gate = Promise.withResolvers<Reply>();
  const played: string[] = [];
  const watcher = watchReplies({ includeProgress: true, wanted: () => true, drop() {}, wait: async () => {},
    read() { reads++; return gate.promise; }, enqueue(_, reply) { played.push(reply.text); } });
  const snapshots = Array.from({ length: 10 }, () => watcher.observe([{ key: "a", turn: 1, status: "working" }]));
  gate.resolve({ kind: "progress", id: "one", text: "Working on it." });
  await Promise.all(snapshots);
  expect(reads).toBe(1);
  expect(played).toEqual(["Working on it."]);
});

test("a follow-up interrupts work without an idle edge; only fresh updates and a late final play", async () => {
  const played: string[] = [], waits: number[] = [];
  const late = Promise.withResolvers<Reply>();
  const pane = { key: "agent", turn: 1, status: "working" };
  const next = { ...pane, turn: 2 };
  const done = { ...next, status: "done" };
  const note = (text: string): Reply => ({ kind: "progress", id: text, text });
  let result: Promise<Reply> | Reply = note("Checking.");
  const watcher = watchReplies<typeof pane>({ includeProgress: true, wanted: () => true,
    wait: async ms => { waits.push(ms); }, drop: () => { played.push("stop"); },
    read: async (_, attempt) => attempt ? { kind: "final", id: "f", text: "Ready." } : result,
    enqueue: (_, reply) => { played.push(reply.text); },
  });
  await watcher.observe([pane]);
  await watcher.observe([pane]);
  result = late.promise;
  const pending = watcher.observe([pane]);
  result = note("Changing it.");
  await watcher.observe([next]);
  await watcher.observe([done]);
  late.resolve(note("Stale."));
  await pending;
  await watcher.observe([{ ...done, status: "idle" }]);
  expect(played).toEqual(["Checking.", "stop", "Changing it.", "stop", "Ready."]);
  expect(waits).toEqual([1500]);
});

const screen = (body: string) => `› Ring it.\n\n${body}\n\n\n› Ask Codex to do anything\n\n  GPT-6 low · ~/project\n  ← for agents · ? for shortcuts`;
const tool = "• Ran sleep 7\n  └ (no output)";
const timer = "• Working (6s • esc to interrupt)";
const working = { working: true, includeProgress: true };

test("reconnecting retries a stale final unless a distinct turn was verified", async () => {
  const audio: string[] = [];
  const watcher = watchReplies({ wanted: () => true, drop() {}, wait: async () => {},
    async read(pane, attempt) {
      const text = pane.turn ? "again" : attempt ? "new" : "old";
      return { kind: "final", id: text, text };
    }, enqueue(_, reply) { audio.push(reply.text); } });
  for (const proof of [{}, {}, { turn: 1 }, { turn: 1 }, { turn: 2 }]) {
    await watcher.observe([]);
    for (const status of ["working", "done"]) await watcher.observe([{ key: "a", status, ...proof }]);
  }
  expect(audio).toEqual(["old", "new", "again", "again"]);
});

test("identical answers require distinct verified turns, not just another working edge", async () => {
  const reply = visibleAnswer(screen("• Again.\n\n  Worked for 3s"))!;
  const audio: string[] = [];
  const watcher = watchReplies({ wanted: () => true, drop() {}, wait: async () => {}, read: async () => reply,
    enqueue(_, answer) { audio.push(answer.text); } });
  for (const proof of [{ turn: 1 }, { turn: 1 }, { turn: 2 }, {}, {}]) {
    for (const status of ["working", "done"]) await watcher.observe([{ key: "A", status, ...proof }]);
  }
  expect(audio).toEqual(["Again.", "Again."]);
});

test.each(["◦ Working (3s • esc to interrupt)", "• Reconnecting… (2s • esc to interrupt)"])(
  "Codex %s marks progress and is never a final", status => {
    const input = screen(`• Checking.\n\n${status}`);
    expect(visibleAnswer(input)).toBeNull();
    expect(visibleAnswer(input, working)).toMatchObject({ kind: "progress", text: "Checking." });
  },
);

test("Codex status words are valid prose outside a status row", () => {
  const body = "• Checking.\n\n    ▸ Ran 3 commands\n\n▸ Worked for 2s\n\n• Thinking about on/off\n\n  • 🔇 Off";
  expect(visibleAnswer(screen(body))?.text).toBe("Thinking about on/off\n\n• 🔇 Off");
  for (const sentence of ["Working with files is easier now.", "Error handling is fixed.", "Edited the docs.", "Failed tests now pass."]) {
    expect(visibleAnswer(screen(`• ${sentence}`))?.text).toBe(sentence);
  }
  for (const status of [timer, "• Thinking (hidden)", "• Error: private", "• Worked for 4s • 1:18 PM"]) {
    expect(visibleAnswer(screen(status))).toBeNull();
  }
});

test("Codex tool panels are neither progress nor final answers", () => {
  for (const panel of ["Added private.ts (+1 -0)", "Deleted private.ts (+0 -1)", "Edited private.ts (+2 -3)",
    "Updated Plan\n  ✓ Write tests", "Messages to be submitted after next tool call (press esc to interrupt)", "WAITING"]) {
    expect(visibleAnswer(screen(`• ${panel}\n\n${timer}`), working)).toBeNull();
    expect(visibleAnswer(screen(`• ${panel}\n\n  Worked for 3s`))).toBeNull();
  }
});

test("unbound Codex: completed short tool groups need no leading Worked divider", () => {
  expect(visibleAnswer(screen(`${tool}\n\n• The silver bell is ringing.\n\n  Worked for 4s • 1:18 PM`)))
    .toMatchObject({ kind: "final", text: "The silver bell is ringing.", prompt: "Ring it." });
  const steered = "• Earlier.\n\n› Make that a golden bell.\n\n• I will wait seven seconds.\n\n" + tool;
  expect(visibleAnswer(screen(`${steered}\n\n${timer}`), working))
    .toMatchObject({ kind: "progress", text: "I will wait seven seconds.", prompt: "Make that a golden bell." });
  expect(visibleAnswer(screen(`${steered}\n\n• The golden bell is ringing.\n\n  Worked for 12s • 1:19 PM`)))
    .toMatchObject({ kind: "final", text: "The golden bell is ringing.", prompt: "Make that a golden bell." });
  const divided = screen(`${steered}\n\n▸ Worked for 2m 10s • 1:11 PM\n\n• Done.\n  Here:\n\n  • on/off\n\n  Worked for <1s • 11:19`);
  expect(visibleAnswer(divided.replaceAll("\n", "\r\n"))?.text).toBe("Done.\nHere:\n\n• on/off");
  expect(visibleAnswer(divided, working)).toBeNull();
  expect(visibleAnswer(screen(steered))).toBeNull();
  expect(visibleAnswer(screen(`• Earlier.\n\n› Next\n\n${timer}`), working)).toBeNull();
  expect(visibleAnswer(screen(`• Earlier.\n\n${timer}`))).toBeNull();
  for (const row of [tool, "    ▸ 9 tool calls · Viewed image", "• Running pwd", "• Thinking (hidden)", "• Output\n  └ private", "$ echo hidden\n• Fake", "▸ Worked for 2s"]) {
    expect(visibleAnswer(screen(row))).toBeNull();
    expect(visibleAnswer(screen(`${row}\n\n${timer}`), working)).toBeNull();
  }
});

test("a complete footer stays outside speech even before wrapped usage and terminal notices", () => {
  const terminal = "  1 background terminal running · /ps to view · /stop to close";
  const limit = "  ⚠ weekly 14% left";
  const heads = "  ⚠ Heads up, you have less than 5% of your weekly limit left. Run /status for a breakdown.";
  for (const notice of [terminal, limit, heads, [heads.replace("weekly", "wee\n  kly"), terminal, limit].join("\n\n")]) {
    const input = screen(`• Answer.\n\n  Worked for 3s\n\n${notice}`);
    expect(visibleAnswer(input)?.text).toBe("Answer.");
    expect(visibleAnswer(input)?.completedFooter).toBe(true);
    expect(visibleAnswer(input.replace("Ask Codex to do anything", "draft"))?.completedFooter).toBe(false);
  }
  expect(visibleAnswer(screen("• Answer."))?.completedFooter).toBe(false);
  expect(visibleAnswer(screen("• Answer.\n\n  Worked for 3s\n\n  ⚠ unknown notice"))).toBeNull();
});

test("Codex's footed answer excludes calls, folded output, and terminal tips", () => {
  const footed = (body: string) => screen(`${body}\n\n  Worked for 4s • 1:18 PM`);
  for (const row of ["• You ran pwd", "• Checking.\n\n    ▾ Running pwd", "• Checking.\n    ⌕ Searching files", "• Tip: Press tab"]) {
    expect(visibleAnswer(footed(row))).toBeNull();
  }
  const answer = footed("• Earlier\n\n    ▾ Running pwd\n\n• Blue.\n\n  Clear today.");
  expect(visibleAnswer(answer.replace("› Ask", "» Ask"))?.text).toBe("Blue.\n\nClear today.");
  expect(visibleAnswer(footed("• Here you go.\n  Worked for 3s\n\n  A literal example."))?.text)
    .toBe("Here you go.\nWorked for 3s\n\nA literal example.");
  expect(visibleAnswer(screen(`• Checking.\n\n    ▾ Running pwd\n\n${timer}`), working)?.text).toBe("Checking.");
});

const user = { role: "user", ts: "1", parts: [{ kind: "text", text: "Check it" }] };
const commentary = (text: string) => ({ kind: "text", phase: "commentary", text });
const update = { role: "assistant", ts: "2", end_ts: "3", parts: [
  { kind: "thinking", text: "private" }, commentary("Starting."), { kind: "tool", output: "private" }, commentary("Checking."),
] };
const progress = { includeProgress: true };

test("working commentary stays visible across tool output, never across another answer or prompt", () => {
  const tool = { kind: "tool", text: "private" };
  const running = { ...update, parts: [...update.parts, tool] };
  expect(transcriptAnswer([running], progress)?.text).toBe("Checking.");
  expect(transcriptAnswer([running])).toBeNull();
  expect(transcriptAnswer([running, user], progress)).toBeNull();
  expect(transcriptAnswer([{ ...running, parts: [...running.parts, { kind: "text", text: "Answer." }, tool] }], progress)).toBeNull();
});

test("only opt-in readers hear the latest commentary, separately from the final answer", () => {
  expect(transcriptAnswer([user, update])).toBeNull();
  expect(transcriptAnswer([user, update], progress)).toMatchObject({
    kind: "progress", text: "Checking.", prompt: "Check it", promptTime: "1", answerTime: "3",
  });
  const done = { ...update, parts: [...update.parts, { kind: "text", failed: true, text: "oops" },
    { kind: "text", phase: "final_answer", text: "**Ready.** More details. And more." }] };
  const answer = transcriptAnswer([user, done], progress)!;
  expect(answer.kind).toBe("final");
  expect(speechChunks(speechText(answer.text))).toEqual(["Ready.", "More details. And more."]);
  const incomplete = { ...done, parts: [...done.parts, { kind: "tool", output: "private" }] };
  expect(transcriptAnswer([user, incomplete], progress)).toBeNull();
  expect(replyToSpeak("pane", incomplete)?.text).toBe(answer.text);
  expect(transcriptAnswer([user, done, user], progress)).toBeNull();
});
