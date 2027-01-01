import { getToken, clearToken } from "./authStorage";
import { lazy, Suspense, useEffect, useState } from "react";
import "./App.css";

import Signup from "./Signup";
import Login from "./Login";
import PasswordRecovery from "./PasswordRecovery";
import BrandMark from "./BrandMark";
import RouteBackground from "./RouteBackground";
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
const loadDSASheet = () => import("./DSASheet");
const DSASheet = lazy(loadDSASheet);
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
import VerifyEmailDialog from "./VerifyEmailDialog";
import InterviewSetup from "./InterviewSetup";
import PracticeLibrary from "./PracticeLibrary";
import { pageFor, pathFor, routeEntries } from "./workspaceRoutes";
import { loadDsaWorkspace } from "./dsaWorkspaceData";
import FeatureWorkspace from "./FeatureWorkspace";
import AccountMenu from "./AccountMenu";
import AviSupport from "./AviSupport";
import CommunicationPractice from "./CommunicationPractice";
import ActivityInsights from "./ActivityInsights";
import CodingAnalytics from "./CodingAnalytics";
import AssessmentStudio from "./AssessmentStudio";
import StudyLibrary from "./StudyLibrary";
import FlashcardDecks from "./FlashcardDecks";
import CareerJobs from "./CareerJobs";
import SkillIntelligence from "./SkillIntelligence";
import GrowthWorkspace from "./GrowthWorkspace";
import PlacementPractice from "./PlacementPractice";
import JobMatcher from "./JobMatcher";
import PreparationCollections from "./PreparationCollections";
import CodingLanding from "./CodingLanding";
import InterviewHistory from "./InterviewHistory";
import Submissions from "./Submissions";
import AuthJourney from "./AuthJourney";
import "./WorkspaceAudit.css";

document.documentElement.dataset.theme = localStorage.getItem("acevia-theme") === "light" ? "light" : "dark";

const workspaceTitles = {
  dashboard: "Dashboard", analytics: "Analytics", onboarding: "Candidate profile", "question-library": "Question library", "interview-setup": "Interview configuration", profile: "Profile", settings: "Settings", "interview-hub": "Mock interviews", interview: "Interview practice", "coding-interview": "Coding interview",
  "voice-interview": "Voice interview", "resume-review": "Resume reviewer", practice: "Coding practice",
  tutor: "AI tutor", "interview-report": "Interview report", "study-plan": "Study plan",
  "dsa-sheet": "DSA sheet", organizer: "Organizer", upgrade: "Plans & upgrade",
};

