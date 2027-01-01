const test = require("node:test");
const assert = require("node:assert/strict");
const { voiceJsonCompletion } = require("../voiceJson");

test("retries malformed output and accepts a complete object", async () => {
  const calls = [];
  const result = await voiceJsonCompletion(async (prompt, options) => {
    calls.push({ prompt, options });
    return calls.length === 1 ? '{"feedback":["one" "two"]}' : '```json\n{"feedback":"Thanks"}\n```';
  }, "Return JSON", 350);
  assert.deepEqual(result, { feedback: "Thanks" });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].options.maxTokens, 700);
});

test("falls back when deployment rejects JSON mode", async () => {
  const result = await voiceJsonCompletion(async (_, options) => {
    if (options.jsonMode) throw Object.assign(Error("response_format unsupported"), { statusCode: 400 });
    return '{"question":"Next?"}';
  }, "Return JSON", 350);
  assert.equal(result.question, "Next?");
});

test("returns a safe error after repeated invalid output", async () => {
  await assert.rejects(voiceJsonCompletion(async () => '{"private":', "Return JSON", 350),
    error => error.statusCode === 502 && !error.message.includes("private"));
});
