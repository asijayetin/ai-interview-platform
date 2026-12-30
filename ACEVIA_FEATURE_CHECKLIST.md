# Acevia feature checklist

Route registration and navigation are defined in `client/src/workspaceRoutes.js`. Existing views are connected in `App.jsx`. New account workspace data is stored through authenticated `/api/workspace/:feature` endpoints.

Status key: **Partial** means implemented to some extent, with live browser or service verification still pending. **Blocked** identifies an external dependency or missing workflow. No page is marked fully verified without an authenticated browser pass.

| Page component | Route | Navbar | UI | Backend | Testing / status |
|---|---|---|---|---|---|
| Dashboard / DashboardOverview | /dashboard | Dashboard | Metrics, charts, recommendations | Interviews | Partial, build |
| InterviewHub | /prepare/interviews | Prepare | Existing | Existing interview APIs | Partial, build |
| FeatureWorkspace | /prepare/interview-library | Prepare | Search and filters | Launches existing setup | Partial, build |
| ResumeReview | /prepare/resume-analyzer | Prepare | Existing | Existing resume API | Partial, build |
| FeatureWorkspace | /prepare/resume-builder | Prepare | Preview, templates, autosave, print | Workspace storage | Partial, build |
| FeatureWorkspace | /prepare/jd-matcher | Prepare | Upload and skill comparison | Workspace and text extraction | Partial, build; keyword matching |
| QuestionLibrary | /prepare/question-bank | Prepare | Existing | Existing question data | Partial, build |
| FeatureWorkspace | /prepare/hr | Prepare | HR formats and stories | Existing interview setup | Partial, build |
| FeatureWorkspace | /learn/daily-practice | Learn | Exercises, completion | Workspace storage | Partial, build |
| FeatureWorkspace | /learn/flashcards | Learn | Flip and bookmark | Workspace storage | Partial, build |
| FeatureWorkspace | /learn/assessments | Learn | Timer, results, history | Workspace storage | Partial, build; small question set |
| FeatureWorkspace | /learn/aptitude | Learn | Timed practice | Workspace storage | Partial, build |
| FeatureWorkspace | /learn/communication | Learn | Timed practice | Workspace storage | Partial, build |
| FeatureWorkspace | /learn/roadmap | Learn | Daily tasks and completion | Workspace storage | Partial, build |
| DSASheet | /coding/dsa-sheet | Coding | Existing editor and problems | Existing code API | Partial, build |
| CodingPractice | /coding/compiler | Coding | Existing compiler | Existing code API | Partial, build |
| App coding practice view | /coding/practice | Coding | Links to coding tools | Existing destination APIs | Partial, build |
| FeatureWorkspace | /coding/submissions | Coding | Coding session history | Interviews | Partial, build; interview results only |
| FeatureWorkspace | /coding/analytics | Coding | Coding session summary | Interviews | Partial, build |
| FeatureWorkspace | /opportunities/jobs | Opportunities | Manual job links | Workspace storage | Partial, build; no external job feed |
| FeatureWorkspace | /opportunities/saved | Opportunities | Saved links | Workspace storage | Partial, build |
| FeatureWorkspace | /opportunities/applications | Opportunities | Stage board and editing | Workspace storage | Partial, build |
| FeatureWorkspace | /opportunities/company-prep | Opportunities | Research notes | Workspace storage | Partial, build |
| Analytics | /insights/analytics | Insights | Score and skill charts | Interviews | Partial, build |
| FeatureWorkspace | /insights/history | Insights | Session list | Interviews | Partial, build |
| InterviewReport | /insights/reports | Insights | Existing report and session viewer | Existing report APIs | Partial, build |
| FeatureWorkspace | /insights/skills | Insights | Skill summaries | Interviews | Partial, build |
| FeatureWorkspace | /insights/weekly-progress | Insights | Session activity | Interviews | Partial, build; weekly aggregation pending |
| FeatureWorkspace | /growth/career-profile | Growth | Editable profile | Workspace storage | Partial, build |
| FeatureWorkspace | /growth/achievements | Growth | First evaluation milestone | Interviews | Partial, build; more milestones pending |
| FeatureWorkspace | /growth/leaderboard | Growth | Opt-in and rankings | Authenticated ranking API | Partial, build; live database verification pending |
| FeatureWorkspace | /growth/star-stories | Growth | STAR entries | Workspace storage | Partial, build; AI feedback pending |
| FeatureWorkspace | /growth/goals | Growth | Goals editor | Workspace storage | Partial, build |
| FeatureWorkspace | /notifications | Navbar bell | Report activity and read state | Interviews and workspace storage | Partial, build |
| Settings | /settings | Account | Existing | Existing account APIs | Partial, build |
| UpgradePage | /plans | Plans | Existing | Existing payment APIs | Partial, build |
| Profile | /profile | Account | Existing | Existing account data | Partial, build |
| Interview | /coding/interview | Coding library | Existing coding round | Existing code API | Partial, build |

## Verification

- Client lint and production build and server unit tests are the automated checks. Email tests cover common providers and multi-part suffixes.
- Authenticated browser navigation, live database persistence, email delivery, external AI and code execution require running services and remain unverified in this session.
- Theme tokens and new workspace surfaces support light mode. Some legacy screens use fixed dark colors and need a visual audit.
