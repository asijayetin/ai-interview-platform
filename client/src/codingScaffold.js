// Find a Java block's closing brace without counting braces in comments or strings.
function closingBrace(source, open) {
  let depth = 0, quote = "", comment = "";
  for (let i = open; i < source.length; i++) {
    const c = source[i], next = source[i + 1];
    if (comment === "line") { if (c === "\n") comment = ""; continue; }
    if (comment === "block") { if (c === "*" && next === "/") { comment = ""; i++; } continue; }
    if (quote) { if (c === "\\") i++; else if (c === quote) quote = ""; continue; }
    if (c === "/" && next === "/") { comment = "line"; i++; continue; }
    if (c === "/" && next === "*") { comment = "block"; i++; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === "{") depth++;
    if (c === "}" && --depth === 0) return i;
  }
  return -1;
}

function arrangeJavaHelpers(source) {
  const solution = /\bclass\s+Solution\b[^\n{]*\{/.exec(source);
  const end = /^[ \t]*\/\/[ \t]*END SOLUTION[ \t]*\r?$/m.exec(source);
  if (!solution || !end) return source;
  const open = solution.index + solution[0].lastIndexOf("{");
  const close = closingBrace(source, open);
  if (close < end.index) return source;
  const helper = /^[ \t]*\/\/[ \t]*BEGIN HELPERS[ \t]*\r?\n[\s\S]*?^[ \t]*\/\/[ \t]*END HELPERS[ \t]*(?:\r?\n|$)/m.exec(source);
  if (!helper) return source;
  const main = /^[ \t]*(?:public\s+)?static\s+void\s+main\s*\(/m.exec(source.slice(open, close));
  const mainAt = main ? open + main.index : close;
  const methodClose = source.indexOf("}", end.index + end[0].length);
  if (methodClose < 0 || methodClose >= close) return source;
  if (helper.index > methodClose && helper.index < mainAt && helper.index < close) return source;
  const block = helper[0].trimEnd().split(/\r?\n/).map(line => "    " + line.trimStart()).join("\n") + "\n";
  const without = source.slice(0, helper.index) + source.slice(helper.index + helper[0].length);
  const insert = without.indexOf("}", without.indexOf("END SOLUTION", end.index) + "END SOLUTION".length) + 1;
  if (!insert) return source;
  return without.slice(0, insert) + "\n\n" + block + without.slice(insert);
}

// Java fields must be declared at class scope. Give them their own editable
// region above the method, while leaving the class declaration and driver fixed.
export function ensureJavaMembersRegion(source, language) {
  if (language !== "java" || typeof source !== "string" ||
      /^[ \t]*\/\/[ \t]*BEGIN MEMBERS[ \t]*\r?$/m.test(source)) return source;
  const solution = /\bclass\s+Solution\b[^\n{]*\{/.exec(source);
  const body = /^[ \t]*\/\/[ \t]*BEGIN SOLUTION[ \t]*\r?$/m.exec(source);
  if (!solution || !body || solution.index + solution[0].length >= body.index) return source;
  const at = solution.index + solution[0].length;
  return source.slice(0, at) + "\n    // BEGIN MEMBERS\n    // Add class fields here, e.g. static int[] dp;\n    // END MEMBERS\n" + source.slice(at).replace(/^\r?\n/, "");
}

// Only hide a driver that follows the editable solution. Malformed templates
// must remain visible so a driver marker cannot swallow the Solution class.
export function ensureHelperRegion(source, language) {
  if (language === "java" && source) source = arrangeJavaHelpers(source);
  if (!source || /^[ \t]*(?:\/\/|#)[ \t]*BEGIN HELPERS[ \t]*\r?$/m.test(source)) return source || "";
  const solutionEnd = /^[ \t]*(?:\/\/|#)[ \t]*END SOLUTION[ \t]*\r?$/m.exec(source);
  if (!solutionEnd) return source;
  const driver = /^[ \t]*(?:\/\/|#)[ \t]*BEGIN DRIVER[ \t]*\r?$/m.exec(source);
  const limit = driver?.index ?? source.length;
  if (limit <= solutionEnd.index) return source;
  const python = language === "python";
  const classBased = /\bclass\s+Solution\b/.test(source.slice(0, solutionEnd.index));
  let at = limit;
  let indent = "";
  if (classBased && !python) {
    if (language === "java") {
      const end = solutionEnd.index + solutionEnd[0].length;
      const close = source.indexOf("}", end);
      if (close < 0 || close >= limit) return source;
      at = close + 1;
    } else at = source.lastIndexOf("}", limit);
    if (at <= solutionEnd.index) return source;
    indent = "    ";
  } else if (classBased && python) {
    indent = "    ";
  }
  const comment = python ? "#" : "//";
  const region = `\n${indent}${comment} BEGIN HELPERS\n${indent}${comment} Add optional helper functions here.\n${indent}${comment} END HELPERS\n`;
  const result = source.slice(0, at) + region + source.slice(at);
  return language === "java" ? arrangeJavaHelpers(result) : result;
}

export function hasFunctionScaffold(source, name) {
  if (typeof source !== "string" || !/^[A-Za-z_][A-Za-z0-9_]{0,49}$/.test(name || "")) return false;
  const begin = /^[ \t]*(?:\/\/|#)[ \t]*BEGIN SOLUTION[ \t]*\r?$/m.exec(source);
  const end = /^[ \t]*(?:\/\/|#)[ \t]*END SOLUTION[ \t]*\r?$/m.exec(source);
  if (!begin || !end || end.index <= begin.index) return false;
  const declaration = new RegExp("(?:\\bdef\\s+|(?:[A-Za-z_$][\\w.$<>?,\\[\\]*&]*[ \\t]+)+)" + name + "\\s*\\([^)]*\\)[^\\n{;]*[:{]", "m");
  const driver = /^[ \t]*(?:\/\/|#)[ \t]*BEGIN DRIVER[ \t]*\r?$/m.exec(source);
  return declaration.test(source.slice(0, begin.index)) && (!driver || driver.index > end.index);
}

export function getDriverRange(source, language) {
  const solutionEnd = /^[ \t]*(?:\/\/|#)[ \t]*END SOLUTION[ \t]*\r?$/m.exec(source);
  if (!solutionEnd) return null;
  const begin = /^[ \t]*(?:\/\/|#)[ \t]*BEGIN DRIVER[ \t]*\r?$/m.exec(source);
  if (begin) {
    const endPattern = /^[ \t]*(?:\/\/|#)[ \t]*END DRIVER[ \t]*\r?$/gm;
    endPattern.lastIndex = begin.index + begin[0].length;
    const end = endPattern.exec(source);
    if (end && begin.index > solutionEnd.index) {
      const newline = source.indexOf("\n", end.index + end[0].length);
      return { from: begin.index, to: newline < 0 ? source.length : newline + 1 };
    }
    return null;
  }
  if (language === "java") {
    const main = /^[ \t]*(?:(?:public|private|protected)\s+)?static\s+void\s+main\s*\([^\n]*\)\s*\{/m.exec(source);
    if (main && main.index > solutionEnd.index) {
      const close = closingBrace(source, main.index + main[0].lastIndexOf("{"));
      if (close >= 0) return { from: main.index, to: close + 1 };
    }
  }
  const patterns = {
    java: /^[ \t]*(?:(?:public|protected|private|final|abstract)\s+)*class\s+Main\b[^\n]*\{/m,
    csharp: /^[ \t]*(?:(?:public|protected|private|internal|static|sealed|abstract)\s+)*class\s+Program\b[^\n]*\{/m,
    cpp: /^[ \t]*(?:(?:signed\s+)?int)\s+main\s*\(/m,
    python: /^[ \t]*if\s+__name__\s*==\s*["']__main__["']\s*:/m
  };
  const driver = patterns[String(language || "").toLowerCase()]?.exec(source);
  return driver && driver.index > solutionEnd.index ? { from: driver.index, to: source.length } : null;
}
