export const workspaceGroups = {
  Prepare: [
    ["interview-hub","AI Mock Interview","mic","/prepare/interviews"],
    ["interview-library","Interview Library","book","/prepare/interview-library"],
    ["resume-review","Resume Analyzer","file","/prepare/resume-analyzer"],
    ["resume-builder","Resume Builder","file","/prepare/resume-builder"],
    ["jd-matcher","Job Description Matcher","file","/prepare/jd-matcher"],
    ["question-library","Interview Question Bank","book","/prepare/question-bank"],
    ["hr-prep","HR Interview Preparation","mic","/prepare/hr"]
  ],
  Learn: [
    ["daily-practice","Daily Practice","book","/learn/daily-practice"],
    ["flashcards","Flashcards","book","/learn/flashcards"],
    ["assessments","Assessments","file","/learn/assessments"],
    ["aptitude","Aptitude and Reasoning","spark","/learn/aptitude"],
    ["communication","Communication Skills","mic","/learn/communication"],
    ["learning-roadmap","Learning Roadmap","book","/learn/roadmap"]
  ],
  Coding: [
    ["coding","Coding Workspace","code","/coding"],
    ["dsa-sheet","DSA Sheet","code","/coding/dsa-sheet"],
    ["compiler","Online Compiler","code","/coding/compiler"],
    ["practice","Coding Practice","code","/coding/practice"],
    ["submissions","My Submissions","file","/coding/submissions"],
    ["coding-analytics","Coding Analytics","chart","/coding/analytics"],
    ["coding-interview","Coding Interview","code","/coding/interview"]
  ],
  Opportunities: [
    ["jobs","Explore Jobs","card","/opportunities/jobs"],
    ["saved-jobs","Saved Jobs","card","/opportunities/saved"],
    ["applications","Application Tracker","file","/opportunities/applications"],
    ["company-prep","Company Preparation","book","/opportunities/company-prep"]
  ],
  Insights: [
    ["analytics","Performance Analytics","chart","/insights/analytics"],
    ["interview-history","Interview History","file","/insights/history"],
    ["interview-report","Interview Reports","file","/insights/reports"],
    ["skill-analysis","Skill Analysis","chart","/insights/skills"],
    ["weekly-progress","Weekly Progress","chart","/insights/weekly-progress"]
  ],
  Growth: [
    ["career-profile","Career Profile","user","/growth/career-profile"],
    ["achievements","Achievements","spark","/growth/achievements"],
    ["leaderboard","Leaderboard","chart","/growth/leaderboard"],
    ["star-stories","STAR Story Builder","file","/growth/star-stories"],
    ["career-goals","Career Goals","card","/growth/goals"]
  ]
};
export const routeEntries = [
  ["dashboard","Dashboard","grid","/dashboard"],
  ...Object.values(workspaceGroups).flat(),
  ["notifications","Notifications","file","/notifications"],
  ["study-plan","Study Plan","book","/study-plan"],
  ["settings","Settings","settings","/settings"],
  ["upgrade","Plans","card","/plans"],
  ["profile","Profile","user","/profile"],
  ["interview-setup","Interview setup","mic","/prepare/interview-setup"],
  ["text-interview","Text interview","mic","/prepare/text-interview"],
  ["voice-interview","Voice interview","mic","/prepare/voice-interview"],
  ["interview","Interview practice","mic","/prepare/session"],
  ["onboarding","Candidate profile","user","/onboarding"],
  ["organizer","Organizer","grid","/organizer"],
  ["edit-profile","Edit profile","user","/profile/edit"],
  ["privacy","Privacy","settings","/settings/privacy"],
  ["practice-library","Practice library","book","/prepare/practice-library"],
  ["tutor","AI tutor","book","/learn/tutor"],
];
const publicRoutes = [["home","/"],["login","/login"],["signup","/signup"],["forgot-password","/forgot-password"]];
export const pathFor = id => routeEntries.find(entry => entry[0] === id)?.[3] || publicRoutes.find(entry=>entry[0]===id)?.[1];
export const pageFor = pathname => {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  return routeEntries.find(entry => entry[3] === normalized)?.[0] ||
    publicRoutes.find(entry => entry[1] === normalized)?.[0];
};
