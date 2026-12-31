const test = require("node:test");
const assert = require("node:assert/strict");
const { intentOf, advanceVoiceDialogue, greetingFor } = require("../voiceDialogue");

test("recognizes conversational controls without mistaking substantive answers", () => {
  for (const [text, intent] of [
    ["Hello.", "greeting"], ["Good morning, sir", "greeting"],
    ["Hello, can you hear me?", "audio"], ["How are you?", "greeting"],
    ["Please repeat that", "repeat"], ["Could you clarify the question?", "clarify"],
    ["Give me a moment", "wait"], ["I don't know", "skip"],
    ["Java uses classes and objects", "answer"], ["No thanks", "no"],
  ]) assert.equal(intentOf(text), intent, text);
  assert.match(greetingFor("Asia/Kolkata"), /^Good (morning|afternoon|evening)$/);
});

test("full adaptive conversation keeps social turns out of scored answers", async () => {
  const session = { role: "Java Developer", interviewType: "Technical", voiceSetupComplete: true,
    voiceDialogueState: { stage: "greeting", configured: true }, answers: [], voiceCurrentQuestion: "How are you?" };
  const ai = async (task, data) => task.startsWith("Extract")
    ? { question: "How did you use Java in your project?" }
    : task.startsWith("Rephrase") ? { question: "Can you give an example?" }
    : { question: "What trade-offs did you consider?", feedback: "I see.", score: 7, followUp: true };
  async function step(answer) {
    const d = await advanceVoiceDialogue(session, answer, ai);
    session.voiceDialogueState = d.state;
    if (d.question) session.voiceCurrentQuestion = d.question;
    if (d.savedTurn) session.answers.push(d.savedTurn);
    return d;
  }
  assert.equal((await step("Hello")).savedTurn, undefined);
  assert.equal(session.voiceDialogueState.stage, "introduction");
  await step("I studied computing and built a Java application.");
  assert.equal(session.voiceDialogueState.stage, "intro-followup");
  await step("I built the API and used Java.");
  assert.equal(session.voiceDialogueState.stage, "technical");
  for (const control of ["Can you hear me?", "Please repeat that", "Could you clarify the question?", "Wait"]) {
    assert.equal((await step(control)).savedTurn, undefined);
  }
  assert.equal(session.answers.length, 0);
  for (let i = 0; i < 7; i++) await step("I used a collection to store the records.");
  assert.equal(session.voiceDialogueState.stage, "candidate");
  assert.equal(session.answers.length, 7);
  assert.equal((await step("No thanks")).finish, true);
});

test("unconfigured interviews request missing role and skipped questions have no score", async () => {
  const session = { role: "To be selected", voiceSetupComplete: false, answers: [],
    voiceDialogueState: { stage: "intro-followup" }, voiceCurrentQuestion: "Tell me about your project." };
  const d = await advanceVoiceDialogue(session, "I built a website", async () => ({ ready: false, question: "What role are you targeting?" }));
  assert.equal(d.state.stage, "setup");
  const skipped = await advanceVoiceDialogue({ ...session, voiceDialogueState: { stage: "technical" } }, "I don't know", async () => { throw Error("unexpected"); });
  assert.equal(skipped.score, null);
  assert.equal(skipped.savedTurn.answer, "Skipped by candidate.");
});

test("project, incomplete and incorrect answers drive follow-ups without giving solutions", async () => {
  const session = { role: "Backend Developer", interviewType: "Technical", voiceSetupComplete: true,
    voiceDialogueState: { stage: "introduction", configured: true }, answers: [], voiceCurrentQuestion: "Introduce yourself." };
  const calls = [];
  const ai = async (task, data) => {
    calls.push({ task, data });
    if (task.startsWith("Extract")) return { question: "Why did you choose MongoDB?" };
    if (task.startsWith("Ask the first")) return { question: "How does indexing work?" };
    if (task.startsWith("Answer the candidate")) return { feedback: "You can ask about team expectations." };
    return { feedback: "Could you expand on that?", question: "How would that affect query performance?",
      followUp: true, score: 3, improvement: "Explain the trade-offs." };
  };
  async function step(answer) {
    const d = await advanceVoiceDialogue(session, answer, ai);
    session.voiceDialogueState = d.state;
    if (d.question) session.voiceCurrentQuestion = d.question;
    if (d.savedTurn) session.answers.push(d.savedTurn);
    return d;
  }
  await step("I studied computer science and built a MongoDB project.");
  assert.match(session.voiceCurrentQuestion, /MongoDB/);
  await step("I used it to store project records.");
  const incomplete = await step("An index is a lookup structure.");
  assert.equal(incomplete.score, 3);
  assert.equal(calls.at(-1).data.answer, "An index is a lookup structure.");
  const wrong = await step("An index always makes writes faster.");
  assert.equal(wrong.score, 3);
  assert.equal((await step("Please repeat that")).savedTurn, undefined);
  assert.equal((await step("Let me think")).listenDelay, 4000);
  assert.equal((await step("I don't know")).score, null);
  session.voiceDialogueState.stage = "candidate";
  const question = await step("How should I prepare for a backend interview?");
  assert.match(question.feedback, /prepare|expectations/);
  assert.equal(question.savedTurn, undefined);
  assert.equal((await step("No thanks")).finish, true);
});
