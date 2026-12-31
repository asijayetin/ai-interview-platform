const test=require("node:test");
const assert=require("node:assert/strict");
const {assessmentLibrary}=require("../content/assessments");
const {preparation}=require("../content/preparation");
const {makeCatalog}=require("../content/catalog");

test("assessment definitions contain complete valid questions",()=>{
  const sets=assessmentLibrary();
  assert.equal(new Set(sets.map(s=>s.id)).size,sets.length);
  for(const set of sets){
    assert.ok(set.questions.length>=3,set.id);
    for(const q of set.questions){
      assert.equal(new Set(q.options).size,q.options.length,q.id);
      assert.ok(q.answer>=0&&q.answer<q.options.length&&q.why,q.id);
    }
  }
});
test("preparation plans link to existing resources",()=>{
  const {roadmaps,companies}=preparation();
  const ids=new Set(makeCatalog().map(r=>r.id));
  assert.equal(new Set(roadmaps.map(r=>r.id)).size,roadmaps.length);
  for(const path of roadmaps)for(const phase of path.phases)for(const topic of phase.topics){
    assert.ok(topic.resources.length, path.title+" / "+topic.topic);
    assert.ok(topic.resources.every(r=>ids.has(r.id)));
  }
  for(const company of companies){
    assert.ok(roadmaps.some(r=>r.id===company.roadmapId));
    assert.ok(company.practicePrompt);
    assert.ok(company.topics.every(t=>t.resources.length&&t.resources.every(r=>ids.has(r.id))),company.name);
  }
});
