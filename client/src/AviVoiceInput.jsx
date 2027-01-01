import { useEffect, useRef, useState } from "react";
export default function AviVoiceInput({ disabled, onTranscript }) {
  const recognition = useRef(null);
  const callback = useRef(onTranscript);
  const cancelled = useRef(false);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("");
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(() => { callback.current = onTranscript; }, [onTranscript]);
  useEffect(() => {
    const stop = () => {
      cancelled.current = true;
      recognition.current?.abort();
      recognition.current = null;
    };
    const timer = disabled ? window.setTimeout(() => {
      stop();
      setListening(false);
      setNotice("");
    }, 0) : null;
    return () => { window.clearTimeout(timer); stop(); };
  }, [disabled]);
  const toggle = () => {
    if (recognition.current) {
      cancelled.current = true;
      recognition.current.abort();
      recognition.current = null;
      setListening(false);
      setNotice("Listening cancelled.");
      return;
    }
    if (!SpeechRecognition) {
      setNotice("Voice input is unavailable in this browser. Try Chrome or Edge, or type your question.");
      return;
    }
    const session = new SpeechRecognition();
    recognition.current = session;
    cancelled.current = false;
    let transcript = "";
    session.lang = "en-IN";
    session.continuous = false;
    session.interimResults = false;
    session.onresult = event => {
      transcript = Array.from(event.results).filter(result => result.isFinal)
        .map(result => result[0].transcript).join(" ").trim().slice(0, 3000);
    };
    session.onerror = event => {
      if (recognition.current !== session) return;
      cancelled.current = true;
      setNotice(event.error === "not-allowed" ? "Microphone permission was denied. Allow it in browser settings to use voice input." : "Voice input could not start. Please try again.");
    };
    session.onend = () => {
      if (recognition.current !== session) return;
      recognition.current = null;
      setListening(false);
      if (!cancelled.current && transcript) {
        setNotice("");
        callback.current(transcript);
      } else if (!cancelled.current) setNotice("No speech detected. Try again.");
    };
    try {
      session.start();
      setListening(true);
      setNotice("Listening… Speak your question. Click the mic to cancel.");
    } catch {
      recognition.current = null;
      setListening(false);
      setNotice("Voice input could not start. Please try again.");
    }
  };
  return <>
    <button type="button" className={"avi-mic" + (listening ? " is-listening" : "")}
      aria-label={listening ? "Cancel voice input" : "Ask Avi by voice"} aria-pressed={listening}
      title={listening ? "Cancel voice input" : "Ask Avi by voice"} disabled={disabled} onClick={toggle}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8"/>
      </svg>
      <span>{listening ? "Stop" : "Mic"}</span>
    </button>
    {notice && <span className="avi-voice-notice" role="status">{notice}</span>}
  </>;
}
