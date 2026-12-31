const test=require("node:test");
const assert=require("node:assert/strict");
const {makeCatalog}=require("../content/catalog");
const {validateCatalog}=require("../content/validate");
test("catalog has unique valid resources and answer options",()=>{
  const rows=makeCatalog();
  assert.equal(validateCatalog(rows),rows.length);
  assert.ok(rows.some(r=>r.type==="Technical"));
  assert.ok(rows.some(r=>r.type==="Aptitude"));
  assert.ok(rows.some(r=>r.type==="Reasoning"));
  assert.deepEqual(rows.map(r=>r.id),makeCatalog().map(r=>r.id));
});
test("reject duplicate titles and invalid answers",()=>{
  const rows=makeCatalog();
  assert.throws(()=>validateCatalog([...rows,rows[0]]));
  assert.throws(()=>validateCatalog([{...rows.find(r=>r.options),correct:99}]));
});
