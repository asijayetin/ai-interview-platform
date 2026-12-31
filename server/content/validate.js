function validateCatalog(rows) {
  const ids=new Set(), titles=new Set();
  for (const r of rows) {
    const title=r.title?.trim().toLowerCase();
    if (!r.id || ids.has(r.id) || !title || titles.has(title) || !r.answer || !r.explanation ||
        !r.category || !r.type || !["Beginner","Intermediate","Advanced"].includes(r.difficulty))
      throw Error("Invalid or duplicate content: "+r.id);
    if (r.options && (r.options.length<4 || new Set(r.options).size!==r.options.length ||
        !Number.isInteger(r.correct) || r.options[r.correct]!==r.answer))
      throw Error("Invalid options: "+r.id);
    ids.add(r.id); titles.add(title);
  }
  return rows.length;
}
module.exports={validateCatalog};
