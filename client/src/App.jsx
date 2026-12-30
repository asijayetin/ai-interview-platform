import { getToken, clearToken } from "./authStorage";
import { lazy, Suspense, useEffect, useState } from "react";
import "./App.css";

import Signup from "./Signup";
import Login from "./Login";
import PasswordRecovery from "./PasswordRecovery";
import BrandMark from "./BrandMark";
import SignalField from "./SignalField";
import ScrollProgress from "./ScrollProgress";
import PublicHome, { PublicNavigation } from "./PublicHome";
import Dashboard from "./Dashboard";
import Profile from "./Profile";
import EditProfile from "./EditProfile";
import Settings from "./Settings";
import ResumeReview from "./ResumeReview";
import WorkspaceNav from "./WorkspaceNav";
import UpgradePage from "./UpgradePage";
import AITutor from "./AITutor";
import InterviewReport from "./InterviewReport";
import VoiceInterview from "./VoiceInterview";
import InterviewHub from "./InterviewHub";
import StudyPlan from "./StudyPlan";
import Organizer from "./Organizer";
const Interview = lazy(() => import("./Interview"));
const CodingPractice = lazy(() => import("./CodingPractice"));
const DSASheet = lazy(() => import("./DSASheet"));
import "./PlatformPolish.css";
import "./AceviaStudio.css";
import "./WorkspaceExperience.css";
import "./AmbientBackground.css";
import "./OverviewFlow.css";
import "./StudioDesign.css";
import "./ProductDesign.css";
import "./InterviewPolish.css";
import "./CodingWorkspacePolish.css";
import "./DashboardVisuals.css";
import Analytics from "./Analytics";
import Onboarding from "./Onboarding";
import InterviewSetup from "./InterviewSetup";
import QuestionLibrary from "./QuestionLibrary";
import PracticeLibrary from "./PracticeLibrary";

const workspaceTitles = {
  dashboard: "Dashboard", analytics: "Analytics", onboarding: "Candidate profile", "question-library": "Question library", "interview-setup": "Interview configuration", profile: "Profile", settings: "Settings", "interview-hub": "Mock interviews", interview: "Interview practice", "coding-interview": "Coding interview",
  "voice-interview": "Voice interview", "resume-review": "Resume reviewer", practice: "Coding practice",
  tutor: "AI tutor", "interview-report": "Interview report", "study-plan": "Study plan",
  "dsa-sheet": "DSA sheet", organizer: "Organizer", upgrade: "Plans & upgrade",
};

