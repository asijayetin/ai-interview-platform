import { useEffect, useRef, useState } from "react";
import { applyInterviewerVoice } from "./interviewerVoice";

// Recognition and synthesis are mutually exclusive. A generation invalidates
// callbacks from a cancelled utterance or recognition session.
export function useVoiceConversation({ onAnswer, onSpoken }) {
  const [status, setStatus] = useState("");
  const [transcript, setTranscript] = useState("");
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const generation = useRef(0);
  const recognition = useRef(null);
  const timer = useRef(null);
  const retry = useRef(null);
  const voiceListener = useRef(null);
  const words = useRef("");
  const speaking = useRef("");
  const completion = useRef(null);
  const pausedRef = useRef(false);
  const networkRetries = useRef(0);
  const callbacks = useRef({ onAnswer, onSpoken });
  callbacks.current = { onAnswer, onSpoken };

  function stop() {
    generation.current += 1;
    clearTimeout(timer.current);
    clearTimeout(retry.current);
    if (voiceListener.current) window.speechSynthesis?.removeEventListener("voiceschanged", voiceListener.current);
    voiceListener.current = null;
    const r = recognition.current;
    recognition.current = null;
    if (r) {
      r.onend = r.onresult = r.onerror = r.onstart = r.onspeechstart = r.onspeechend = null;
      try { r.abort(); } catch { /* already stopped */ }
    }
    window.speechSynthesis?.cancel();
    setRecording(false);
  }

  function clearTranscript() {
    words.current = "";
    setTranscript("");
  }

  function finish() {
    const answer = words.current.trim();
    if (!answer) return;
    stop();
    setStatus("Processing your response…");
    callbacks.current.onAnswer(answer);
  }

  function listen(token = generation.current) {
    if (token !== generation.current || pausedRef.current) return;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setStatus("Speech recognition is unavailable. Open this interview in a supported browser.");
      return;
    }
    const r = new Recognition();
    recognition.current = r;
    r.lang = "en-IN";
    r.continuous = true;
    r.interimResults = true;
    const prefix = words.current.trim();
    let fatal = false;
    r.onstart = () => {
      if (token !== generation.current) return;
      setRecording(true);
      setStatus("Listening automatically — speak naturally");
    };
    r.onspeechstart = () => clearTimeout(timer.current);
    r.onresult = event => {
      if (token !== generation.current) return;
      networkRetries.current = 0;
      let current = "";
      for (let i = 0; i < event.results.length; i++) current += event.results[i][0].transcript + " ";
      words.current = [prefix, current.trim()].filter(Boolean).join(" ");
      setTranscript(words.current);
      clearTimeout(timer.current);
      timer.current = setTimeout(finish, 6500);
    };
    r.onspeechend = () => {
      clearTimeout(timer.current);
      if (words.current.trim()) timer.current = setTimeout(finish, 6500);
    };
    r.onerror = event => {
      if (token !== generation.current) return;
      if (event.error === "no-speech") return;
      fatal = true;
      setRecording(false);
      if (event.error === "network" && networkRetries.current < 3) {
        const delay = 1000 * 2 ** networkRetries.current++;
        setStatus("Speech recognition disconnected. Reconnecting microphone…");
        retry.current = setTimeout(() => {
          if (token === generation.current && !pausedRef.current) listen(token);
        }, delay);
        return;
      }
      const messages = {
        "not-allowed": "Microphone access is blocked. Allow it in browser settings and retry.",
        "service-not-allowed": "Speech recognition is blocked by your browser.",
        "audio-capture": "No microphone was detected. Connect one and retry.",
        network: "Speech recognition lost its network connection. Please retry.",
      };
      setStatus(messages[event.error] || "Speech recognition stopped. Please retry.");
    };
    r.onend = () => {
      if (token !== generation.current) return;
      setRecording(false);
      recognition.current = null;
      if (!fatal) retry.current = setTimeout(() => listen(token), 350);
    };
    try { r.start(); } catch {
      setRecording(false);
      setStatus("Could not start the microphone. Please retry.");
    }
  }

  function speak(text, after, listenDelay = 300) {
    stop();
    networkRetries.current = 0;
    pausedRef.current = false;
    setPaused(false);
    speaking.current = text;
    completion.current = after || null;
    const token = generation.current;
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setStatus("Speech playback is unavailable in this browser.");
      return;
    }
    setStatus("Starting interviewer audio…");
    const synth = window.speechSynthesis;
    let started = false;
    const play = () => {
      if (started) return;
      started = true;
      synth.removeEventListener("voiceschanged", play);
      clearTimeout(retry.current);
      if (token !== generation.current) return;
      const u = new window.SpeechSynthesisUtterance(text);
      applyInterviewerVoice(u);
      u.rate = 0.96;
      u.onstart = () => { if (token === generation.current) setStatus("Interviewer is speaking"); };
      u.onend = () => {
        if (token !== generation.current || pausedRef.current) return;
        if (completion.current) { const done = completion.current; completion.current = null; done(); return; }
        retry.current = setTimeout(() => listen(token), listenDelay);
      };
      u.onerror = () => {
        if (token === generation.current) setStatus("Audio playback failed. Select Replay question to retry.");
      };
      synth.speak(u);
    };
    if (synth.getVoices().length) play();
    else {
      voiceListener.current = play;
      synth.addEventListener("voiceschanged", play, { once: true });
      retry.current = setTimeout(play, 1000);
    }
  }

  function pause() {
    pausedRef.current = true;
    setPaused(true);
    stop();
    setStatus("Interview paused");
  }

  function resume() {
    pausedRef.current = false;
    setPaused(false);
    if (words.current.trim()) listen(generation.current);
    else if (speaking.current) speak(speaking.current, completion.current);
    else listen(generation.current);
  }

  function replay() {
    if (!pausedRef.current && speaking.current) speak(speaking.current, completion.current);
  }

  function retryListening() {
    stop();
    networkRetries.current = 0;
    pausedRef.current = false;
    setPaused(false);
    listen(generation.current);
  }

  useEffect(() => () => {
    generation.current += 1;
    clearTimeout(timer.current);
    clearTimeout(retry.current);
    if (voiceListener.current) window.speechSynthesis?.removeEventListener("voiceschanged", voiceListener.current);
    const r = recognition.current;
    if (r) { r.onend = null; try { r.abort(); } catch { /* stopped */ } }
    window.speechSynthesis?.cancel();
  }, []);

  function editTranscript(value) {
    words.current = value;
    setTranscript(value);
  }

  return { status, transcript, recording, paused, speak, stop, pause, resume, replay, finish, clearTranscript, retryListening, editTranscript };
}
