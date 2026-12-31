import test from "node:test";
import assert from "node:assert/strict";
import {parseDeckImport} from "../src/deckImport.js";
test("imports CSV and TSV with optional headers and quoted fields",()=>{
  assert.deepEqual(parseDeckImport('Question,Answer\r\n"Why, now?","A ""quoted"" answer"'),
    [{question:"Why, now?",answer:'A "quoted" answer'}]);
  assert.deepEqual(parseDeckImport("What?\tA\nWhen?\tB"),[{question:"What?",answer:"A"},{question:"When?",answer:"B"}]);
});
test("rejects malformed imports",()=>{
  assert.throws(()=>parseDeckImport("question,"));
  assert.throws(()=>parseDeckImport('"unfinished,answer'));
});
