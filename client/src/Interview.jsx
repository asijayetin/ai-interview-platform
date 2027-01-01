import CodingPreparationArt from "./CodingPreparationArt";
import BrandMark from "./BrandMark";
import { getToken } from "./authStorage";
import { useEffect, useRef, useState } from "react";
import "./CodingInterview.css";
import CodeEditor from "./CodeEditor";
import InlineTestResults from "./InlineTestResults";
import IntegrityWarning from "./IntegrityWarning";
import CustomTestPanel from "./CustomTestPanel";
import { ensureHelperRegion, hasFunctionScaffold } from "./codingScaffold";
import ProblemDetails from "./ProblemDetails";
import CodingWorkspace from "./CodingWorkspace";
import CodingDialog from "./CodingDialog";
import CodingIcon from "./CodingIcon";
import {SelectionGroup,SearchableChoice} from "./SelectionControls";

const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : ""))
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

function apiError(data, status, fallback) {
  if (status === 404 && data?.message === "Route not found") {
    return "The connected API does not support this assessment action. Restart the current Acevia backend and check VITE_API_URL, then retry. Your draft is still saved in this tab.";
  }
  return data?.message || fallback;
}

function preparationError(status, coding) {
  if (status === 401 || status === 403) return "Your session has expired. Sign in again to continue.";
  if (status === 404) return coding
    ? "The coding service or session could not be found. Check that Acevia's frontend points to the current backend, then restart the session."
    : "This interview session could not be found. Start a new session.";
  if (status === 409) return "This session is already being prepared. Wait briefly before retrying.";
  if (status === 429) return "The service is busy. Please try again shortly.";
  if (status >= 500) return "The preparation service is temporarily unavailable. Please retry.";
  return "Could not prepare this session. Check your selections and try again.";
}

const INTERVIEW_SESSION_KEY =
  "activeInterviewSession";

const CODING_ROLE = "Java Developer";
const CODING_ROLES = ["Software Developer", "Java Developer", "C++ Developer", "Python Developer", "Frontend Developer", "Backend Developer", "Full Stack Developer"];
const CODING_LANGUAGES = ["Java", "C++", "Python", "JavaScript", "C#"];
const ROLE_SUGGESTIONS = ["Software Engineer", "Product Manager", "Data Analyst", "Data Scientist", "UX Designer", "Marketing Manager", "Financial Analyst", "Business Analyst", "Teacher", "Mechanical Engineer", "Civil Engineer", "HR Manager"];
const INTERVIEW_FLOW_STAGES = {
  HR: ["Introduction & career story", "Role motivation", "Behavioral · STAR", "Collaboration & conflict", "Strengths & growth"],
  Technical: ["Core role concepts", "Applied problem-solving", "Debugging & edge cases", "Design & trade-offs", "Role-specific depth"],
};
const RUNNER_LANGUAGE_IDS = { Java: "java", "C++": "cpp", Python: "python", JavaScript: "javascript", "C#": "csharp" };
const getQuestionText = (item) => typeof item === "string" ? item : item?.question || "";
const ensureJavaUtilityImport = (source) => {
  if (!source || /^\s*import\s+java\.util\.\*\s*;/m.test(source)) return source || "";
  const packageDeclaration = /^[ \t]*package\s+[^;]+;[ \t]*(?:\r?\n|$)/m.exec(source);
  const insertAt = packageDeclaration ? packageDeclaration.index + packageDeclaration[0].length : 0;
  return `${source.slice(0, insertAt)}import java.util.*;\n${source.slice(insertAt)}`;
};
const getCodingStarter = (item, language) => {
  const source = ensureHelperRegion(item?.starterCode || "", RUNNER_LANGUAGE_IDS[language]);
  if (language !== "Java") return source;
  const withImport = ensureJavaUtilityImport(source);
  const helperBegin = /^[ \t]*\/\/[ \t]*BEGIN HELPERS[ \t]*$/m.exec(withImport);
  if (helperBegin) {
    const endPattern = /^[ \t]*\/\/[ \t]*END HELPERS[ \t]*$/gm;
    endPattern.lastIndex = helperBegin.index + helperBegin[0].length;
    const helperEnd = endPattern.exec(withImport);
    if (!helperEnd) return withImport;
    const bodyStart = withImport.indexOf("\n", helperBegin.index + helperBegin[0].length) + 1;
    if (withImport.slice(bodyStart, helperEnd.index).trim()) return withImport;
    const lineStart = withImport.lastIndexOf("\n", helperBegin.index - 1) + 1;
    const indent = `${withImport.slice(lineStart, helperBegin.index).match(/^[ \t]*/)?.[0] || ""}    `;
    return `${withImport.slice(0, bodyStart)}${indent}// Add optional static helper methods here.\n${withImport.slice(helperEnd.index)}`;
  }
  if (!/\bclass\s+Solution\b/.test(withImport)) return withImport;
  const driverStart = /^[ \t]*\/\/[ \t]*BEGIN DRIVER[ \t]*$/m.exec(withImport)?.index ?? withImport.length;
  const solutionEnd = withImport.lastIndexOf("}", driverStart);
  if (solutionEnd < 0) return withImport;
  const lineStart = withImport.lastIndexOf("\n", solutionEnd - 1) + 1;
  const indent = withImport.slice(lineStart, solutionEnd).match(/^[ \t]*/)?.[0] || "";
  const helperIndent = `${indent}    `;
  const helperSection = `\n${helperIndent}// BEGIN HELPERS\n${helperIndent}// Optional static helper methods go here.\n${helperIndent}// END HELPERS\n${indent}`;
  return `${withImport.slice(0, solutionEnd)}${helperSection}${withImport.slice(solutionEnd)}`;
};
const getCodingTestCases = (item) => Array.isArray(item?.testCases) && item.testCases.length
  ? item.testCases
  : item?.exampleInput != null ? [{ input: item.exampleInput, output: item.exampleOutput || "" }] : [];

const getSavedInterviewSession = (codingMode, practiceMode) => {
  try {
    if (codingMode && new URLSearchParams(window.location.search).has("newSession")) {
      sessionStorage.removeItem(INTERVIEW_SESSION_KEY + (practiceMode ? ":practice" : ":coding"));
      window.history.replaceState(window.history.state, "", window.location.pathname);
      return null;
    }
    const savedSession =
      (codingMode ? sessionStorage : localStorage).getItem(
        codingMode ? INTERVIEW_SESSION_KEY + (practiceMode ? ":practice" : ":coding") : INTERVIEW_SESSION_KEY
      );

    if (!savedSession) {
      return null;
    }

    return JSON.parse(savedSession);
  } catch (error) {
    console.log(
      "Could not restore interview session:",
      error
    );

    (codingMode ? sessionStorage : localStorage).removeItem(
      codingMode ? INTERVIEW_SESSION_KEY + (practiceMode ? ":practice" : ":coding") : INTERVIEW_SESSION_KEY
    );

    return null;
  }
};

