import test from "node:test";
import assert from "node:assert/strict";
import {evaluated,average,bucket} from "../src/skillMetrics.js";
test("only distinct completed scores on the documented ten-point scale are included",()=>{
 const rows=[{_id:"a",score:8,createdAt:"2026-01-01",evaluationStatus:"Completed"},
 {_id:"a",score:8,createdAt:"2026-01-01"},{_id:"b",score:null,createdAt:"2026-01-02"},
 {_id:"c",score:80,createdAt:"2026-01-02"},{_id:"d",score:5,createdAt:"2026-01-02",evaluationStatus:"Failed"},
 {_id:"e",score:0,createdAt:"2026-01-03"}];
 const result=evaluated(rows);assert.equal(result.length,2);assert.equal(average(result.map(r=>r.score)),4);
 assert.equal(average([]),null);assert.equal(bucket(result,()=>"all")[0].count,2);
});
