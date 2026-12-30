# Acevia refinement — implementation notes

## Workspace changes

The changed files are listed below. The workspace already contained uncommitted changes, so this list includes the complete current working tree.

- client/index.html
- client/public/favicon.svg
- client/public/privacy-policy.html
- client/src/AITutor.jsx
- client/src/App.jsx
- client/src/CodeEditor.jsx
- client/src/CodingPractice.jsx
- client/src/DSASheet.jsx
- client/src/Dashboard.jsx
- client/src/GoogleSignInButton.jsx
- client/src/Interview.jsx
- client/src/InterviewReport.jsx
- client/src/Login.jsx
- client/src/Organizer.jsx
- client/src/Profile.jsx
- client/src/ResumeReview.jsx
- client/src/Settings.jsx
- client/src/Signup.jsx
- client/src/StudyPlan.jsx
- client/src/VoiceInterview.jsx
- client/src/WorkspacePlaceholder.jsx
- client/src/WorkspaceSidebar.jsx
- client/src/dsaJavaScript.js
- client/src/dsaOtherLanguages.js
- server/middleware/authMiddleware.js
- server/models/User.js
- server/package.json
- server/server.js
- ACEVIA_REFINEMENT.md
- client/public/terms.html
- client/src/AceviaStudio.css
- client/src/AmbientBackground.css
- client/src/Analytics.jsx
- client/src/AudioCheck.jsx
- client/src/AuthShowcase.jsx
- client/src/BrandMark.jsx
- client/src/Button.jsx
- client/src/DashboardOverview.jsx
- client/src/EditProfile.jsx
- client/src/InterviewHub.jsx
- client/src/InterviewSetup.jsx
- client/src/Onboarding.jsx
- client/src/OverviewFlow.css
- client/src/PasswordField.jsx
- client/src/PasswordRecovery.css
- client/src/PasswordRecovery.jsx
- client/src/PlatformPolish.css
- client/src/PracticeLibrary.jsx
- client/src/ProductDesign.css
- client/src/PublicHome.css
- client/src/PublicHome.jsx
- client/src/QuestionLibrary.jsx
- client/src/ScrollProgress.jsx
- client/src/SessionReports.jsx
- client/src/SignalField.jsx
- client/src/StudioDesign.css
- client/src/UpgradePage.jsx
- client/src/WorkspaceExperience.css
- client/src/WorkspaceNav.jsx
- client/src/authStorage.js
- client/src/dsaCertificate.js
- client/src/dsaQuestions.js
- client/src/interviewCategories.js
- client/src/useMicrophone.js
- server/checkoutRoutes.js
- server/localMongoDns.js
- server/models/CheckoutOrder.js
- server/paymentSecurity.js
- server/test/paymentSecurity.test.js

## Main routes and components

The application uses its existing client-side page navigation. Login and signup use split layouts. Onboarding includes email verification, role and interviewer preferences. Workspace navigation exposes dashboard, practice library, interview setup, audio check, voice room, reports, profile, settings, coding tools and plans. New shared components include AuthShowcase, BrandMark, WorkspaceNav, ScrollProgress, SignalField, DashboardOverview, PracticeLibrary, AudioCheck, useMicrophone, SessionReports and EditProfile.

## Backend and data

New accounts record the policy version and acceptance timestamp. Onboarding state is stored on the user document. Email verification uses the existing mail provider. Voice sessions store the pending final answer, evaluation status and report. A per-user start request ID and a partial unique index protect configured voice session creation against duplicate requests. Failed evaluations can be retried from session history. Existing records remain readable. No destructive migration is required. Ensure MongoDB permits creation of the new interview index on deployment; if automatic index creation is disabled, create the schema's userId/startRequestId partial unique index during deployment.

## Verification

Client ESLint and Vite production build passed. Server syntax checks and the existing two payment security tests passed. Chrome checks covered desktop login and signup, mobile signup and interview setup, dashboard and practice library. An isolated browser test used synthetic microphone and API responses to check the audio check, live room and report navigation. The public Rankd login and join pages were accessible. Its dashboard redirected to login. No private reference data was accessed.

## Provider configuration

Configure client VITE_API_URL and VITE_GOOGLE_CLIENT_ID, and server MONGO_URI, JWT_SECRET, GOOGLE_CLIENT_ID, CLIENT_ORIGINS and FRONTEND_URL. Azure interview generation requires AZURE_FOUNDRY_ENDPOINT, AZURE_FOUNDRY_API_KEY and AZURE_FOUNDRY_DEPLOYMENT. Email requires either BREVO_API_KEY and BREVO_FROM_EMAIL or SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS and SMTP_FROM. Razorpay checkout requires RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET; production test checkout requires explicit RAZORPAY_TEST_CHECKOUT_ENABLED. Hosted compiler configuration remains ONLINECOMPILER_API_KEY where required by the configured provider. Keep secrets on the server.

## Limitations

Live Azure, email delivery, Google OAuth, MongoDB persistence, Razorpay and hosted compilation were not verified end to end with real provider credentials. Browser speech recognition and synthesis are turn-based and depend on browser support. The candidate visualizer uses microphone input; the interviewer visualizer follows speech synthesis events because browser speech synthesis does not expose PCM audio. The microphone selector controls the audio-check stream; browser speech recognition uses the browser's own input selection. The voice rubric is generated from transcripts and does not measure vocal delivery. Large Vite chunks remain a build warning. Existing text and coding interview evaluation still use the project's existing APIs and lifecycle.
