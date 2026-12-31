const test=require("node:test");
const assert=require("node:assert/strict");
const {makeCatalog}=require("../content/catalog");
const {getLesson}=require("../content/placementLessons");
test("every placement topic has a concept, rule, shortcut and example",()=>{
  const topics=new Set(makeCatalog().filter(r=>["Aptitude","Reasoning","Verbal"].includes(r.type)).map(r=>r.category));
  for(const topic of topics){
    const l=getLesson(topic);
    assert.ok(l&&l.introduction&&l.formula&&l.trick&&l.example,topic);
  }
  assert.equal(getLesson("unknown"),null);
});