const workspacePages = ["dashboard", "analytics", "onboarding", "practice-library", "question-library", "interview-setup", "text-interview", "interview-hub", "interview", "coding-interview", "voice-interview", "resume-review", "practice", "tutor", "interview-report", "study-plan", "dsa-sheet", "organizer", "upgrade", "profile", "edit-profile", "settings", "privacy"];
function App() {

  // ========================================
  // GET INITIAL PAGE
  // ========================================

  const getInitialPage = () => {
    if (/^#reset-password=/.test(window.location.hash)) return "reset-password";
    const savedPage =
      localStorage.getItem("currentPage");

    const token =
      getToken();

    const publicPages = [
      "home",
      "login",
      "signup",
    ];

    if (!token && savedPage && !publicPages.includes(savedPage)) {
      sessionStorage.setItem("acevia-return-page", savedPage);
      return "login";
    }
    if (token && ["login", "signup"].includes(savedPage)) return "dashboard";
    if (
      savedPage &&
      (
        token ||
        publicPages.includes(savedPage)
      )
    ) {
      return savedPage;
    }

    if (token) {
      return "dashboard";
    }

    return "home";
  };


  // ========================================
  // PAGE STATE
  // ========================================

  const [page, setPageState] =
    useState(getInitialPage);

  const [profileMenuOpen, setProfileMenuOpen] =
    useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [interviewFile, setInterviewFile] = useState(null);

  const isWorkspacePage = workspacePages.includes(page);

  const afterLogin = () => {
    const destination = sessionStorage.getItem("acevia-return-page");
    sessionStorage.removeItem("acevia-return-page");
    let user = {};
    try { user = JSON.parse(localStorage.getItem("user") || "{}"); } catch { /* empty */ }
    if (["email","role","interviewer"].includes(user.onboardingStage)) {
      setPage("onboarding");
      return;
    }
    setPage(destination && workspacePages.includes(destination) ? destination : "dashboard");
  };


  // ========================================
  // SET PAGE
  // ========================================

  const setPage = (newPage) => {
    if (workspacePages.includes(newPage) && !getToken()) {
      sessionStorage.setItem("acevia-return-page", newPage);
      newPage = "login";
    }

    setProfileMenuOpen(false);

    setPageState(newPage);

    localStorage.setItem(
      "currentPage",
      newPage
    );

    // Add page to browser history
    window.history.pushState(
      { page: newPage },
      "",
      window.location.pathname
    );

    // Scroll to top when changing page
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };


  // ========================================
  // BROWSER BACK BUTTON
  // ========================================

  useEffect(() => {

    const initialPage = getInitialPage();

    window.history.replaceState(
      { page: initialPage },
      "",
      window.location.pathname
    );


    const handlePopState = (event) => {

      const previousPage =
        event.state?.page;

      if (previousPage) {

        if (workspacePages.includes(previousPage) && !getToken()) {
          sessionStorage.setItem("acevia-return-page", previousPage);
          setPageState("login");
          localStorage.setItem("currentPage", "login");
          return;
        }
        setPageState(previousPage);

        localStorage.setItem(
          "currentPage",
          previousPage
        );

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });

        return;
      }

      // If no history state exists,
      // go back to home
      setPageState("home");

      localStorage.setItem(
        "currentPage",
        "home"
      );
    };


    window.addEventListener(
      "popstate",
      handlePopState
    );


    return () => {
      window.removeEventListener(
        "popstate",
        handlePopState
      );
    };

  }, []);


  // ========================================
  // NAVIGATE TO HOME SECTION
  // ========================================

  const goToSection = (sectionId) => {

    // If we are not on home,
    // first move to home
    if (page !== "home") {

      setPageState("home");

      localStorage.setItem(
        "currentPage",
        "home"
      );

      window.history.pushState(
        { page: "home" },
        "",
        window.location.pathname
      );

      // Wait for home page to render
      setTimeout(() => {

        const section =
          document.getElementById(sectionId);

        if (section) {
          section.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }

      }, 100);

      return;
    }


    // Already on home
    const section =
      document.getElementById(sectionId);

    if (section) {

      section.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

    }
  };


  // ========================================
  // LOGOUT
  // ========================================

  const handleLogout = () => {

    setProfileMenuOpen(false);

    clearToken();

    localStorage.removeItem(
      "user"
    );

    localStorage.removeItem(
      "studyPlanLanguage"
    );

    localStorage.removeItem(
      "currentPage"
    );

    localStorage.removeItem(
      "activeInterviewSession"
    );

    setPageState("home");

    window.history.pushState(
      { page: "home" },
      "",
      window.location.pathname
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };


  // ========================================
  // RETURN
  // ========================================

  return (

    <div className="app">
      <ScrollProgress/>
      <SignalField intensity={["practice","coding-interview","dsa-sheet"].includes(page) ? "off" : ["interview","text-interview","voice-interview"].includes(page) ? "low" : page === "home" ? "high" : ["login","signup"].includes(page) ? "medium" : "low"} />


      {/* ====================================
          NAVBAR
      ==================================== */}

      {!["login","signup"].includes(page) && !isWorkspacePage &&
        page !== "settings" && (

        <header className="navbar">


          {/* LOGO */}

          <div
            className="logo platform-public-brand"
            onClick={() =>
              setPage("home")
            }
            style={{
              cursor: "pointer",
            }}
          >
            <span className="platform-brand-symbol" aria-hidden="true"><BrandMark /></span>
            <span>Acevia</span>
          </div>


          {/* NAV LINKS */}

          <PublicNavigation onSection={goToSection} />

          {/* LOGIN / SIGNUP / PROFILE MENU */}

          <div className="nav-buttons">

            {getToken() ? (
              <div className="profile-menu-wrapper">

                <button
                  type="button"
                  className="profile-menu-trigger"
                  onClick={() =>
                    setProfileMenuOpen((prev) => !prev)
                  }
                >
                  <span className="profile-menu-avatar">
                    {(JSON.parse(
                      localStorage.getItem("user") || "{}"
                    ).name || "U")
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>

                  <span className="profile-menu-name">
                    {JSON.parse(
                      localStorage.getItem("user") || "{}"
                    ).name || "User"}
                  </span>

                  <span className="profile-menu-arrow">
                    {profileMenuOpen ? "▲" : "▼"}
                  </span>
                </button>

                {profileMenuOpen && (
                  <div className="profile-dropdown">

                    <button
                      type="button"
                      onClick={() =>
                        setPage("profile")
                      }
                    >
                      👤 Profile
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPage("settings")
                      }
                    >
                      ⚙️ Settings
                    </button>

                    <div className="profile-dropdown-divider" />

                    <button
                      type="button"
                      className="profile-dropdown-logout"
                      onClick={handleLogout}
                    >
                      🚪 Logout
                    </button>

                  </div>
                )}

              </div>
            ) : (
              <>
                <button
                  className="login-btn"
                  onClick={() =>
                    setPage("login")
                  }
                >
                  Login
                </button>

                <button
                  className="signup-btn"
                  onClick={() =>
                    setPage("signup")
                  }
                >
                  Sign Up
                </button>
              </>
            )}

          </div>

        </header>

      )}


      {/* ====================================
          LOGIN
      ==================================== */}

      {page === "login" && (

        <Login
          onForgotPassword={() => { setResetSuccess(false); setPage("forgot-password"); }}
          resetSuccess={resetSuccess}

          onSignupClick={() =>
            setPage("signup")
          }

          onLoginSuccess={afterLogin}

        />

      )}

      {(page === "forgot-password" || page === "reset-password") && (
        <PasswordRecovery key={page} mode={page} onBack={() => {
          window.history.replaceState({}, "", window.location.pathname + window.location.search);
          setPage("login");
        }} onComplete={() => {
          clearToken();
          localStorage.removeItem("user");
          window.history.replaceState({}, "", window.location.pathname + window.location.search);
          setResetSuccess(true);
          setPage("login");
        }} />
      )}


      {/* ====================================
          SIGNUP
      ==================================== */}

      {page === "signup" && (

        <Signup

          onLoginSuccess={() => {
            sessionStorage.removeItem("acevia-return-page");
            const user = JSON.parse(localStorage.getItem("user") || "{}");
            setPage(user.candidateProfile ? "dashboard" : "onboarding");
          }}

          onLoginClick={() =>
            setPage("login")
          }

        />

      )}


      {isWorkspacePage && (
        <div className="workspace-layout">
          {!["onboarding", "text-interview", "voice-interview", "coding-interview", "interview"].includes(page) && <WorkspaceNav
            currentPage={page}
            onNavigate={setPage}
            onProfile={() => setPage("profile")}
            onLogout={handleLogout}
          />}
          <div className="workspace-main">
            <Suspense fallback={<p role="status">Loading workspace…</p>}>
            {!["onboarding","voice-interview","text-interview","coding-interview","interview"].includes(page) && <div className="platform-workspace-bar">
              <div className="platform-breadcrumb"><span>Workspace</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4" /></svg><strong>{workspaceTitles[page]}</strong></div>
              <span className="platform-workspace-status"><i aria-hidden="true" /> Learning workspace</span>
            </div>}
            {page === "dashboard" && !JSON.parse(localStorage.getItem("user") || "{}").emailVerified && (
              <div className="av-verify-banner">
                <div><strong>Verify your email</strong><span>Confirm your address in Settings to secure your account.</span></div>
                <button type="button" onClick={() => setPage("settings")}>Open settings →</button>
              </div>
            )}
            {page === "dashboard" && (
              <Dashboard
                onStartInterview={() => setPage("interview-hub")}
                onNavigate={setPage}
              />
            )}
            {page === "analytics" && <Analytics onNavigate={setPage} />}
            {page === "onboarding" && <Onboarding onDone={() => setPage("dashboard")} />}
            {page === "interview-hub" && <InterviewHub onNavigate={setPage} />}
            {page === "interview-setup" && <InterviewSetup onBack={() => setPage("interview-hub")} onStart={(config, file) => {
              sessionStorage.removeItem("acevia-active-voice");
              sessionStorage.removeItem("acevia-voice-start-request");
              setInterviewFile(file);
              sessionStorage.setItem("acevia-interview-config", JSON.stringify(config));
              setPage(config.mode === "Voice" ? "voice-interview" : "text-interview");
            }} />}
            {page === "question-library" && <QuestionLibrary onNavigate={setPage} />}
            {page === "practice-library" && <PracticeLibrary onNavigate={setPage} />}
            {page === "resume-review" && <ResumeReview onNavigate={setPage} />}
            {page === "interview" && (
              <VoiceInterview onNavigate={setPage} />
            )}
            {page === "text-interview" && <Interview configured initialFile={interviewFile} onReport={()=>{setInterviewFile(null);setPage("interview-report");}} onBackToDashboard={() => { setInterviewFile(null); setPage("dashboard"); }} />}
            {page === "coding-interview" && <Interview key="coding-interview" codingMode onReport={()=>setPage("interview-report")} onBackToDashboard={() => setPage("dashboard")} />}
            {page === "voice-interview" && <VoiceInterview configured initialFile={interviewFile} onNavigate={setPage} />}
            {page === "practice" && <CodingPractice />}
            {page === "tutor" && <AITutor />}
            {page === "interview-report" && <InterviewReport onNavigate={setPage} />}
            {page === "study-plan" && <StudyPlan onNavigate={setPage} />}
            {page === "dsa-sheet" && <DSASheet onNavigate={setPage} />}
            {page === "organizer" && <Organizer />}
            {page === "upgrade" && <UpgradePage onNavigate={setPage} />}
            {page === "profile" && <Profile onBackToDashboard={() => setPage("dashboard")} onManageSettings={() => setPage("settings")} onEditProfile={() => setPage("edit-profile")} onLogout={handleLogout} />}
            {page === "edit-profile" && <EditProfile onDone={() => setPage("profile")} />}
            {(page === "settings" || page === "privacy") && <Settings key={page} initialSection={page === "privacy" ? "data" : "account"} onNavigate={setPage} onLogout={handleLogout} onBackToProfile={() => setPage("profile")} />}
            </Suspense>
          </div>
        </div>
      )}


      {/* ====================================
          HOME
      ==================================== */}

      {page === "home" && <PublicHome onSection={goToSection} onStart={() => setPage(getToken() ? "dashboard" : "signup")} />}

    </div>

  );
}

export default App;
