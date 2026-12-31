import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { Script, runInNewContext } from "node:vm";
import { buildJavaTemplate } from "../src/dsaJava.js";
import { buildPythonTemplate } from "../src/dsaPython.js";
import { buildCppTemplate } from "../src/dsaCpp.js";
import { buildJavaScriptTemplate } from "../src/dsaJavaScript.js";
import { buildCsharpTemplate } from "../src/dsaCsharp.js";
import { QUESTIONS } from "../src/dsaQuestions.js";

const python = [];
const pythonRuns = [];
const java = [];
for (const q of QUESTIONS) {
  for (const [language, build] of Object.entries({
    java: buildJavaTemplate, python: buildPythonTemplate, cpp: buildCppTemplate,
    javascript: buildJavaScriptTemplate, csharp: buildCsharpTemplate
  })) {
    const source = build(q);
    if (language === "java") java.push(source);
    for (const marker of ["BEGIN SOLUTION", "END SOLUTION", "BEGIN DRIVER", "END DRIVER"]) {
      if (!source.includes(marker)) throw Error(`${q.id} ${language}: missing ${marker}`);
    }
    if (language === "javascript") new Script(source, { filename: q.id + ".js" });
    if (language === "python") python.push([q.id, source]);
    if (process.argv.includes("--run") && language === "javascript") {
      for (const test of q.tests) {
        const output = [];
        const context = {
          console: { log: (...args) => output.push(args.join(" ")) },
          process: { stdout: { write: value => output.push(String(value)) } },
          require: name => name === "fs" ? { readFileSync: () => test.input } : (() => { throw Error(name); })()
        };
        try { runInNewContext(source, context, { timeout: 1000 }); }
        catch (error) { throw Error(`${q.id} JavaScript starter: ${error.message}`); }
      }
    }
    if (language === "python") for (const test of q.tests) pythonRuns.push([q.id, source, test.input]);
  }
}
if (process.argv.includes("--java")) {
  const dir = mkdtempSync(join(tmpdir(), "acevia-templates-"));
  try {
    const files = java.map((source, i) => {
      const folder = join(dir, "p" + i);
      mkdirSync(folder);
      writeFileSync(join(folder, "Main.java"), "package p" + i + ";\n" + source);
      return "p" + i + "/Main.java";
    });
    const result = spawnSync("javac", ["-d", ".", ...files], { cwd: dir, encoding: "utf8", maxBuffer: 5_000_000 });
    if (result.status !== 0) throw Error(result.stderr || result.error?.message);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
if (process.argv.includes("--run")) {
  const result = spawnSync("python", ["-c", `import sys,json,io,contextlib
items=json.load(sys.stdin)
for name,source,data in items:
    sys.stdin=io.StringIO(data)
    output=io.StringIO()
    try:
        with contextlib.redirect_stdout(output): exec(compile(source,name+'.py','exec'),{})
    except Exception as e: raise Exception(name+': '+str(e)) from e
print(len(items))`], { input: JSON.stringify(pythonRuns), encoding: "utf8", maxBuffer: 5_000_000 });
  if (result.status !== 0) throw Error(result.stderr || result.error?.message);
}
if (process.argv.includes("--python")) {
  const result = spawnSync("python", ["-c",
    "import sys,json; a=json.load(sys.stdin); [(compile(s,n+'.py','exec')) for n,s in a]; print(len(a))"
  ], { input: JSON.stringify(python), encoding: "utf8", maxBuffer: 5_000_000 });
  if (result.status !== 0) throw Error(result.stderr || result.error?.message);
}
console.log(`${QUESTIONS.length} problems × 5 templates checked`);
