# Acevia feature checklist

## Scope and verification

The learning, opportunities, insights and growth overhaul is partially complete. Status below describes actual implementation and remaining gaps. The existing authentication, interview, compiler and payment implementations were retained. No paid AI generation was run.

Verified in this session

- Client lint and production build passed.
- 14 server tests and 8 client tests passed, including initial server rendering of affected components.
- Content validation passed for 3,174 resources. See CONTENT_INVENTORY.md for the breakdown and editorial limitations.
- An authenticated API smoke test passed against MongoDB for workspace CRUD, study progress, assessment save and submission, and resource endpoints.
- Browser checks covered login, dashboard, coding landing and setup, submissions, interview history and report tabs. Responsive and full interactive browser verification remain pending.

## Pages

| Page | Previous issue and new UI | Functionality and backend | Status and remaining work |
| --- | --- | --- | --- |
| Flashcards | Empty form replaced by deck library and study cards | /api/study-content, WorkspaceData, StudyContent. Flip, review schedule, bookmarks, personal decks and CSV/TSV import | Partial. 463 technical resources including variants, below 850 independent-card target. Browser checks of import and refresh pending |
| Assessments | Basic timer replaced by assessment center and CBT workspace | /api/assessments, AssessmentAttempt. Server grading, countdown, save, review flags, results and breakdowns | Partial. 61 configurations, 100-question mock. Full browser and timeout verification pending |
| Aptitude and Reasoning | Empty practice replaced by topic practice and revision notebook | /api/study-content, StudyContent, WorkspaceData. Answers, explanations, bookmarks, topic guides and timed practice | Partial. 1,058 quantitative, 1,086 reasoning and 527 verbal questions including template variants. Editorial and difficulty coverage review remains pending |
| Daily Practice | Generic form replaced by rotating study resources | /api/study-content/daily and /progress, StudyContent and WorkspaceData | Partial. Fixed initialization error; browser interaction pending |
| Learning Roadmap | Generic form replaced by linked phases and personalized weekly plans | /api/study-content/preparation, /api/workspace/preparation-progress, WorkspaceData | Partial. 25 paths, saved milestones and weak-topic review. More resource types and scheduling refinement needed |
| Communication Skills | Empty workspace replaced by 12 guided scenarios | /api/workspace/communication, WorkspaceData | Partial. Self-review and saved responses. Browser checks pending |
| Explore Jobs | Generic list replaced by manually supplied job links | /api/workspace/jobs and /saved-jobs, WorkspaceData | Partial. Search, work mode and sorting. No live feed configured |
| Saved Jobs | Dedicated saved links and detail actions | /api/workspace/saved-jobs, WorkspaceData | Partial. Notes, edit, remove and interview preparation. Richer job requirements and match links needed |
| Application Tracker | Stage board and list replace generic entries | /api/workspace/applications, WorkspaceData | Partial. Drag/drop, status, dates and notes. Conversion metrics and browser verification pending |
| Company Preparation | Company guides with official links and linked resources | /api/study-content/preparation, WorkspaceData for progress | Partial. 18 guides use transferable topics. Company-specific mock content remains limited |
| Skill Analysis | Repetitive list replaced by metrics and chart grid | /api/interviews, Interview collection | Partial. Evaluated 0–10 scores only, missing values excluded. More topic-level data and browser chart audit needed |
| Career Profile | Dedicated profile and completion display | /api/workspace/career-profile, WorkspaceData | Partial. Editing and resume builder link. Public sharing and structured timelines pending |
| Achievements | Gallery based on recorded interviews, assessments and reviews | /api/interviews, /api/assessments, /api/study-content/progress | Partial. Unlock dates from recorded events. More achievement categories pending |
| Leaderboard | Opt-in rankings and category/period filters | /api/leaderboard, WorkspaceData, Interview and AssessmentAttempt | Partial. Learning scores use self-reported review events. Anti-abuse validation needed |
| STAR Story Builder | Guided four-stage editor and saved stories | /api/workspace/star-stories, WorkspaceData | Partial. Structural feedback only. AI feedback and practice linkage pending |
| Career Goals | Goal editor and weekly activity cards | /api/workspace/career-goals, /api/interviews, /api/assessments | Partial. Study minutes and resume completion are not automatically tracked |
| Coding Analytics and Weekly Progress | Charts and period summaries replace plain lists | /api/code/submissions, /api/interviews | Partial. Coding charts use recorded submissions. Full browser verification pending |

## Other routes

Dashboard, interview setup and reports, DSA Sheet, compiler, authentication, billing, profile and settings retain their existing implementations. Resume builder, job description matcher, question bank and notifications retain dedicated or existing workspace flows. Their complete responsive and end-to-end regression audit remains pending. Existing coding execution and payment integrations were not exercised with billable requests.

## Next verification

Start the API and client with the intended environment, sign in, and inspect each route at desktop and mobile widths. Verify saving and refreshing a deck, roadmap, application and goal; complete an assessment; inspect charts with and without evaluated data. Check existing compiler and interview flows with authorized test settings. See CONTENT_INVENTORY.md for counts and content gaps.