function Interview({ onBackToDashboard, onReport, codingMode = false, practiceMode = false, configured = false, initialFile = null, active = false, onBegin }) {
  const startRequestId = useRef(crypto.randomUUID());
  const [profileDefaults] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user") || "{}"); } catch { return {}; }
  });
  const config = configured ? (() => { try { return JSON.parse(sessionStorage.getItem("acevia-interview-config") || "{}"); } catch { return {}; } })() : {};

  const storedSession = getSavedInterviewSession(codingMode, practiceMode);
  const codingSelection = (()=>{try{return JSON.parse(sessionStorage.getItem("acevia-coding-selection") || "{}");}catch{return {};}})();
  const candidateSession = codingMode
    ? active && storedSession?.interviewType === "Coding" ? storedSession : null
    : storedSession?.interviewType !== "Coding" ? storedSession : null;
  // Old sessions may contain a driver-only or malformed starter. Preserve the
  // original draft separately and reload the server's corrected scaffold.
  const invalidSavedCoding = candidateSession?.showQuestions &&
    (codingMode && (!candidateSession.questions?.length || candidateSession.questions.some(q => !q?.leetcodeId)) ||
      candidateSession.questions?.some(q => !hasFunctionScaffold(q?.starterCode, q?.functionName)) ||
      (candidateSession.answer && !hasFunctionScaffold(candidateSession.answer,
        candidateSession.questions?.[candidateSession.currentQuestion || 0]?.functionName)));
  const savedSession = invalidSavedCoding
    ? { ...candidateSession, showQuestions: false, questions: [], answer: "", codingDrafts: {}, currentQuestion: 0 }
    : candidateSession;
  useEffect(() => {
    if (invalidSavedCoding) {
      try {
        sessionStorage.setItem("acevia-invalid-coding-draft", JSON.stringify(candidateSession));
      } catch { /* Storage may be full. */ }
    }
  }, [invalidSavedCoding, candidateSession]);

  const [interviewType, setInterviewType] =
    useState(
      codingMode ? "Coding" : configured ? (config.category === "HR Interview" || config.category === "Behavioral Interview" ? "HR" : "Technical") : savedSession?.interviewType || ""
    );

  const [role, setRole] =
    useState(
      codingMode ? savedSession?.role || (active && CODING_ROLES.includes(codingSelection.role) ? codingSelection.role : "") || (CODING_ROLES.includes(profileDefaults.candidateProfile?.role) ? profileDefaults.candidateProfile.role : CODING_ROLE) : configured ? config.role || "" : savedSession?.role || ""
    );

  const [codingLanguage, setCodingLanguage] = useState(
    savedSession?.codingLanguage || (codingMode && active && CODING_LANGUAGES.includes(codingSelection.codingLanguage) ? codingSelection.codingLanguage : "") || (codingMode ? ({java:"Java",cpp:"C++",python:"Python",javascript:"JavaScript",csharp:"C#"})[profileDefaults.studyPlanLanguage] : null) || "Java"
  );
  const [resumeFile, setResumeFile] = useState(initialFile);
  const [resumeFileError, setResumeFileError] = useState("");
  const resumeContextInputRef = useRef(null);

  const selectInterviewType = (type) => {
    if (codingMode || type === "Coding") return;
    setInterviewType(type);
    setResumeFileError("");
    setResumeFile(null);
  };

  const selectResumeContext = (file) => {
    setResumeFileError("");
    if (!file) {
      setResumeFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setResumeFileError("Resume must be 5 MB or smaller.");
      setResumeFile(null);
      return;
    }
    if (!/\.(pdf|docx)$/i.test(file.name)) {
      setResumeFileError("Choose a PDF or DOCX resume.");
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  };

  const handleAnswerEditorKeyDown = (event) => {
    if (interviewType !== "Coding") return;
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      runCodingCode();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const editor = event.currentTarget;
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      const nextAnswer = `${answer.slice(0, start)}    ${answer.slice(end)}`;
      setAnswer(nextAnswer);
      requestAnimationFrame(() => editor.setSelectionRange(start + 4, start + 4));
    }
  };

  const [started, setStarted] =
    useState(
      savedSession?.started || false
    );

  const [showQuestions, setShowQuestions] =
    useState(
      savedSession?.showQuestions || false
    );

  const [interviewId, setInterviewId] =
    useState(
      savedSession?.interviewId || null
    );

  // ==========================================
  // QUESTIONS
  // ==========================================

  const [questions, setQuestions] =
    useState(
      savedSession?.questions || []
    );

  const [questionsLoading, setQuestionsLoading] =
    useState(false);
  const [currentQuestion, setCurrentQuestion] =
    useState(
      savedSession?.currentQuestion || 0
    );

  // ==========================================
  // ANSWER
  // ==========================================

  const [answer, setAnswer] =
    useState(
      savedSession?.answer || ""
    );
  const [codingStdin, setCodingStdin] = useState(savedSession?.codingStdin || "");
  const [customCodingOutput,setCustomCodingOutput]=useState("");
  const [codingTestIndex, setCodingTestIndex] = useState(0);
  const [codingRuns, setCodingRuns] = useState(savedSession?.codingRuns || {});
  const [reviewQuestions, setReviewQuestions] = useState(savedSession?.reviewQuestions || []);
  const [attemptedQuestions, setAttemptedQuestions] = useState(savedSession?.attemptedQuestions || []);
  const [submitConfirm, setSubmitConfirm] = useState(false);
  const refreshedCodingSession = useRef(null);
  useEffect(() => {
    if (!active || !codingMode || !interviewId || !showQuestions ||
        refreshedCodingSession.current === interviewId) return;
    refreshedCodingSession.current = interviewId;
    let cancelled = false;
    fetch(`${API_URL}/api/coding/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ interviewId, codingLanguage, role }),
    }).then(async response => {
      if (!response.ok) return;
      const data = await response.json();
      if (cancelled || !Array.isArray(data.questions)) return;
      if (data.questions.length === 3 && data.questions.every(q => q.leetcodeId)) {
        setQuestions(previous => previous.every(q => data.questions.some(item => item.id === q.id))
          ? previous.map(q => ({ ...q, ...data.questions.find(item => item.id === q.id) }))
          : previous);
      }
    }).catch(() => {});
    return () => { cancelled = true; refreshedCodingSession.current = null; };
  }, [active, codingMode, interviewId, showQuestions, codingLanguage, role]);
  const runLock = useRef(false);
  const revisions = useRef({});

  const [codingDiagnostics,setCodingDiagnostics]=useState({});
  const codingOutput = codingRuns[currentQuestion]?.output || null;
  const codingRunError = codingRuns[currentQuestion]?.error || "";
  const setCodingOutput = output => setCodingRuns(runs => ({ ...runs, [currentQuestion]: { ...runs[currentQuestion], output } }));
  const setCodingRunError = error => setCodingRuns(runs => ({ ...runs, [currentQuestion]: { ...runs[currentQuestion], error } }));
  const [codingRunning, setCodingRunning] = useState(false);
  const [runningQuestion, setRunningQuestion] = useState(null);
  const [fullscreenWarning,setFullscreenWarning] = useState(false);
  const [fullscreenReady,setFullscreenReady] = useState(()=>Boolean(document.fullscreenElement));
  const [focusWarning,setFocusWarning] = useState(false);
  const [exitConfirm,setExitConfirm] = useState(false);
  useEffect(() => {
    if (!active || !practiceMode) return;
    const key = event => {
      const editing = event.target instanceof Element && Boolean(event.target.closest("input,textarea,[contenteditable=true],.cm-editor"));
      if (event.repeat || event.ctrlKey || event.metaKey || event.shiftKey || event.key.toLowerCase() !== "f" || (editing && !event.altKey)) return;
      if (!document.fullscreenEnabled) return;
      event.preventDefault();
      const request = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      request?.catch(() => {});
    };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); };
  }, [active, practiceMode]);
  const preparing = useRef(false);
  useEffect(() => {
    if (!active || !codingMode || practiceMode) return;
    const sync = () => {
      setFullscreenReady(Boolean(document.fullscreenElement));
      setFullscreenWarning(Boolean(document.fullscreenEnabled && !document.fullscreenElement));
    };
    const hidden = () => { if (document.hidden) { setFocusWarning(true); log("tab-hidden"); } };
    const blur = () => { setFocusWarning(true); log("window-blur"); };
    const escape = event => {
      if(event.key==="Escape"&&!event.repeat&&!document.fullscreenElement){
        setFocusWarning(true);
        log("escape");
      }
    };
    function log(kind) {
      if (!interviewId) return;
      fetch(`${API_URL}/api/interviews/${interviewId}/integrity`, {method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${getToken()}`},body:JSON.stringify({kind})}).catch(()=>{});
    }
    const full = () => { sync(); if (!document.fullscreenElement) log("fullscreen-exit"); };
    sync();
    document.addEventListener("fullscreenchange",full);
    document.addEventListener("visibilitychange",hidden);
    window.addEventListener("blur",blur);
    window.addEventListener("keydown",escape);
    return () => {document.removeEventListener("fullscreenchange",full);document.removeEventListener("visibilitychange",hidden);window.removeEventListener("blur",blur);window.removeEventListener("keydown",escape);};
  },[active,codingMode,practiceMode,interviewId]);
  const [codingDrafts, setCodingDrafts] = useState(savedSession?.codingDrafts || {});
  const [completedCodingQuestions, setCompletedCodingQuestions] = useState(savedSession?.completedCodingQuestions || []);

  useEffect(() => {
    if (interviewType !== "Coding" || codingLanguage !== "Java" || !answer) return;
    const answerWithJavaImports = ensureJavaUtilityImport(answer);
    if (answerWithJavaImports !== answer) {
      const timer = window.setTimeout(() => setAnswer(answerWithJavaImports), 0);
      return () => window.clearTimeout(timer);
    }
  }, [interviewType, codingLanguage, answer]);

  useEffect(() => {
    if (interviewType !== "Coding" || !answer || !questions[currentQuestion]) return;
    const timer = window.setTimeout(() => setCodingDrafts((drafts) => drafts[currentQuestion] === answer
      ? drafts : { ...drafts, [currentQuestion]: answer }), 0);
    return () => window.clearTimeout(timer);
  }, [interviewType, questions, currentQuestion, answer]);

  // ==========================================
  // EVALUATION
  // ==========================================

  const [completed, setCompleted] =
    useState(
      savedSession?.completed || false
    );

  const [evaluation, setEvaluation] =
    useState(
      savedSession?.evaluation || null
    );

  // ==========================================
  // GENERAL STATE
  // ==========================================

  const [error, setError] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  // ==========================================
  // CAMERA + MICROPHONE
  // ==========================================

  const videoRef = useRef(null);

  const answersRef = useRef(savedSession?.answers || []);
  const [savedAnswers, setSavedAnswers] = useState(savedSession?.answers || []);

  const streamRef = useRef(null);

  const [cameraActive, setCameraActive] =
    useState(false);

  const [cameraError, setCameraError] =
    useState("");

  const [micActive, setMicActive] =
    useState(false);

  const [micError, setMicError] =
    useState("");

  // ==========================================
  // SPEECH TO TEXT
  // ==========================================

  const recognitionRef = useRef(null);

  const [isListening, setIsListening] =
    useState(false);

  const [speechSupported] =
    useState(() => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));

  const [speechError, setSpeechError] =
    useState("");

  // ==========================================
  // SAVE INTERVIEW SESSION
  // ==========================================

  useEffect(() => {

    const hasActiveInterview =
      Boolean(interviewId) ||
      started ||
      showQuestions ||
      completed;

    if (!hasActiveInterview) {
      return;
    }

    const session = {
      interviewType,
      codingLanguage,
      role,
      started,
      showQuestions,
      interviewId,
      questions,
      currentQuestion,
      answer,
      codingDrafts,
      completedCodingQuestions,
      codingRuns,
      reviewQuestions,
      attemptedQuestions,
      codingStdin,
      completed,
      evaluation,
      answers: answersRef.current,
    };

    try {

      (codingMode ? sessionStorage : localStorage).setItem(
        codingMode ? INTERVIEW_SESSION_KEY + (practiceMode ? ":practice" : ":coding") : INTERVIEW_SESSION_KEY,
        JSON.stringify(session)
      );

    } catch (error) {

      console.log(
        "Could not save interview session:",
        error
      );

    }

  }, [
    interviewType,
    codingLanguage,
    role,
    started,
    showQuestions,
    interviewId,
    questions,
    currentQuestion,
    answer,
    codingDrafts,
    completedCodingQuestions,
    codingRuns,
    reviewQuestions,
    attemptedQuestions,
    codingStdin,
    completed,
    evaluation,
    codingMode,
    practiceMode,
  ]);

  // ==========================================
  // SPEECH RECOGNITION SETUP
  // ==========================================

  useEffect(() => {

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {

      console.log(
        "Speech recognition is not supported."
      );

      return;
    }

    const recognition =
      new SpeechRecognition();

    recognition.continuous = true;

    recognition.interimResults = true;

    recognition.lang = "en-US";

    recognition.onstart = () => {

      console.log(
        "Speech recognition started"
      );

      setIsListening(true);

      setSpeechError("");

    };

    recognition.onresult = (event) => {

      let finalTranscript = "";

      let interimTranscript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {

        const transcript =
          event.results[i][0].transcript;

        if (
          event.results[i].isFinal
        ) {

          finalTranscript += transcript;

        } else {

          interimTranscript += transcript;

        }

      }

      if (finalTranscript) {

        setAnswer(
          (previousAnswer) => {

            const previous =
              previousAnswer.trim();

            if (!previous) {

              return finalTranscript.trim();

            }

            return (
              previous +
              " " +
              finalTranscript.trim()
            );

          }
        );

      }

      console.log(
        "Interim transcript:",
        interimTranscript
      );

    };

    recognition.onerror = (event) => {

      console.log(
        "Speech recognition error:",
        event.error
      );

      if (
        event.error ===
        "not-allowed"
      ) {

        setSpeechError(
          "Microphone permission was denied for speech recognition."
        );

      } else if (
        event.error ===
        "no-speech"
      ) {

        setSpeechError(
          "No speech detected. Please speak clearly."
        );

      } else if (
        event.error ===
        "audio-capture"
      ) {

        setSpeechError(
          "Microphone could not be accessed."
        );

      } else if (
        event.error !==
        "aborted"
      ) {

        setSpeechError(
          `Speech recognition error: ${event.error}`
        );

      }

      setIsListening(false);

    };

    recognition.onend = () => {

      console.log(
        "Speech recognition ended"
      );

      setIsListening(false);

    };

    recognitionRef.current =
      recognition;

    return () => {

      if (recognitionRef.current) {

        try {

          recognitionRef.current.stop();

        } catch (error) {

          console.log(
            "Speech cleanup error:",
            error
          );

        }

        recognitionRef.current = null;

      }

    };

  }, []);

  // ==========================================
  // ATTACH CAMERA STREAM
  // ==========================================

  useEffect(() => {

    if (
      cameraActive &&
      videoRef.current &&
      streamRef.current
    ) {

      videoRef.current.srcObject =
        streamRef.current;

      videoRef.current
        .play()
        .catch((error) => {

          console.log(
            "Video play error:",
            error
          );

        });

    }

  }, [cameraActive]);

  // ==========================================
  // START CAMERA + MICROPHONE
  // ==========================================

  const startCamera = async () => {

    setCameraError("");

    setMicError("");

    if (
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {

      setCameraError(
        "Camera and microphone are not supported by this browser."
      );

      return;

    }

    // Already running

    if (streamRef.current) {

      setCameraActive(true);

      const audioTrack =
        streamRef.current
          .getAudioTracks()[0];

      if (audioTrack) {

        setMicActive(
          audioTrack.enabled
        );

      }

      return;

    }

    try {

      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: {
            width: {
              ideal: 1280,
            },

            height: {
              ideal: 720,
            },

            facingMode: "user",
          },

          audio: true,
        });

      streamRef.current =
        stream;

      // Microphone

      const audioTrack =
        stream.getAudioTracks()[0];

      if (audioTrack) {

        audioTrack.enabled = true;

        setMicActive(true);

        console.log(
          "Microphone started successfully"
        );

      } else {

        setMicActive(false);

        setMicError(
          "Microphone was not found."
        );

      }

      // Camera

      setCameraActive(true);

      console.log(
        "Camera and microphone started successfully"
      );

    } catch (error) {

      console.log(
        "Camera/Microphone error:",
        error
      );

      setCameraActive(false);

      setMicActive(false);

      if (
        error.name ===
        "NotAllowedError"
      ) {

        setCameraError(
          "Camera or microphone permission was denied. Please allow access."
        );

      } else if (
        error.name ===
        "NotFoundError"
      ) {

        setCameraError(
          "Camera or microphone was not found on this device."
        );

      } else if (
        error.name ===
        "NotReadableError"
      ) {

        setCameraError(
          "Camera or microphone is already being used by another application."
        );

      } else {

        setCameraError(
          "Unable to access the camera or microphone."
        );

      }

    }

  };

  // ==========================================
  // TOGGLE MICROPHONE
  // ==========================================

  const toggleMicrophone = () => {

    if (!streamRef.current) {

      setMicError(
        "Microphone is not started yet."
      );

      return;

    }

    const audioTrack =
      streamRef.current
        .getAudioTracks()[0];

    if (!audioTrack) {

      setMicError(
        "No microphone track was found."
      );

      return;

    }

    audioTrack.enabled =
      !audioTrack.enabled;

    setMicActive(
      audioTrack.enabled
    );

    if (
      !audioTrack.enabled &&
      isListening
    ) {

      stopListening();

    }

    setMicError("");

  };

  // ==========================================
  // START SPEECH
  // ==========================================

  const startListening = () => {

    setSpeechError("");

    if (!speechSupported) {

      setSpeechError(
        "Speech-to-text is not supported. Please use Chrome or Edge."
      );

      return;

    }

    if (!micActive) {

      setSpeechError(
        "Please turn on the microphone first."
      );

      return;

    }

    if (!recognitionRef.current) {

      setSpeechError(
        "Speech recognition is not available."
      );

      return;

    }

    try {

      recognitionRef.current.start();

      console.log(
        "Listening started"
      );

    } catch (error) {

      console.log(
        "Speech start error:",
        error
      );

      if (
        error.name ===
        "InvalidStateError"
      ) {

        setSpeechError(
          "Speech recognition is already running."
        );

      } else {

        setSpeechError(
          "Unable to start speech recognition."
        );

      }

    }

  };

  // ==========================================
  // STOP SPEECH
  // ==========================================

  const stopListening = () => {

    if (!recognitionRef.current) {

      return;

    }

    try {

      recognitionRef.current.stop();

      setIsListening(false);

      console.log(
        "Listening stopped"
      );

    } catch (error) {

      console.log(
        "Speech stop error:",
        error
      );

    }

  };

  // ==========================================
  // STOP CAMERA + MICROPHONE
  // ==========================================

  const stopCamera = () => {

    // Stop speech

    if (recognitionRef.current) {

      try {

        recognitionRef.current.stop();

      } catch (error) {

        console.log(
          "Speech stop error:",
          error
        );

      }

    }

    setIsListening(false);

    // Stop media tracks

    if (streamRef.current) {

      streamRef.current
        .getTracks()
        .forEach((track) => {

          track.stop();

        });

      streamRef.current = null;

    }

    if (videoRef.current) {

      videoRef.current.srcObject =
        null;

    }

    setCameraActive(false);

    setMicActive(false);

  };

  useEffect(() => () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Recognition may already have stopped as the page unmounts.
      }
      recognitionRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  // ==========================================
  // GENERATE AI QUESTIONS
  // ==========================================

  const generateQuestions = async () => {

    setQuestionsLoading(true);

    setError("");

    const token =
      getToken();

    if (!token) {

      setError(
        "Please login first."
      );

      setQuestionsLoading(false);

      return false;

    }

    if (!interviewId) {

      setError(
        "Interview ID not found."
      );

      setQuestionsLoading(false);

      return false;

    }

    if (!API_URL) {

      setError(
        "API URL is not configured."
      );

      setQuestionsLoading(false);

      return false;

    }

    try {

      console.log(
        "Generating AI questions..."
      );

      const generationFields = {
        role,
        interviewType,
        codingLanguage,
        interviewId,
        difficulty: configured ? ({ Beginner: "Easy", Intermediate: "Medium", Advanced: "Hard" }[config.difficulty] || "Medium") : "Medium",
        context: configured ? [config.category, config.level, config.company, config.description, config.topics, config.goals].filter(Boolean).join("\n").slice(0, 4500) : "",
        count: interviewType === "Coding" ? 3 : 5,
      };
      let requestBody = JSON.stringify(generationFields);
      const requestHeaders = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };
      if (resumeFile && interviewType !== "Coding") {
        const formData = new FormData();
        formData.append("role", role);
        formData.append("interviewType", interviewType);
        formData.append("interviewId", interviewId);
        formData.append("difficulty", generationFields.difficulty);
        formData.append("context", generationFields.context);
        formData.append("count", String(generationFields.count));
        formData.append("resume", resumeFile);
        requestBody = formData;
        delete requestHeaders["Content-Type"];
      }

    const response =
        await fetch(
          `${API_URL}${interviewType === "Coding" ? "/api/coding/session" : "/api/ai/generate"}`,
          {
            method: "POST",
            headers: requestHeaders,
            body: requestBody,
          }
        );

      const data =
        await response.json();

      console.log(
        "Questions response:",
        data
      );

      if (!response.ok) {
        setError(interviewType === "Coding" && response.status === 503 && data.message
          ? data.message : preparationError(response.status, interviewType === "Coding"));

        setQuestionsLoading(false);

        return false;

      }

      if (
        !Array.isArray(
          data.questions
        ) ||
        data.questions.length === 0
      ) {

        setError(
          "AI did not return any questions."
        );

        setQuestionsLoading(false);

        return false;

      }

      const generatedQuestions = data.questions
        .map((item) => {
          if (interviewType === "Coding") {
            if (typeof item === "string") return { question: item, category: "Coding challenge", starterCode: "" };
            return { ...item, question: item?.question || "", category: item?.category || "Coding challenge" };
          }
          if (typeof item === "string") return { question: item, category: "Interview question" };
          return { question: item?.question || "", category: item?.category || "Interview question" };
        })
        .filter((item) => interviewType === "Coding"
          ? typeof item?.question === "string" && item.question.trim()
          : typeof item?.question === "string" && item.question.trim());

      if (interviewType === "Coding" && generatedQuestions.length !== 3) {
        setError("The AI could not prepare all 3 coding problems. Please try again.");
        setQuestionsLoading(false);
        return false;
      }

      if (generatedQuestions.length === 0) {
        setError("AI did not return any usable questions. Please try again.");
        setQuestionsLoading(false);
        return false;
      }

      setQuestions(generatedQuestions);

      setCurrentQuestion(0);
      if (interviewType === "Coding") {
        setCompletedCodingQuestions([]);
        const firstStarter = getCodingStarter(generatedQuestions[0], codingLanguage);
        setAnswer(firstStarter);
        setCodingDrafts({ 0: firstStarter });
        const firstTestCase = getCodingTestCases(generatedQuestions[0])[0];
        setCodingStdin(firstTestCase?.input ?? generatedQuestions[0]?.exampleInput ?? "");
        setCodingTestIndex(0);
        setCodingOutput(null);
        setCodingRunError("");
      }

      console.log(
        "AI questions generated:",
        generatedQuestions
      );

      setQuestionsLoading(false);

      return true;

    } catch (error) {

      console.log(
        "Generate questions error:",
        error
      );

      setError(
        "Server error while generating AI questions."
      );

      setQuestionsLoading(false);

      return false;

    }

  };

  // ==========================================
  // START INTERVIEW
  // ==========================================

  const startInterview = async () => {

    setError("");

    if (
      !interviewType ||
      !role.trim() || role.trim().length > 80 ||
      (interviewType === "Coding" && !codingLanguage)
    ) {

      setError("Choose an interview type and enter a role (up to 80 characters). For coding, also choose a language.");

      return;

    }

    const token =
      getToken();

    if (!token) {

      setError(
        "Please login first."
      );

      return;

    }

    if (!API_URL) {

      setError(
        "API URL is not configured."
      );

      return;

    }

    setLoading(true);
    answersRef.current = [];

    try {

      const response =
        await fetch(
          `${API_URL}/api/interviews`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",

              Authorization:
                `Bearer ${token}`,
            },

            body: JSON.stringify({
              startRequestId: startRequestId.current,
              interviewType,
              role,
              codingLanguage: interviewType === "Coding" ? codingLanguage : "",
              practiceMode,
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {

        const message = data.error || data.message || "Failed to start interview.";
        setError(response.status === 404
          ? `${message} (${API_URL}${data.path || "/api/interviews"})`
          : message);

        setLoading(false);

        return;

      }

      setInterviewId(
        data.interview._id
      );

      setStarted(true);

      console.log(
        "Interview created:",
        data.interview
      );

    } catch (error) {

      console.log(
        "Start interview error:",
        error
      );

      setError(
        "Server error. Please make sure the backend is running."
      );

    }

    setLoading(false);

  };

  const runCodingCode = async () => {

    if (runLock.current) return null;
    const revision = revisions.current[currentQuestion] || 0;
    setCodingRunError("");
    setCodingOutput(null);
    if (!API_URL) {
      setCodingRunError("The app server is not configured.");
      return null;
    }
    const testCases = getCodingTestCases(questions[currentQuestion]).map((testCase) => ({
      input: String(testCase.input ?? ""),
      output: String(testCase.output ?? ""),
    }));
    if (!testCases.length) {
      setCodingRunError("This problem has no test cases. Generate the interview again.");
      return null;
    }
    if (!answer.trim()) {
      setCodingRunError("Write your function first, then run it.");
      return null;
    }
    setCodingRunError("");
    setCodingOutput(null);
    runLock.current = true;
    setCodingRunning(true);
    setRunningQuestion(currentQuestion);
    try {
      const response = await fetch(`${API_URL}/api/code/run-tests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          language: RUNNER_LANGUAGE_IDS[codingLanguage],
          code: answer,
          testCases,
          submission: {source: practiceMode ? "Coding Practice" : "Coding Interview", interviewId, problemId: questions[currentQuestion].id, requestId: crypto.randomUUID()},
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not run this code.");
      if ((revisions.current[currentQuestion] || 0) !== revision) return null;
      setCodingOutput(data);
      setCodingDiagnostics(previous=>({...previous,[currentQuestion]:data.results?.find(r=>r.compileOutput)?.compileOutput||""}));
      if (data.results?.length === testCases.length && data.results.length > 0 && data.results.every((testCase) => testCase.accepted)) {
        setCompletedCodingQuestions((done) => done.includes(currentQuestion) ? done : [...done, currentQuestion]);
      }
      return data;
    } catch (runError) {
      if ((revisions.current[currentQuestion] || 0) === revision) setCodingRunError(runError.message || "Could not run this code.");
      return null;
    } finally {
      runLock.current = false;
      setCodingRunning(false);
      setRunningQuestion(null);
    }
  };

  const goToCodingQuestion = (index) => {
    if (index < 0 || index >= questions.length || index === currentQuestion || loading) return;
    const nextQuestion = questions[index];
    const nextAnswer = Object.prototype.hasOwnProperty.call(codingDrafts, index)
      ? codingDrafts[index]
      : getCodingStarter(nextQuestion, codingLanguage);
    setCodingDrafts((drafts) => ({ ...drafts, [currentQuestion]: answer }));
    setCurrentQuestion(index);
    setAnswer(nextAnswer);
    setCodingStdin(getCodingTestCases(nextQuestion)[0]?.input ?? nextQuestion?.exampleInput ?? "");
    setCodingTestIndex(0);
    setError("");
  };

  const updateCodingAnswer = nextAnswer => {

    if (nextAnswer === answer) return;
    revisions.current[currentQuestion] = (revisions.current[currentQuestion] || 0) + 1;
    setAnswer(nextAnswer);
    setCodingDrafts(drafts => ({ ...drafts, [currentQuestion]: nextAnswer }));
    const changed = nextAnswer !== getCodingStarter(questions[currentQuestion], codingLanguage);
    setAttemptedQuestions(list => changed ? (list.includes(currentQuestion) ? list : [...list, currentQuestion]) : list.filter(i => i !== currentQuestion));
    setCompletedCodingQuestions(list => list.filter(i => i !== currentQuestion));
    setCodingOutput(null);
    setCodingRunError("");
  };

  const submitCodingAssessment = async () => {
    if (loading || !attemptedQuestions.length) return;
    setLoading(true);
    setError("");
    try {
      const drafts = attemptedQuestions.map(index => ({ index, code: index === currentQuestion ? answer : codingDrafts[index] || "" }));
      const response = await fetch(`${API_URL}/api/interviews/${interviewId}/coding-assessment`, {
        method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ drafts, review: reviewQuestions }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(apiError(data, response.status, "Could not save the assessment."));
      answersRef.current = data.interview.answers || [];
      setSavedAnswers(answersRef.current);
      const evaluated = await evaluateInterview();
      if (evaluated) setSubmitConfirm(false);
    } catch (err) {
      setError(err.message || "Could not submit the assessment.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // CONTINUE TO QUESTIONS
  // ==========================================

  const continueToQuestions = async () => {

    setError("");

    setSpeechError("");

    // Text rounds do not require camera or microphone access.
    if (interviewType !== "Coding" && !configured) {
      await startCamera();
    }

    // Generate AI questions

    const success =
      await generateQuestions();

    if (success) {

      setShowQuestions(true);

      setCurrentQuestion(0);

      if (interviewType !== "Coding") setAnswer("");

    }

  };

  // ==========================================
  // SUBMIT ANSWER
  // ==========================================

  const submitAnswer = async (continueWithoutPassingTests = false) => {

    setError("");

    // Stop speech recognition

    if (isListening) {

      stopListening();

    }

    if (!answer.trim()) {

      setError(
        "Please enter or speak your answer."
      );

      return;

    }

    const token =
      getToken();

    if (!token) {

      setError(
        "Please login first."
      );

      return;

    }

    if (!interviewId) {

      setError(
        "Interview ID not found."
      );

      return;

    }

    if (!API_URL) {

      setError(
        "API URL is not configured."
      );

      return;

    }

    if (interviewType === "Coding" && !continueWithoutPassingTests) {
      const testRun = codingOutput?.accepted ? codingOutput : await runCodingCode();
      if (!testRun?.accepted) {
        const passed = testRun?.passedCount || 0;
        const total = testRun?.results?.length || getCodingTestCases(questions[currentQuestion]).length;
        setError(testRun ? `Fix the failing test cases before submitting (${passed}/${total} passed).` : "The solution could not be verified. Fix the error and run the tests again.");
        return;
      }
    }

    setLoading(true);

    try {

      const response =
        await fetch(
          `${API_URL}/api/interviews/${interviewId}/answer`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",

              Authorization:
                `Bearer ${token}`,
            },

            body: JSON.stringify({
              question: getQuestionText(questions[currentQuestion]),

              answer:
                answer,
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {

        setError(
          data.error ||
            data.message ||
            "Failed to save answer."
        );

        setLoading(false);

        return;

      }

      answersRef.current = data.interview.answers || answersRef.current;
      setSavedAnswers(answersRef.current);

      console.log(
        "Answer saved:",
        data.interview
      );

      // ========================================
      // LAST QUESTION
      // ========================================

      if (
        currentQuestion ===
        questions.length - 1
      ) {

        setAnswer("");

        await evaluateInterview();

      }

      // ========================================
      // NEXT QUESTION
      // ========================================

      else {

        const nextQuestion = questions[currentQuestion + 1];
        const nextAnswer = interviewType === "Coding"
          ? (codingDrafts[currentQuestion + 1] ?? getCodingStarter(nextQuestion, codingLanguage))
          : "";
        setCodingDrafts((drafts) => interviewType === "Coding"
          ? { ...drafts, [currentQuestion]: answer, [currentQuestion + 1]: nextAnswer }
          : drafts);
        setCurrentQuestion(currentQuestion + 1);
        setAnswer(nextAnswer);
        setCodingStdin(interviewType === "Coding" ? getCodingTestCases(nextQuestion)[0]?.input ?? nextQuestion?.exampleInput ?? "" : "");
        setCodingTestIndex(0);
        setCodingOutput(null);
        setCodingRunError("");

        setSpeechError("");

      }

    } catch (error) {

      console.log(
        "Submit answer error:",
        error
      );

      setError(
        "Server error. Please try again."
      );

    }

    setLoading(false);

  };

  // ==========================================
  // AI EVALUATION
  // ==========================================

  const evaluateInterview = async () => {

    const token =
      getToken();

    if (!token) {

      setError(
        "Please login first."
      );

      return;

    }

    if (!interviewId) {

      setError(
        "Interview ID not found."
      );

      return;

    }

    if (!API_URL) {

      setError(
        "API URL is not configured."
      );

      return;

    }

    try {

      console.log(
        "Starting AI evaluation..."
      );

      const response =
        await fetch(
          `${API_URL}/api/ai/evaluate`,
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
              Authorization:
                `Bearer ${token}`,
            },
            body: JSON.stringify({
              questions: questions.map(getQuestionText),
              interviewId,
              answers: answersRef.current,
              role,
              interviewType,
              codingLanguage,
            }),
          }
        );

      let data;

      try {

        data =
          await response.json();

      } catch (jsonError) {

        console.log(
          "Could not parse server response:",
          jsonError
        );

        setError(
          `Server returned an invalid response. Status: ${response.status}`
        );

        return;

      }

      console.log(
        "Evaluation response:",
        data
      );

      if (!response.ok) {

        setError(
          apiError(data, response.status, `AI evaluation failed. Status: ${response.status}`)
        );

        return;

      }

      setEvaluation(
        data.evaluation
      );

      const saveResponse = await fetch(`${API_URL}/api/interviews/${interviewId}/result`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ evaluationToken: data.evaluationToken }),
      });
      if (!saveResponse.ok) {
        const saveData = await saveResponse.json().catch(() => ({}));
        setError(apiError(saveData, saveResponse.status, "Interview completed, but the result could not be saved."));
        return;
      }

      setCompleted(true);
      if (onReport) {
        sessionStorage.setItem("reportSessionId", interviewId);
        onReport();
      }
      return true;

    } catch (error) {

      console.log(
        "Evaluation error:",
        error
      );

      setError(
        "Server error during AI evaluation."
      );

    }

  };
    // ==========================================
  // PRACTICE AGAIN
  // ==========================================

  const practiceAgain = () => {
    stopCamera();

    (codingMode ? sessionStorage : localStorage).removeItem(
      codingMode ? INTERVIEW_SESSION_KEY + (practiceMode ? ":practice" : ":coding") : INTERVIEW_SESSION_KEY
    );

    startRequestId.current = crypto.randomUUID();
    setInterviewType(codingMode ? "Coding" : "");
    setRole(codingMode ? CODING_ROLE : "");
    setResumeFile(null);
    setResumeFileError("");
    if (resumeContextInputRef.current) resumeContextInputRef.current.value = "";
    setStarted(false);
    setShowQuestions(false);
    setInterviewId(null);
      setQuestions([]);
      setCompletedCodingQuestions([]);
    answersRef.current = [];
    setCurrentQuestion(0);
    setAnswer("");
    setCodingDrafts({});
    setCodingStdin("");
    setCodingOutput(null);
    setCodingRunError("");
    setCompleted(false);
    setEvaluation(null);
    setError("");
    setCameraError("");
    setMicError("");
    setSpeechError("");
    setQuestionsLoading(false);
    setLoading(false);
  };

  // ==========================================
  // BACK TO DASHBOARD
  // ==========================================

  const handleBackToDashboard = (force) => {
    if (active && force !== true) { setExitConfirm(true); return; }
    if (codingMode && !practiceMode && interviewId) {
      fetch(`${API_URL}/api/interviews/${interviewId}/close-assessment`, {method:"POST",headers:{Authorization:`Bearer ${getToken()}`},keepalive:true}).catch(()=>{});
    }
    stopCamera();

    if (!codingMode) (codingMode ? sessionStorage : localStorage).removeItem(
      codingMode ? INTERVIEW_SESSION_KEY + (practiceMode ? ":practice" : ":coding") : INTERVIEW_SESSION_KEY
    );

    onBackToDashboard();
  };

  const currentCodingTests = interviewType === "Coding" ? getCodingTestCases(questions[currentQuestion]) : [];
  const selectedCodingTest = currentCodingTests[Math.min(codingTestIndex, Math.max(0, currentCodingTests.length - 1))];

  // ==========================================
  useEffect(() => {
    if (!active || showQuestions || preparing.current) return;
    if (!practiceMode && document.fullscreenEnabled && !document.fullscreenElement) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || preparing.current) return;
      preparing.current = true;
      (started ? continueToQuestions() : startInterview()).finally(() => { preparing.current = false; });
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, started, fullscreenWarning, fullscreenReady, practiceMode]);

  // UI
  // ==========================================

  return (
    <div className={`interview-page${codingMode ? " coding-setup-page" : ""}${active ? " assessment-page" : ""}`}>
      {active && !showQuestions && !completed && <div className="coding-preparation" role="status">
        <CodingPreparationArt/>
        <h1>Preparing your coding interview</h1><p>We're creating your personalized technical assessment. Get ready to demonstrate your problem-solving skills.</p>
        {(loading || questionsLoading) ? <><div className="prep-progress"/><small>{loading ? "Preparing your interview environment…" : "Generating and validating coding questions…"}</small></> : error ? <><p role="alert">{error}</p><button className="fw-button" onClick={()=>started ? continueToQuestions() : startInterview()}>Retry preparation</button></> : <button className="fw-primary" onClick={startInterview}>Prepare interview</button>}
        <button className="fw-button" onClick={handleBackToDashboard}>Exit session</button>
      </div>}

      <div className={`interview-container${interviewType === "Coding" && showQuestions ? " coding-interview-container" : ""}`}>

        {/* ================================== */}
        {/* TOP SECTION */}
        {/* ================================== */}

        {!active && !codingMode && <div className="interview-top">

          <button
            className="back-btn"
            onClick={
              handleBackToDashboard
            }
          >
            ← Dashboard
          </button>

          <h1>
            AI Interview
          </h1>

          <p>
            Practice your interview with
            our AI-powered platform.
          </p>

        </div>}

        {/* ================================== */}
        {/* INTERVIEW SETUP */}
        {/* ================================== */}

        {!active && !started && (
          <div className="interview-setup">

            <div className={`setup-card${codingMode ? " coding-config-card" : ""}`}>

              {!codingMode && <p className="setup-eyebrow">YOUR PRACTICE SESSION</p>}
              <h2>{configured ? "Review your text interview" : practiceMode ? "Coding practice" : codingMode ? "Coding interview" : "Choose your interview format"}</h2>

              <p>
                  {codingMode ? "Solve three coding problems in your chosen language and target role." : "Select an interview type and enter the role you want to practise for."}
              </p>

              {!codingMode && !configured && <div className="type-grid">

                {/* HR */}

                <button
                  className={
                    interviewType ===
                    "HR"
                      ? "type-card selected"
                      : "type-card"
                  }
                  type="button"
                  aria-pressed={interviewType === "HR"}
                  onClick={() => selectInterviewType("HR")}
                >
                  <span className="type-icon type-icon-hr">HR</span>
                  <div className="type-card-copy"><h3>HR Interview</h3><p>Behavioral questions, communication, and workplace scenarios.</p></div>
                  {interviewType === "HR" && <span className="type-selected-check">✓</span>}

                </button>

                {/* TECHNICAL */}

                <button
                  className={
                    interviewType ===
                    "Technical"
                      ? "type-card selected"
                      : "type-card"
                  }
                  type="button"
                  aria-pressed={interviewType === "Technical"}
                  onClick={() => selectInterviewType("Technical")}
                >
                  <span className="type-icon type-icon-technical">T</span>
                  <div className="type-card-copy"><h3>Technical Interview</h3><p>Concepts, system knowledge, and role-specific questions.</p></div>
                  {interviewType === "Technical" && <span className="type-selected-check">✓</span>}

                </button>

              </div>}

              {configured && <p>{config.category} · {role} · {config.difficulty} · Text</p>}
              {(interviewType === "HR" || interviewType === "Technical") && (
                <div className={`interview-flow-preview interview-flow-${interviewType.toLowerCase()}`}>
                  <div className="interview-flow-preview-heading">
                    <span className="interview-flow-preview-mark">{interviewType === "HR" ? "HR" : "T"}</span>
                    <div><strong>{interviewType === "HR" ? "HR interview flow" : "Technical interview flow"}</strong><small>{interviewType === "HR" ? "Practice clear, structured answers about your experience." : `Role-focused questions for ${role || "your chosen role"}, from fundamentals to design.`}</small></div>
                  </div>
                  <ol>{INTERVIEW_FLOW_STAGES[interviewType].map((stage, index) => <li key={stage}><span>{String(index + 1).padStart(2, "0")}</span>{stage}</li>)}</ol>
                  <p><span>5 questions</span><i /> One at a time <i /> Personalized AI feedback at the end</p>
                </div>
              )}

              {/* ROLE */}

              {!configured && <div className={`role-section${codingMode ? " coding-role-section" : ""}`}>

                <h2>{codingMode ? "Target role" : "What role are you preparing for?"}</h2>

                <p>
                  {codingMode ? "Choose the role your questions should focus on." : "Type any job title or field. The AI will tailor questions to this role."}
                </p>

                {codingMode ? <SearchableChoice label="Search target roles" value={role} onChange={setRole} options={CODING_ROLES}/> : <>
                  <input id="interview-role" aria-label="Target role" list="interview-role-suggestions" maxLength={80} placeholder="e.g. Product Manager, Nurse, UX Designer" value={role} onChange={(event) => setRole(event.target.value)} onBlur={(event) => setRole(event.target.value.trim())} />
                  <datalist id="interview-role-suggestions">{ROLE_SUGGESTIONS.map((roleSuggestion) => <option key={roleSuggestion} value={roleSuggestion} />)}</datalist>
                </>}

              </div>}

              {(interviewType === "HR" || interviewType === "Technical") && (
                <div className="interview-resume-context">
                  <div className="interview-resume-context-copy"><span>OPTIONAL PERSONALIZATION</span><strong>Tailor questions to your resume</strong><small>We’ll use your projects and skills to make questions more relevant.</small></div>
                  <input ref={resumeContextInputRef} className="interview-resume-context-input" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => { selectResumeContext(event.target.files?.[0] || null); event.target.value = ""; }} aria-label="Choose resume for personalized interview questions" />
                  {resumeFile ? <div className="interview-resume-selected"><span>✓</span><strong title={resumeFile.name}>{resumeFile.name}</strong><button type="button" onClick={() => { selectResumeContext(null); if (resumeContextInputRef.current) resumeContextInputRef.current.value = ""; }}>Remove</button></div> : <button type="button" className="interview-resume-upload-btn" onClick={() => resumeContextInputRef.current?.click()}>Choose resume <span>↑</span></button>}
                  {resumeFileError && <p className="interview-resume-context-error" role="alert">{resumeFileError}</p>}
                  <p className="interview-resume-privacy">PDF or DOCX · up to 5 MB. Extracted text is sent to the configured AI service for this interview and isn’t saved by the app.</p>
                </div>
              )}

              {interviewType === "Coding" && (
                <div className="role-section coding-language-section">
                  <h2>Choose your coding language</h2>
                  <p>Challenges and AI feedback will use this language.</p>
                  <SelectionGroup label="Programming language" options={CODING_LANGUAGES} value={codingLanguage} onChange={setCodingLanguage}/>
                  <div className="coding-session-note">
                    <div className="coding-setup-facts"><span><b>3</b> Coding problems</span><span><b>2 Easy + 1 Medium</b> Difficulty</span><span><b>Independent</b> Assessment</span></div>
                  </div>
                </div>
              )}
              {codingMode && !practiceMode && <p className="coding-session-note">We want you to experience a real technical interview. To keep the assessment authentic, hints, approaches, and solutions are not provided during this session. Trust your preparation and solve each problem independently.</p>}

              {/* ERROR */}

              {error && (
                <p className="interview-error">
                  {error}
                </p>
              )}

              {/* START */}

              <button
                className="start-interview-btn"
                onClick={codingMode ? ()=>onBegin?.(false,{role,codingLanguage}) : startInterview}
                disabled={loading}
              >
                {loading
                  ? "Starting..."
                  : "Start Interview →"}
              </button>
              {codingMode && storedSession?.showQuestions && !storedSession.completed && <button type="button" className="fw-button" onClick={()=>onBegin?.(true)}>Resume saved session</button>}

            </div>

          </div>
        )}

        {/* ================================== */}
        {/* INTERVIEW STARTED */}
        {/* ================================== */}

        {!active && started &&
          !showQuestions &&
          !completed && (

          <div className="interview-started">

            <div className="started-card">

              <div className="success-icon">
                ✓
              </div>

              <h2>
                Interview Started!
              </h2>

              <p>
                Your {interviewType}
                interview for{" "}
                <strong>
                  {role}
                </strong>{" "}
                has been created.
              </p>

              <p className="interview-id">
                Interview ID:{" "}
                {interviewId}
              </p>

              <button
                className="primary-btn"
                onClick={
                  continueToQuestions
                }
                disabled={
                  questionsLoading
                }
              >
                {questionsLoading
                  ? "🤖 Preparing AI Questions..."
                  : "Continue to Questions →"}
              </button>

              {error && (
                <p className="interview-error">
                  {error}
                </p>
              )}

            </div>

          </div>

        )}

        {/* ================================== */}
        {/* QUESTIONS */}
        {/* ================================== */}

        {showQuestions && !completed && interviewType === "Coding" && (!active || !fullscreenWarning) && (
          <CodingWorkspace
            toolbar={<>
              <div className="cw-toolbar-title"><button type="button" className="cw-icon-button" onClick={()=>setExitConfirm(true)} aria-label="Back to dashboard"><CodingIcon name="back"/></button><span className="cw-brand"><BrandMark/> Acevia</span><strong>{practiceMode ? "Coding Practice" : "Coding Interview"}</strong><span className="coding-language-chip">{codingLanguage}</span></div>
              <div className="coding-question-nav" aria-label="Choose a coding question">
                {questions.map((_, index) => <button type="button" key={index} className={["cw-question-button",index === currentQuestion && "is-current",completedCodingQuestions.includes(index) && "is-complete",attemptedQuestions.includes(index) && "is-attempted",reviewQuestions.includes(index) && "is-review"].filter(Boolean).join(" ")} aria-label={`Open question ${index + 1}${reviewQuestions.includes(index) ? ", marked for review" : ""}`} aria-current={index === currentQuestion ? "step" : undefined} onClick={() => goToCodingQuestion(index)} disabled={loading}>{index + 1}</button>)}
                <span>Question {currentQuestion + 1} of {questions.length}</span>
              </div>
              <div className="coding-toolbar-actions">
                <button type="button" className="cw-review-button" aria-pressed={reviewQuestions.includes(currentQuestion)} onClick={()=>setReviewQuestions(list=>list.includes(currentQuestion)?list.filter(i=>i!==currentQuestion):[...list,currentQuestion])}><CodingIcon name="bookmark"/> Review</button>
                <button type="button" className="coding-previous-question-btn" onClick={() => goToCodingQuestion(currentQuestion - 1)} disabled={currentQuestion===0 || loading}>← Previous</button>
                <button type="button" className="coding-run-button" onClick={runCodingCode} disabled={codingRunning || loading}><CodingIcon name="play"/>{codingRunning && runningQuestion === currentQuestion ? "Running tests…" : "Run tests"}</button>
                <button type="button" className="coding-next-question-btn" onClick={() => goToCodingQuestion(currentQuestion + 1)} disabled={currentQuestion===questions.length-1 || loading}>Save & next →</button>
                <button type="button" className="cw-submit-button" onClick={()=>setSubmitConfirm(true)} disabled={loading}>Submit assessment</button>
              </div>
            </>}
            description={<>
              <ProblemDetails key={currentQuestion} number={currentQuestion + 1} problem={{...questions[currentQuestion], question: getQuestionText(questions[currentQuestion])}} />


            </>}
            editor={<div className="coding-editor-window">
                    <div className="coding-file-bar"><span className="coding-file-dots"><i /><i /><i /></span><code>{codingLanguage === "Java" || codingLanguage === "C#" ? "Solution" : "solution"}.{({ Java: "java", "C++": "cpp", Python: "py", JavaScript: "js", "C#": "cs" })[codingLanguage]}</code><span>Function body + helper functions editable · Main locked</span></div>
                    <div className="coding-source-editor">
                      <CodeEditor
                        key={`coding-editor-${currentQuestion}-${codingLanguage}`}
                        language={RUNNER_LANGUAGE_IDS[codingLanguage]}
                        value={answer}
                        onChange={updateCodingAnswer}
                        diagnostic={codingDiagnostics[currentQuestion]||""}
                        onRun={runCodingCode}
                        lockOutsideSolution
                        ariaLabel={`${codingLanguage} coding interview editor`}
                        className="coding-interview-code"
                      />
                    </div>
                  </div>}
            results={<>
<div className="coding-compiler-grid">
                    <CustomTestPanel key={currentQuestion} cases={currentCodingTests} argumentTypes={questions[currentQuestion]?.argumentTypes} input={codingStdin} onInput={setCodingStdin} output={customCodingOutput} onRun={async()=>{
      try{
        const r=await fetch(`${API_URL}/api/code/run`,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${getToken()}`},body:JSON.stringify({language:RUNNER_LANGUAGE_IDS[codingLanguage],code:answer,stdin:codingStdin})});
        const d=await r.json();if(!r.ok)throw Error(d.message||"Could not run code.");
        setCustomCodingOutput([d.compileOutput,d.stdout,d.stderr].filter(Boolean).join("\n")||"Program finished with no output.");
      }catch(e){setCustomCodingOutput(e.message);}
    }}/>
