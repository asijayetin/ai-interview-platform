// Retry malformed model output once. Never expose model text or parser details
// to the candidate, since either can contain their interview transcript.
async function voiceJsonCompletion(generate, prompt, maxTokens) {
  let input = prompt;
  for (let attempt = 0; attempt < 2; attempt++) {
    const options = { maxTokens: attempt ? Math.min(maxTokens * 2, 4000) : maxTokens, jsonMode: true };
    let raw;
    try {
      raw = await generate(input, options);
    } catch (error) {
      if (error.statusCode !== 400 || !/response.format|json.object|json mode/i.test(error.message)) throw error;
      raw = await generate(input, { ...options, jsonMode: false });
    }
    const cleaned = String(raw).replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
    try {
      const value = JSON.parse(cleaned);
      if (value && typeof value === "object" && !Array.isArray(value)) return value;
    } catch { /* Retry with a shorter, stricter output request. */ }
    input = prompt + "\nYour previous output was invalid JSON. Return one complete JSON object only. Keep all strings short and escape quotes. Include every required field.";
  }
  const error = new Error("The interviewer could not process this answer yet. Your answer is still here. Please retry.");
  error.statusCode = 502;
  throw error;
}

module.exports = { voiceJsonCompletion };