const workspacePages = [...new Set([...routeEntries.map(e => e[0]), "onboarding", "practice-library", "interview-setup", "text-interview", "interview", "voice-interview", "tutor", "organizer", "edit-profile", "privacy"])];
function App() {


  // ========================================
  // GET INITIAL PAGE
  // ========================================

  const getInitialPage = () => {
    if (/^#reset-password=/.test(window.location.hash)) return "reset-password";
    const route = pageFor(window.location.pathname);
    // Older navigation entries may have used `/` for a workspace view.
    // Restore that tab's history entry on reload without changing fresh visits to `/`.
    const entryPage = window.history.state?.page;
    const isReload = window.performance.getEntriesByType("navigation")[0]?.type === "reload";
    if (isReload && route === "home" && workspacePages.includes(entryPage)) {
      if (!getToken()) { sessionStorage.setItem("acevia-return-page", entryPage); return "login"; }
      return entryPage;
    }
    if (route === "home") return "home";
    if (route) {
      if (["login","signup","forgot-password"].includes(route)) return getToken() ? "dashboard" : route;
      if (!getToken()) { sessionStorage.setItem("acevia-return-page", route); return "login"; }
      return route;
    }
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
  useEffect(() => {
    if (!getToken()) return;
    const warm = () => {
      void loadDSASheet().catch(() => {});
      void loadDsaWorkspace().catch(() => {});
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(warm, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(warm, 100);
    return () => window.clearTimeout(id);
  }, [page]);

  const [, setProfileMenuOpen] =
    useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [authIntent, setAuthIntent] = useState("");
  const [aviLoginSignal, setAviLoginSignal] = useState(0);
  const [verifyUser, setVerifyUser] = useState(null);
  const [supportMode, setSupportMode] = useState("");
  const [assessmentActive, setAssessmentActive] = useState(false);
  const [interviewFile, setInterviewFile] = useState(null);
  const [codingActive, setCodingActive] = useState(() => new URLSearchParams(location.search).get("assessment") === "1");
  const beginCoding = (resume = false, selection = null) => {
    if (resume !== true) sessionStorage.removeItem("activeInterviewSession:" + (page === "practice" ? "practice" : "coding"));
    if (selection) sessionStorage.setItem("acevia-coding-selection", JSON.stringify(selection));
    const url = new URL(location.href);
    url.searchParams.set("assessment", "1");
    window.history.replaceState(history.state, "", url);
    setCodingActive(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  };

  const isWorkspacePage = workspacePages.includes(page);

  const afterLogin = () => {
    setAviLoginSignal(value => value + 1);
    const destination = sessionStorage.getItem("acevia-return-page");
    sessionStorage.removeItem("acevia-return-page");
    let user = {};
    try { user = JSON.parse(localStorage.getItem("user") || "{}"); } catch { /* empty */ }
    if (!user.emailVerified && user.email) {
      // Counts are recorded on successful sign-in by the API.
      if (user.showEmailReminder ?? (!user.verificationLoginCount || (user.verificationLoginCount - 1) % 5 === 0)) setVerifyUser(user);
      setPage("dashboard");
      return;
    }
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
    if (codingActive) {
      setCodingActive(false);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    }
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
      pathFor(newPage) || "/"
    );

    // Scroll to top when changing page
    window.scrollTo({
      top: 0,
      behavior: ["coding-interview", "dsa-sheet"].includes(newPage) ? "instant" : "smooth",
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
      (pathFor(initialPage) || window.location.pathname) + window.location.search + window.location.hash
    );


    const handlePopState = (event) => {
      setCodingActive(false);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});

      const previousPage = event.state?.page || pageFor(window.location.pathname);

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
        pathFor("home") || "/"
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

    setAviLoginSignal(0);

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
      "/"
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

    <div className={`app${codingActive ? " assessment-active" : ""}`}>
      <RouteBackground page={page} workspace={isWorkspacePage} active={codingActive}/>
        {!codingActive && !["interview","voice-interview","text-interview","assessments"].includes(page) && <ScrollProgress/>}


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
              <AccountMenu onNavigate={setPage} onLogout={handleLogout} onSupport={()=>setSupportMode("home")}/>
            ) : (
              <>
                <button
                  className="login-btn"
                  onClick={() => setAuthIntent("login")}
                >
                  Login
                </button>

                <button
                  className="signup-btn"
                  onClick={() => setAuthIntent("signup")}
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
            afterLogin();
          }}

          onLoginClick={() =>
            setPage("login")
          }

        />

      )}


      {isWorkspacePage && (
        <div className="workspace-layout">
          {!codingActive && !["onboarding", "text-interview", "voice-interview", "interview"].includes(page) && <WorkspaceNav
            currentPage={page}
            onNavigate={setPage}
            onProfile={() => setPage("profile")}
            onLogout={handleLogout}
          />}
          <div className="workspace-main">
            <Suspense fallback={<p role="status">Loading workspace…</p>}>
            {!codingActive && !["onboarding","voice-interview","text-interview","interview"].includes(page) && <div className="platform-workspace-bar">
              <div className="platform-breadcrumb"><span>Workspace</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4" /></svg><strong>{workspaceTitles[page] || routeEntries.find(entry => entry[0] === page)?.[1]}</strong></div>
              <span className="platform-workspace-status"><i aria-hidden="true" /> Learning workspace</span>
            </div>}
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
            {page === "question-library" && <StudyLibrary onNavigate={setPage} />}
            {page === "practice-library" && <PracticeLibrary onNavigate={setPage} />}
            {page === "resume-review" && <ResumeReview onNavigate={setPage} />}
            {page === "interview" && (
              <VoiceInterview onNavigate={setPage} />
            )}
            {page === "text-interview" && <Interview configured initialFile={interviewFile} onReport={()=>{setInterviewFile(null);setPage("interview-report");}} onBackToDashboard={() => { setInterviewFile(null); setPage("dashboard"); }} />}
            {page === "coding" && <CodingLanding onNavigate={setPage}/>}
            {page === "coding-interview" && <Interview key={`coding-interview-${codingActive}`} codingMode active={codingActive} onBegin={beginCoding} onReport={()=>setPage("interview-report")} onBackToDashboard={() => setPage("coding")} />}
            {page === "voice-interview" && <VoiceInterview configured initialFile={interviewFile} onNavigate={setPage} />}
            {page === "compiler" && <CodingPractice />}
            {page === "practice" && <Interview key={`coding-practice-${codingActive}`} codingMode practiceMode active={codingActive} onBegin={beginCoding} onReport={()=>setPage("interview-report")} onBackToDashboard={()=>setPage("coding")} />}
            {page === "tutor" && <AITutor />}
            {page === "interview-report" && <InterviewReport onNavigate={setPage} />}
            {page === "study-plan" && <StudyPlan onNavigate={setPage} />}
            {page === "dsa-sheet" && <DSASheet onNavigate={setPage} />}
            {page === "organizer" && <Organizer />}
            {page === "upgrade" && <UpgradePage onNavigate={setPage} />}
            {page === "communication" && <CommunicationPractice />}
            {page === "assessments" && <AssessmentStudio onActiveChange={setAssessmentActive}/>}
            {page === "daily-practice" && <StudyLibrary key="daily" mode="daily" onNavigate={setPage} />}
            {page === "aptitude" && <PlacementPractice onNavigate={setPage} />}
            {page === "flashcards" && <FlashcardDecks />}
            {["career-profile","achievements","leaderboard","star-stories","career-goals"].includes(page) && <GrowthWorkspace key={page} page={page} onNavigate={setPage} />}
            {page === "skill-analysis" && <SkillIntelligence onNavigate={setPage} />}
            {["jobs","saved-jobs","applications"].includes(page) && <CareerJobs key={page} page={page} onNavigate={setPage} />}
            {page === "jd-matcher" && <JobMatcher onNavigate={setPage} />}
            {page === "company-prep" && <PreparationCollections key="company" company onNavigate={setPage} />}
            {page === "learning-roadmap" && <PreparationCollections key="roadmap" onNavigate={setPage} />}
            {page === "interview-library" && <PracticeLibrary onNavigate={setPage} />}
            {page === "hr-prep" && <StudyLibrary key="hr" mode="hr" onNavigate={setPage} />}
            {page === "coding-analytics" && <CodingAnalytics onNavigate={setPage}/>}
            {page === "weekly-progress" && <ActivityInsights onNavigate={setPage} />}
            {page === "interview-history" && <InterviewHistory onNavigate={setPage}/>}
            {page === "submissions" && <Submissions onNavigate={setPage}/>}
            {["resume-builder","notifications"].includes(page) && <FeatureWorkspace key={page} page={page} onNavigate={setPage} />}
            {page === "profile" && <Profile onBackToDashboard={() => setPage("dashboard")} onManageSettings={() => setPage("settings")} onEditProfile={() => setPage("edit-profile")} onLogout={handleLogout} />}
            {page === "edit-profile" && <EditProfile onDone={() => setPage("profile")} />}
            {(page === "settings" || page === "privacy") && <Settings key={page} initialSection={page === "privacy" ? "data" : "account"} onNavigate={setPage} onLogout={handleLogout} onSupport={()=>setSupportMode("home")} onBackToProfile={() => setPage("profile")} />}
            </Suspense>
          </div>
        </div>
      )}


      {/* ====================================
          HOME
      ==================================== */}

      {page === "home" && <PublicHome onSupport={()=>setSupportMode("home")} onSection={goToSection} onStart={() => getToken() ? setPage("dashboard") : setAuthIntent("signup")} onExplore={destination => getToken() ? setPage(destination) : setAuthIntent("signup")} />}
      {authIntent && <AuthJourney intent={authIntent} onClose={() => setAuthIntent("")} onNavigate={destination => {setAuthIntent(""); setPage(destination);}}/>}
      {verifyUser && getToken() && <VerifyEmailDialog user={verifyUser}
        onDismiss={() => setVerifyUser(null)}
        onVerified={user => {
          localStorage.setItem("user", JSON.stringify(user));
          setVerifyUser(null);
          if (["email", "role", "interviewer"].includes(user.onboardingStage) && !user.candidateProfile) setPage("onboarding");
        }}/>}
      <AviSupport key={getToken() || "guest"} page={page} loginSignal={aviLoginSignal} navigationBlocked={Boolean(codingActive || assessmentActive)} restricted={Boolean(codingActive || assessmentActive)} disabled={Boolean(!getToken() || authIntent || ["interview","text-interview","voice-interview"].includes(page))}
        onNavigate={setPage} supportMode={supportMode} setSupportMode={setSupportMode}/>

    </div>

  );
}

export default App;
