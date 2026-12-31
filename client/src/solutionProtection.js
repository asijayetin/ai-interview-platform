import { EditorState } from "@codemirror/state";
import { ExternalChange } from "@uiw/react-codemirror";

// Keep the newline before each closing marker in the scaffold. Deleting the
// entire editable body must leave the closing marker on its own line.
export function editableRanges(source) {
  const ranges = [];
  let searchFrom = 0;
  for (const name of ["MEMBERS", "SOLUTION", "HELPERS"]) {
    const beginPattern = new RegExp(`^[ \\t]*(?:\\/\\/|#)[ \\t]*BEGIN ${name}[ \\t]*$`, "gm");
    beginPattern.lastIndex = searchFrom;
    const begin = beginPattern.exec(source);
    if (!begin) continue;
    const newline = source.indexOf("\n", begin.index + begin[0].length);
    if (newline < 0) continue;
    const endPattern = new RegExp(`^[ \\t]*(?:\\/\\/|#)[ \\t]*END ${name}[ \\t]*$`, "gm");
    endPattern.lastIndex = newline + 1;
    const end = endPattern.exec(source);
    if (!end) continue;
    const from = newline + 1;
    const to = Math.max(from, end.index - 1);
    ranges.push({ from, to });
    searchFrom = end.index + end[0].length;
  }
  return ranges;
}

export const protectScaffold = EditorState.changeFilter.of(transaction => {
  if (!transaction.docChanged || transaction.annotation(ExternalChange)) return true;
  const ranges = editableRanges(transaction.startState.doc.toString());
  if (!ranges.length) return false;
  let allowed = true;
  transaction.changes.iterChanges((from, to) => {
    if (!ranges.some(range => from >= range.from && to <= range.to)) allowed = false;
  });
  // A pasted marker must not redefine the protected scaffold.
  if (/^[ \t]*(?:\/\/|#)[ \t]*(?:BEGIN|END) (?:MEMBERS|SOLUTION|HELPERS|DRIVER)[ \t]*$/m.test(
    transaction.newDoc.toString()
  )) {
    const markers = source => source.match(/^[ \t]*(?:\/\/|#)[ \t]*(?:BEGIN|END) (?:MEMBERS|SOLUTION|HELPERS|DRIVER)[ \t]*$/gm) || [];
    if (JSON.stringify(markers(transaction.newDoc.toString())) !== JSON.stringify(markers(transaction.startState.doc.toString()))) allowed = false;
  }
  return allowed;
});

// The visible Solution file is freely editable, including imports, fields and
// method declarations. Keep only the boundary comments used to attach the
// hidden test driver intact.
export const protectEditorBoundaries = EditorState.changeFilter.of(transaction => {
  if (!transaction.docChanged || transaction.annotation(ExternalChange)) return true;
  const markers = source => source.match(/^[ \t]*(?:\/\/|#)[ \t]*(?:BEGIN|END) (?:MEMBERS|SOLUTION|HELPERS|DRIVER)[ \t]*$/gm)?.map(s=>s.trim()) || [];
  return JSON.stringify(markers(transaction.startState.doc.toString())) === JSON.stringify(markers(transaction.newDoc.toString()));
});
