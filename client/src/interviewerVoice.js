import { timeGreeting } from "./localTime";

export const voicePreferenceKey = "acevia-interviewer-voice";

const voiceHints = {
  female: /\bfemale\b|\bwoman\b|zira|samantha|karen|susan|hazel|aria|jenny|sara/i,
  male: /\bmale\b|\bman\b|david|mark|guy|james|george|daniel|ryan/i,
};

export function interviewGreeting() {
  return timeGreeting();
}

export function applyInterviewerVoice(utterance) {
  const voices = window.speechSynthesis?.getVoices() || [];
  const selected = localStorage.getItem(voicePreferenceKey) || "";
  const english = voices.filter(item => /^en(?:-|_)/i.test(item.lang));
  const matching = english.filter(item => voiceHints[selected]?.test(item.name));
  const requestedVoice = matching.find(item => /^en[-_]IN$/i.test(item.lang)) || matching[0];
  const voice = english.find(item => item.voiceURI === selected) ||
    (selected && requestedVoice) ||
    english.find(item => /^en[-_]IN$/i.test(item.lang)) || english[0];
  if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
  else utterance.lang = "en-IN";
  utterance.pitch = 1;
}

export function availableInterviewerVoices(voices) {
  return voices.filter(v => /^en(?:-|_)/i.test(v.lang)).sort((a,b) =>
    Number(/^en[-_]IN$/i.test(b.lang)) - Number(/^en[-_]IN$/i.test(a.lang)) || a.name.localeCompare(b.name));
}

export function hasVoiceForPreference(voices, preference) {
  const pattern = voiceHints[preference];
  return Boolean(pattern && voices.some(item => /^en(?:-|_)/i.test(item.lang) && pattern.test(item.name)));
}
