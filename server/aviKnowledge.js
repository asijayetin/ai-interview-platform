const entries = [
  ["dashboard","Dashboard","Overview of your preparation and recommended next steps."],
  ["interview-hub","AI Mock Interview","Configure a voice or text mock interview and review feedback."],
  ["interview-library","Interview Library","Browse interview preparation material."],
  ["resume-review","Resume Analyzer","Upload a resume for analysis and improvement suggestions."],
  ["resume-builder","Resume Builder","Write and preview a resume."],
  ["jd-matcher","Job Description Matcher","Compare resume details with a job description."],
  ["question-library","Question Bank","Browse interview questions."],
  ["daily-practice","Daily Practice","Practice learning questions regularly."],
  ["flashcards","Flashcards","Review and create revision decks."],
  ["assessments","Assessments","Take timed assessments and review attempts."],
  ["aptitude","Aptitude","Practice quantitative, reasoning and verbal questions."],
  ["learning-roadmap","Learning Roadmap","Review learning milestones and planning."],
  ["dsa-sheet","DSA Sheet","Practice topic-wise data structure and algorithm problems."],
  ["compiler","Online Compiler","Run code in the compiler workspace."],
  ["practice","Coding Practice","Practice coding problems in a chosen language."],
  ["jobs","Explore Jobs","Explore job opportunities."],
  ["skill-analysis","Skill Analysis","Review evaluated skills and scores."],
  ["interview-report","Interview Reports","Review available interview feedback."],
  ["interview-history","Interview History","Review saved interview sessions."],
  ["weekly-progress","Weekly Progress","Review saved preparation activity."],
  ["career-profile","Career Profile","Maintain career information."],
  ["career-goals","Career Goals","Set and track career goals."],
  ["upgrade","Plans","Review available plans and payment options."],
  ["study-plan","Study Plan","View the ₹259 Study Plan Plus, included coding resources and access options."],
  ["settings","Settings","Manage account preferences and security."]
];
const matchers = [
  [/linked.?list|\bdsa\b|data structures/i,"dsa-sheet"], [/compiler/i,"compiler"],
  [/coding|algorithm|programming/i,"practice"], [/mock interview|prepare.*interview|start.*interview/i,"interview-hub"],
  [/resume.*analy|analy.*resume/i,"resume-review"], [/resume.*build/i,"resume-builder"],
  [/job description/i,"jd-matcher"], [/flashcard/i,"flashcards"], [/aptitude|reasoning|quantitative/i,"aptitude"],
  [/roadmap|milestone/i,"learning-roadmap"], [/skill analysis|weak.*skill/i,"skill-analysis"],
  [/interview.*(report|feedback)/i,"interview-report"], [/opportunit|explore jobs/i,"jobs"],
  [/payment|plan|subscription/i,"upgrade"], [/password|account settings/i,"settings"]
];
function actionsFor(text) {
  return matchers.filter(([re])=>re.test(text)).slice(0,3).map(([,id])=>({id,label:entries.find(e=>e[0]===id)[1]}));
}
module.exports = { entries, actionsFor, ids: new Set(entries.map(e=>e[0])) };
