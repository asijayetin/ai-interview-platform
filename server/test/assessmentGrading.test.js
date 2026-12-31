const test=require("node:test"),assert=require("node:assert/strict");
const {assessmentLibrary}=require("../content/assessments");
const {grade}=require("../assessmentRoutes");
test("assessment library has distinct valid questions and a 100-question mock",()=>{
 const configs=assessmentLibrary();assert.ok(configs.length>=60);
 for(const c of configs){assert.equal(new Set(c.questions.map(q=>q.id)).size,c.questions.length,c.id);
  for(const q of c.questions){assert.ok(q.options[q.answer]!=null&&q.why,q.id);}}
 const full=configs.find(c=>c.id==="placement-120");assert.equal(full.minutes,120);assert.equal(full.questions.length,100);
});
test("server grading distinguishes incorrect and unattempted responses",()=>{
 const a={createdAt:new Date(0),submittedAt:new Date(30000),answers:{0:1,1:0},questions:[
  {topic:"SQL",answer:1,difficulty:"Beginner"},{topic:"SQL",answer:1,difficulty:"Beginner"},{topic:"Java",answer:0,difficulty:"Intermediate"}]};
 const r=grade(a);assert.equal(r.correct,1);assert.equal(r.incorrect,1);assert.equal(r.unattempted,1);
 assert.equal(r.accuracy,50);assert.equal(r.seconds,30);assert.equal(r.groups.SQL.total,2);
});
