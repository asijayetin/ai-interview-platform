const clean = (value, max = 500) => String(value || "").trim().slice(0, max);

function greetingFor(timeZone) {
  let hour = new Date().getHours();
  try {
    hour = Number(new Intl.DateTimeFormat("en-GB", {
      timeZone: timeZone || "UTC", hour: "2-digit", hourCycle: "h23",
    }).format(new Date()));
  } catch { /* use server local time */ }
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

// Short conversational controls never become scored answers.
function intentOf(text) {
  const s = text.toLowerCase().replace(/[’']/g, "").trim().replace(/[.!?,]+$/g, "");
  if (/^(please )?(wait|one moment|just a moment|give me a moment|hold on|let me think)( please)?$/.test(s)) return "wait";
  if (/^(sorry|pardon|pardon me)$/.test(s) || /\b(repeat|say (that|it) again|didnt (hear|catch)|could you say that again)\b/.test(s) && s.length < 110) return "repeat";
  if (/^(can|could|would) you (please )?(clarify|rephrase|explain the question|explain what you mean)(.*)$/.test(s) || /^(what do you mean|what does that mean|i didnt understand the question)$/.test(s)) return "clarify";
  if (/^(can we |can i |please )?skip( this)?( question)?$/.test(s)) return "skip";
  if (/^(thank you|thanks|thank you sir|thanks sir)$/.test(s)) return "greeting";
  if (/\b(can you hear me|is my mic working|are you there|can you see me)\b/.test(s) && s.length < 100) return "audio";
  if (/^(hello|hi|hey|good (morning|afternoon|evening|night)|how are you|i am (good|fine|well|doing well)|im (good|fine|well|doing well)|doing (good|fine|well)|yes|ready|sure)([ ,]+(sir|maam|there|thanks|thank you|and you|how are you|i am ready|im ready|yes|hello|good (morning|afternoon|evening)))*$/.test(s)) return "greeting";
  if (/^(i (dont|do not) know|not sure|i am not sure|im not sure|skip( this)?( question)?|pass|i cant answer( that)?)$/.test(s)) return "skip";
  if (/^(no|no thanks|no thank you|nothing else|thats all|that is all)$/.test(s)) return "no";
  return "answer";
}

async function advanceVoiceDialogue(session, answer, askAI) {
  const state = { ...session.voiceDialogueState };
  const stage = state.stage || "greeting";
  const intent = intentOf(answer);
  const current = session.voiceCurrentQuestion;
  const out = (question, feedback = "", extra = {}) => ({
    state, question, feedback, ...extra,
  });
  if (intent === "repeat") return out(current, "Of course. Let me repeat the question.");
  if (intent === "audio") return out(current, "I can see your speech was received. Let's continue.");
  if (intent === "wait") return out(current, "Of course. Take your time.", { spokenResponse: "Of course. Take your time.", listenDelay: 4000 });
  if (intent === "clarify") {
    const result = await askAI("Rephrase the current question in simpler English without giving the answer.", { question: current });
    return out(clean(result.question) || current, "Of course.");
  }
  if (stage === "greeting") {
    state.stage = "introduction";
    return out("Before we begin, could you briefly introduce yourself?",
      /how are you/i.test(answer) ? "I'm doing well, thank you. Let's get started." : "Thanks for joining me. Let's get started.");
  }
  if (stage === "introduction") {
    if (intent === "greeting" || intent === "skip" || intent === "no")
      return out(current, "I'd like to learn a little about your background. Take your time.");
    const result = await askAI("Extract only stated skills, projects and experience. Ask one natural introduction follow-up grounded in what the candidate said or the supplied resume.", { answer, role: session.role, resume: state.resumeEvidence });
    state.introduction = clean(answer, 3000);
    state.stage = "intro-followup";
    return out(clean(result.question) || "Could you tell me about a project you worked on recently?", "Thank you for the introduction.");
  }
  if (stage === "intro-followup" || stage === "setup") {
    if (intent === "greeting") return out(current, "Let's continue with the question.");
    if (!session.voiceSetupComplete && !state.configured) {
      const result = await askAI("Determine the target role and interview type from the conversation. If either is missing ask one concise question. Return ready, role, interviewType, question.", {
        introduction: state.introduction, question: current, answer, priorSetup: state.setup || "",
      });
      state.setup = clean([state.setup, answer].filter(Boolean).join("\n"), 4000);
      if (!result.ready || !["HR", "Technical"].includes(result.interviewType) || !clean(result.role, 100)) {
        state.stage = "setup";
        return out(clean(result.question) || "What role and interview type would you prefer, HR or technical?", "Thanks.");
      }
      state.configured = true;
      state.role = clean(result.role, 100);
      state.interviewType = result.interviewType;
    }
    const result = await askAI("Ask the first concise role-specific interview question, starting with fundamentals. Use only the candidate's stated background. Return question.", {
      role: state.role || session.role, type: state.interviewType || session.interviewType,
      introduction: state.introduction, followup: answer, resume: state.resumeEvidence, configuration: session.configuration,
    });
    state.stage = "technical";
    state.followups = 0;
    return out(clean(result.question) || "What is one technical skill you have used recently, and how did you apply it?", "Thanks for sharing that.");
  }
  if (stage === "candidate") {
    if (intent === "no" || intent === "skip" || (state.candidateQuestions || 0) >= 2)
      return { state, finish: true };
    if (intent === "greeting") return out(current, "I'm listening.");
    const result = await askAI("Answer the candidate's question briefly as a practice interviewer. Do not invent facts about an employer. Offer one final opportunity to ask a question. Return feedback.", { answer, role: state.role || session.role });
    state.candidateQuestions = (state.candidateQuestions || 0) + 1;
    return out("Is there anything else you'd like to ask?", clean(result.feedback) || "That's a useful question to bring to an employer.");
  }
  if (intent === "greeting" || intent === "no") return out(current, "Let's return to the question when you're ready.");
  const skipped = intent === "skip";
  let result = skipped ? {} : await askAI(
    "Assess the answer fairly. Return score (0-10), improvement, feedback (a short natural acknowledgment without revealing the solution), followUp (boolean), question (one next question). Ask a relevant follow-up based on the actual answer when useful, otherwise change topic. After two follow-ups change topic. Never invent experience.",
    { stage, question: current, answer, role: state.role || session.role, introduction: state.introduction, resume: state.resumeEvidence,
      previous: session.answers.slice(-5), configuration: session.configuration, followups: state.followups || 0 }
  );
  const count = session.answers.length + 1;
  const savedTurn = { question: current, answer: skipped ? "Skipped by candidate." : answer };
  const feedback = skipped ? "That's all right. Let's move on." : clean(result.feedback, 180) || "Thank you for explaining.";
  const score = skipped ? null : Math.max(0, Math.min(10, Number(result.score) || 0));
  if (stage === "behavioral" || count >= 8) {
    state.stage = "candidate";
    return out("Before we finish, do you have any questions for me?", feedback, { savedTurn, score, improvement: clean(result.improvement, 220) });
  }
  if (count >= 6) {
    state.stage = "behavioral";
    return out("Tell me about a time you worked through a difficult situation with a team.", feedback, { savedTurn, score, improvement: clean(result.improvement, 220) });
  }
  if (result.followUp && (state.followups || 0) >= 2) {
    const next = await askAI("Change to a different role-relevant topic. Ask one new concise question. Return question.", {
      role: state.role || session.role, configuration: session.configuration,
      previous: [...session.answers.slice(-5), savedTurn],
    });
    result = { ...result, question: next.question, followUp: false };
  }
  if (result.followUp && !skipped && (state.followups || 0) < 2) state.followups = (state.followups || 0) + 1;
  else state.followups = 0;
  return out(clean(result.question) || "How would you apply that knowledge to a practical problem?", feedback,
    { savedTurn, score, improvement: clean(result.improvement, 220) });
}

module.exports = { greetingFor, intentOf, advanceVoiceDialogue };