<InlineTestResults results={codingOutput?.results||[]} error={codingRunError} running={codingRunning} runtime={codingOutput?.runtime}/>
                  </div>

              {error && <p className="interview-error" role="alert">{error}</p>}
              <p className="coding-review-note">Edit the visible solution file freely. The test driver stays locked. Drafts save automatically.</p>
            </>}
          />
        )}
        {active && fullscreenWarning && <CodingDialog title="Return to fullscreen" onClose={()=>{}} actions={<><button type="button" onClick={handleBackToDashboard}>Exit session</button><button type="button" className="cw-dialog-primary" onClick={()=>document.documentElement.requestFullscreen?.().then(()=>setFocusWarning(false)).catch(()=>setError("Fullscreen could not be opened. Allow fullscreen in your browser and try again."))}>Return to fullscreen</button></>}>
          <p>Fullscreen is required to continue this assessment. Return to fullscreen to resume your work.</p>{error&&<p role="alert">{error}</p>}
        </CodingDialog>}
        {active && focusWarning && !fullscreenWarning && <IntegrityWarning onClose={()=>setFocusWarning(false)}/>}
        {exitConfirm && <CodingDialog title="Exit this session?" onClose={()=>setExitConfirm(false)} actions={<><button onClick={()=>setExitConfirm(false)}>Continue session</button><button className="cw-dialog-primary" onClick={()=>{setExitConfirm(false);handleBackToDashboard(true);}}>Exit session</button></>}><p>Your draft stays in this browser tab. Recorded submissions remain in your history.</p></CodingDialog>}
        {submitConfirm && <CodingDialog title="Submit assessment?" onClose={()=>setSubmitConfirm(false)} actions={<><button onClick={()=>setSubmitConfirm(false)}>Keep working</button><button className="cw-dialog-primary" disabled={!attemptedQuestions.length || loading} onClick={submitCodingAssessment}>{loading?"Submitting…":"Submit assessment"}</button></>}>
          <div className="cw-summary">{[["Total",questions.length],["Solved",completedCodingQuestions.length],["Attempted",attemptedQuestions.length],["Unattempted",questions.length-attemptedQuestions.length],["Marked for review",reviewQuestions.length]].map(([label,count])=><div key={label}><span>{label}</span><strong>{count}</strong></div>)}</div>
          {reviewQuestions.length>0 && <p>Review questions {reviewQuestions.map(i=>i+1).join(", ")}.</p>}
          {completedCodingQuestions.length<questions.length && <p className="cw-dialog-warning">Some questions are incomplete or have not passed all tests. You can return to them before submitting.</p>}
          {error && <p role="alert">{error}</p>}
        </CodingDialog>}

        {showQuestions &&
          !completed && interviewType !== "Coding" && (

          <div className={`questions-section${interviewType === "Coding" ? " coding-interview-section" : ""}`}>

            <div className={`question-card${interviewType === "Coding" ? " coding-interview-card" : ""}`}>

              {/* HEADER */}

              <div className="question-header">

                <div>

                  <p className="small-heading">
                    {interviewType} INTERVIEW
                  </p>

                  <h2>
                    {role}
                  </h2>

                  {interviewType === "Coding" && <span className="coding-language-chip">{codingLanguage}</span>}

                </div>

                {interviewType === "Coding" ? (
                  <div className="coding-question-nav" aria-label="Choose a coding question">
                    {questions.map((_, index) => (
                      <button
                        type="button"
                        key={index}
                        className={`${index === currentQuestion ? "is-current" : ""}${completedCodingQuestions.includes(index) ? " is-complete" : ""}`}
                        aria-label={`Open question ${index + 1}${completedCodingQuestions.includes(index) ? ", completed" : ""}`}
                        aria-current={index === currentQuestion ? "step" : undefined}
                        onClick={() => goToCodingQuestion(index)}
                        disabled={index > currentQuestion || codingRunning || loading}
                      >
                        <span>{index + 1}</span>{completedCodingQuestions.includes(index) && <span className="coding-question-complete-check" aria-hidden="true">✓</span>}
                      </button>
                    ))}
                    <span>Question {currentQuestion + 1} of {questions.length}</span>
                  </div>
                ) : (
                  <div className="question-count">Question {currentQuestion + 1} of {questions.length}</div>
                )}

              </div>

              {/* ================================= */}
              {/* FLOATING CAMERA */}
              {/* ================================= */}

              {interviewType !== "Coding" && (<div
                className="interview-camera-preview"
                style={{
                  position: "fixed",
                  top: "80px",
                  right: "24px",
                  width: "220px",
                  height: "140px",
                  background: "#020617",
                  borderRadius: "12px",
                  overflow: "hidden",
                  border:
                    cameraActive
                      ? "2px solid #ef4444"
                      : "2px solid #cbd5e1",
                  boxShadow:
                    "0 8px 25px rgba(0,0,0,0.18)",
                  zIndex: 1000,
                }}
              >

                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted

                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display:
                      cameraActive
                        ? "block"
                        : "none",
                    transform:
                      "scaleX(-1)",
                  }}
                />

                {!cameraActive && (

                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      display: "flex",
                      alignItems:
                        "center",
                      justifyContent:
                        "center",
                      flexDirection:
                        "column",
                      gap: "6px",
                      color:
                        "#cbd5e1",
                      fontSize:
                        "12px",
                      textAlign:
                        "center",
                    }}
                  >

                    <span
                      style={{
                        fontSize:
                          "28px",
                      }}
                    >
                      📷
                    </span>

                    <span>
                      Camera Off
                    </span>

                  </div>

                )}

                {cameraActive && (

                  <div
                    style={{
                      position:
                        "absolute",
                      top: "8px",
                      right: "8px",
                      display: "flex",
                      alignItems:
                        "center",
                      gap: "5px",
                      padding:
                        "4px 7px",
                      borderRadius:
                        "5px",
                      background:
                        "rgba(220,38,38,0.9)",
                      color:
                        "white",
                      fontSize:
                        "9px",
                      fontWeight:
                        "800",
                    }}
                  >

                    <span>
                      ●
                    </span>

                    LIVE

                  </div>

                )}

              </div>)}

              {/* ================================= */}
              {/* ERRORS */}
              {/* ================================= */}

              {cameraError && (

                <div
                  style={{
                    marginTop:
                      "18px",
                    padding:
                      "10px 12px",
                    borderRadius:
                      "8px",
                    background:
                      "#fef2f2",
                    color:
                      "#dc2626",
                    fontSize:
                      "12px",
                  }}
                >
                  {cameraError}
                </div>

              )}

              {micError && (

                <div
                  style={{
                    marginTop:
                      "10px",
                    padding:
                      "10px 12px",
                    borderRadius:
                      "8px",
                    background:
                      "#fff7ed",
                    color:
                      "#c2410c",
                    fontSize:
                      "12px",
                  }}
                >
                  {micError}
                </div>

              )}

              {speechError && (

                <div
                  style={{
                    marginTop:
                      "10px",
                    padding:
                      "10px 12px",
                    borderRadius:
                      "8px",
                    background:
                      "#fff7ed",
                    color:
                      "#c2410c",
                    fontSize:
                      "12px",
                  }}
                >
                  {speechError}
                </div>

              )}

              {/* ================================= */}
              {/* MIC CONTROL */}
              {/* ================================= */}

              {cameraActive && (

                <div
                  style={{
                    marginTop:
                      "14px",
                    display: "flex",
                    alignItems:
                      "center",
                    gap: "10px",
                    flexWrap:
                      "wrap",
                  }}
                >

                  <button
                    type="button"
                    onClick={
                      toggleMicrophone
                    }

                    style={{
                      padding:
                        "9px 14px",
                      border:
                        "1px solid #dbe1ea",
                      borderRadius:
                        "8px",
                      background:
                        micActive
                          ? "#f0fdf4"
                          : "#fef2f2",
                      color:
                        micActive
                          ? "#15803d"
                          : "#dc2626",
                      fontSize:
                        "12px",
                      fontWeight:
                        "700",
                      cursor:
                        "pointer",
                    }}
                  >
                    {micActive
                      ? "🎤 Mic ON"
                      : "🔇 Mic OFF"}
                  </button>

                  <span
                    style={{
                      fontSize:
                        "12px",
                      fontWeight:
                        "600",
                      color:
                        micActive
                          ? "#15803d"
                          : "#dc2626",
                    }}
                  >
                    {micActive
                      ? "Microphone is active"
                      : "Microphone is muted"}
                  </span>

                </div>

              )}

              {/* ================================= */}
              {/* PROGRESS */}
              {/* ================================= */}

              <div className="progress-container">

                <div
                  className="progress-bar"

                  style={{
                    width:
                      `${
                        (
                          (currentQuestion + 1) /
                          questions.length
                        ) * 100
                      }%`,
                  }}
                />

              </div>

              {/* ================================= */}
              {/* QUESTION */}
              {/* ================================= */}

              <div className={`question-content${interviewType === "Coding" ? " coding-question-content" : ""}`}>

                <p className="question-label">
                  {interviewType === "Coding" ? "CODING PROBLEM" : "QUESTION"}{" "}
                  {currentQuestion + 1}
                </p>

                {interviewType !== "Coding" && questions[currentQuestion]?.category && (
                  <div className={`interview-stage-tag interview-stage-${interviewType.toLowerCase()}`}>
                    <span>{interviewType === "HR" ? "HR ROUND" : "TECHNICAL ROUND"}</span>
                    <strong>{questions[currentQuestion].category}</strong>
                  </div>
                )}

                {interviewType === "Coding" && (
                  <div className="coding-challenge-meta">
                    <span className="coding-topic-tag">{questions[currentQuestion]?.category || "Coding challenge"}</span>
                    <span className="coding-progress-tag">Problem {currentQuestion + 1} of {questions.length}</span>
                    {questions[currentQuestion]?.functionName && <span className="coding-function-tag">{questions[currentQuestion].functionName}()</span>}
                  </div>
                )}

                <h2>
                  {getQuestionText(questions[currentQuestion])}
                </h2>

                {interviewType === "Coding" && (questions[currentQuestion]?.exampleInput || questions[currentQuestion]?.exampleOutput) && (
                  <div className="coding-example-grid">
                    <div><span>Example input</span><pre>{questions[currentQuestion]?.exampleInput || "(no input)"}</pre></div>
                    <div><span>Expected output</span><pre>{questions[currentQuestion]?.exampleOutput || "(not provided)"}</pre></div>
                  </div>
                )}

              </div>

              {/* ================================= */}
              {/* ANSWER */}
              {/* ================================= */}

              <div className={`answer-section${interviewType === "Coding" ? " coding-answer-section" : ""}`}>

                {interviewType === "Coding" && (
                  <div className="coding-editor-toolbar">
                    <div><label htmlFor="coding-solution-editor">Your solution</label><span className="coding-language-pill">{codingLanguage}</span></div>
                    <div className="coding-toolbar-actions">
                      {currentQuestion > 0 && (
                        <button type="button" className="coding-previous-question-btn" onClick={() => goToCodingQuestion(currentQuestion - 1)} disabled={codingRunning || loading}>
                          ← Previous Question
                        </button>
                      )}
                      <button type="button" className="coding-next-question-btn" onClick={() => submitAnswer(false)} disabled={codingRunning || loading}>
                        {currentQuestion === questions.length - 1 ? "Finish interview →" : "Next Question →"}
                      </button>
                      <button type="button" className="coding-run-button" onClick={runCodingCode} disabled={codingRunning || loading}>
                        {codingRunning ? "Running tests…" : "▶ Run tests"}<kbd>Ctrl ↵</kbd>
                      </button>
                    </div>
                  </div>
                )}

                {interviewType !== "Coding" && <label>Your Answer</label>}

                {interviewType === "Coding" ? (
                  <div className="coding-editor-window">
                    <div className="coding-file-bar"><span className="coding-file-dots"><i /><i /><i /></span><code>{codingLanguage === "Java" || codingLanguage === "C#" ? "Solution" : "solution"}.{({ Java: "java", "C++": "cpp", Python: "py", JavaScript: "js", "C#": "cs" })[codingLanguage]}</code><span>Function body + helper functions editable · Main locked</span></div>
                    <div className="coding-source-editor">
                      <CodeEditor
                        key={`coding-editor-${currentQuestion}-${codingLanguage}`}
                        language={RUNNER_LANGUAGE_IDS[codingLanguage]}
                        value={answer}
                        onChange={(nextAnswer) => { setAnswer(nextAnswer); setCodingDrafts((drafts) => ({ ...drafts, [currentQuestion]: nextAnswer })); setCompletedCodingQuestions((done) => done.filter((questionIndex) => questionIndex !== currentQuestion)); setCodingOutput(null); setCodingRunError(""); }}
                        diagnostic={codingDiagnostics[currentQuestion]||""}
                        onRun={runCodingCode}
                        lockOutsideSolution
                        ariaLabel={`${codingLanguage} coding interview editor`}
                        className="coding-interview-code"
                      />
                    </div>
                  </div>
                ) : (
                  <textarea
                    onKeyDown={handleAnswerEditorKeyDown}
                    value={answer}
                    onChange={(event) => setAnswer(event.target.value)}
                    placeholder={isListening ? "🔴 Listening... Speak your answer." : "Type your answer or click Start Answer and speak..."}
                    rows="8"
                  />
                )}
                {interviewType === "Coding" && (
                  <div className="coding-compiler-grid">
                    <CustomTestPanel key={currentQuestion} cases={currentCodingTests} input={codingStdin} onInput={setCodingStdin} output={customCodingOutput} onRun={async()=>{
      try{
        const r=await fetch(`${API_URL}/api/code/run`,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${getToken()}`},body:JSON.stringify({language:RUNNER_LANGUAGE_IDS[codingLanguage],code:answer,stdin:codingStdin})});
        const d=await r.json();if(!r.ok)throw Error(d.message||"Could not run code.");
        setCustomCodingOutput([d.compileOutput,d.stdout,d.stderr].filter(Boolean).join("\n")||"Program finished with no output.");
      }catch(e){setCustomCodingOutput(e.message);}
    }}/>
<InlineTestResults results={codingOutput?.results||[]} error={codingRunError} running={codingRunning} runtime={codingOutput?.runtime}/>
                  </div>
                )}
                {interviewType === "Coding" && <p className="coding-review-note">Only the marked function body and optional Java helper methods are editable; the runner stays locked. Run checks all visible cases; Submit saves your answer and advances only after every case passes.</p>}

              </div>

              {/* ================================= */}
              {/* SPEECH CONTROLS */}
              {/* ================================= */}

              {interviewType !== "Coding" && (speechSupported ? (

                <div
                  style={{
                    marginTop:
                      "14px",
                    padding:
                      "14px",
                    border:
                      "1px solid #e2e8f0",
                    borderRadius:
                      "10px",
                    background:
                      "#f8fafc",
                  }}
                >

                  <div
                    style={{
                      display: "flex",
                      alignItems:
                        "center",
                      gap: "10px",
                      flexWrap:
                        "wrap",
                    }}
                  >

                    {!isListening ? (

                      <button
                        type="button"
                        onClick={
                          startListening
                        }
                        disabled={
                          !micActive
                        }

                        style={{
                          padding:
                            "10px 18px",
                          border:
                            "none",
                          borderRadius:
                            "8px",
                          background:
                            micActive
                              ? "#2563eb"
                              : "#94a3b8",
                          color:
                            "white",
                          fontSize:
                            "13px",
                          fontWeight:
                            "700",
                          cursor:
                            micActive
                              ? "pointer"
                              : "not-allowed",
                        }}
                      >
                        🎤 Start Answer
                      </button>

                    ) : (

                      <button
                        type="button"
                        onClick={
                          stopListening
                        }

                        style={{
                          padding:
                            "10px 18px",
                          border:
                            "none",
                          borderRadius:
                            "8px",
                          background:
                            "#dc2626",
                          color:
                            "white",
                          fontSize:
                            "13px",
                          fontWeight:
                            "700",
                          cursor:
                            "pointer",
                        }}
                      >
                        🛑 Stop Answer
                      </button>

                    )}

                    {isListening && (

                      <span
                        style={{
                          display:
                            "flex",
                          alignItems:
                            "center",
                          gap: "6px",
                          fontSize:
                            "12px",
                          fontWeight:
                            "700",
                          color:
                            "#dc2626",
                        }}
                      >
                        🔴 Listening...
                      </span>

                    )}

                    {!isListening &&
                      answer.trim() && (

                        <span
                          style={{
                            fontSize:
                              "12px",
                            color:
                              "#64748b",
                            fontWeight:
                              "600",
                          }}
                        >
                          ✓ Transcript captured
                        </span>

                      )}

                  </div>

                  <p
                    style={{
                      margin:
                        "10px 0 0",
                      fontSize:
                        "11px",
                      color:
                        "#64748b",
                    }}
                  >
                    Click "Start Answer"
                    and speak clearly.
                    Your speech will
                    appear in the answer
                    box.
                  </p>

                </div>

              ) : (

                <div
                  style={{
                    marginTop:
                      "14px",
                    padding:
                      "12px",
                    borderRadius:
                      "8px",
                    background:
                      "#fff7ed",
                    color:
                      "#c2410c",
                    fontSize:
                      "12px",
                  }}
                >
                  Speech-to-text is not
                  supported in this browser.
                  Please use Google Chrome
                  or Microsoft Edge.
                </div>

              ))}

              {/* ================================= */}
              {/* ERROR */}
              {/* ================================= */}

              {error && (

                <p className="interview-error">
                  {error}
                </p>

              )}

              {/* ================================= */}
              {/* SUBMIT */}
              {/* ================================= */}

              <button
                className="start-interview-btn"

                onClick={
                  submitAnswer
                }

                disabled={loading || codingRunning}
              >
                {loading
                  ? "Processing..."
                  : currentQuestion ===
                    questions.length - 1
                  ? interviewType === "Coding" ? "Submit solution & finish →" : "Finish & Get AI Score 🤖"
                  : interviewType === "Coding" ? "Submit solution →" : "Submit Answer →"}
              </button>

            </div>

          </div>

        )}

        {/* ================================== */}
        {/* EVALUATION RESULT */}
        {/* ================================== */}

        {completed &&
          evaluation && (

          <div className="evaluation-section">

            <div className="evaluation-card">

              <button
                type="button"
                className="back-btn"
                onClick={handleBackToDashboard}
              >
                ← Dashboard
              </button>

              <div className="success-icon">
                ✓
              </div>

              <p className="small-heading">
                AI EVALUATION
              </p>

              <h2>
                Interview Completed!
              </h2>

              <p className="evaluation-subtitle">
                Here is your AI-powered
                interview performance.
              </p>

              <div className="interview-result-meta">

                <span>
                  {interviewType} Interview
                </span>

                <span>
                  {role}
                </span>

                {interviewType === "Coding" && <span>{codingLanguage}</span>}

              </div>

              <div className="overall-score">

                <span>
                  Overall Score
                </span>

                <strong>
                  {evaluation.score}
                  <small>
                    /10
                  </small>
                </strong>

              </div>

              <div className="score-grid">

                <div className="score-box">

                  <span>
                    {interviewType === "Coding" ? "Code Quality" : "Communication"}
                  </span>

                  <strong>
                    {evaluation.communicationScore}
                    /10
                  </strong>

                </div>

                <div className="score-box">

                  <span>
                    {interviewType === "Coding" ? "Correctness" : interviewType === "HR" ? "Relevant examples" : "Technical accuracy"}
                  </span>

                  <strong>
                    {evaluation.relevanceScore}
                    /10
                  </strong>

                </div>

                <div className="score-box">

                  <span>
                    {interviewType === "Coding" ? "Complexity & edge cases" : interviewType === "HR" ? "Answer structure" : "Reasoning & trade-offs"}
                  </span>

                  <strong>
                    {evaluation.clarityScore}
                    /10
                  </strong>

                </div>

              </div>

              <div className="feedback-box">

                <h3>
                  AI Feedback
                </h3>

                <p>
                  {evaluation.feedback}
                </p>

              </div>

              <div className="feedback-box">

                <h3>
                  Areas to Improve
                </h3>

                <p>
                  {evaluation.improvements}
                </p>

              </div>

              <section className="answer-review-section" aria-labelledby="answer-review-title">
                <div className="answer-review-heading">
                  <div><p>DETAILED REPORT</p><h3 id="answer-review-title">Answer-by-answer review</h3><span>Specific notes based on each response you gave.</span></div>
                  <span className="answer-review-count">{(evaluation.answerFeedback || []).length} reviewed</span>
                </div>

                {(evaluation.answerFeedback || []).length > 0 ? (
                  <div className="answer-review-list">
                    {evaluation.answerFeedback.map((review, index) => {
                      const questionIndex = Number.isInteger(review.questionIndex) ? review.questionIndex : index;
                      const originalQuestion = getQuestionText(questions[questionIndex]) || savedAnswers[questionIndex]?.question || `Question ${questionIndex + 1}`;
                      const originalAnswer = savedAnswers[questionIndex]?.answer || "";
                      const hasScore = review.score !== null && review.score !== undefined && Number.isFinite(Number(review.score));
                      const scoreClass = !hasScore ? "" : Number(review.score) >= 7 ? "is-strong" : Number(review.score) >= 4 ? "is-developing" : "is-needs-work";
                      return (
                        <article className="answer-review-card" key={`${questionIndex}-${index}`}>
                          <header className="answer-review-card-heading">
                            <div><span>QUESTION {questionIndex + 1}</span><h4>{originalQuestion}</h4></div>
                            <strong className={`answer-review-score ${scoreClass}`}>{hasScore ? Number(review.score) : "—"}<small>/10</small></strong>
                          </header>
                          <details className="answer-review-response"><summary>Your response</summary><p>{originalAnswer || "Response not available."}</p></details>
                          <div className="answer-review-notes">
                            <div className="answer-review-note is-strength"><span>WHAT WENT WELL</span><p>{review.strength || "No separate strength note was returned."}</p></div>
                            <div className="answer-review-note is-improvement"><span>WHAT TO IMPROVE</span><p>{review.improvement || "Try adding more specific reasoning and supporting details."}</p></div>
                          </div>
                          {review.strongerApproach && <div className="answer-review-example"><span>{interviewType === "HR" ? "A stronger answer structure" : interviewType === "Coding" ? "A stronger solution approach" : "A stronger answer approach"}</span><p>{review.strongerApproach}</p></div>}
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="answer-review-unavailable">Per-answer notes aren’t available for this saved evaluation.</p>
                )}
              </section>

              <div className="result-actions">

                <button
                  type="button"
                  className="primary-btn"
                  onClick={practiceAgain}
                >
                  🔄 Practice Again
                </button>

                <button
                  type="button"
                  className="secondary-btn"
                  onClick={handleBackToDashboard}
                >
                  🏠 Back to Dashboard
                </button>

              </div>

            </div>

          </div>

        )}

      </div>

    </div>
  );
}

export default Interview;
