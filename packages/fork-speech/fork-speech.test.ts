import { expect, test } from "bun:test";
import { replyToSpeak, speechChunks, speechText, transcriptAnswer } from "./index.ts";

const user = { role: "user", ts: "1", parts: [{ kind: "text", text: "Check it" }] };
const commentary = (text: string) => ({ kind: "text", phase: "commentary", text });
const update = { role: "assistant", ts: "2", end_ts: "3", parts: [
  { kind: "thinking", text: "private" }, commentary("Starting."), { kind: "tool", output: "private" }, commentary("Checking."),
] };
const progress = { includeProgress: true };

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
