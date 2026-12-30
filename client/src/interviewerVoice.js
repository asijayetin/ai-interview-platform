export const voicePreferenceKey = "acevia-interviewer-voice";

const voiceHints = {
  female: /female|woman|zira|samantha|karen|susan|hazel|aria|jenny|sara|google.*female/i,
  male: /male|man|david|mark|guy|james|george|daniel|ryan|google.*male/i,
};

export function interviewGreeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export function applyInterviewerVoice(utterance) {
  const voices = window.speechSynthesis?.getVoices() || [];
  const selected = localStorage.getItem(voicePreferenceKey);
  const english = voices.filter(item => /^en(?:-|_)/i.test(item.lang));
  const requestedVoice = english.find(item => voiceHints[selected]?.test(item.name));
  const voice = voices.find(item => item.voiceURI === selected) ||
    requestedVoice ||
    english.find(item => /^en-IN$/i.test(item.lang)) || english[0];
  if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
  else utterance.lang = "en-IN";
  utterance.pitch = requestedVoice || !["female", "male"].includes(selected) ? 1 : selected === "female" ? 1.12 : 0.86;
}

export function hasVoiceForPreference(voices, preference) {
  const pattern = voiceHints[preference];
  return Boolean(pattern && voices.some(item => /^en(?:-|_)/i.test(item.lang) && pattern.test(item.name)));
}
