// Accept two-column CSV or TSV, including quoted fields and embedded newlines.
export function parseDeckImport(text) {
  const input=String(text).replace(/^\uFEFF/,"").trim();
  if(!input)return [];
  const delimiter=input.split(/\r?\n/,1)[0].includes("\t")?"\t":",";
  const rows=[];let row=[],field="",quoted=false;
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(c==='"'){
      if(quoted&&input[i+1]==='"'){field+='"';i++;}
      else if(quoted||field==="")quoted=!quoted;
      else field+=c;
    }else if(!quoted&&c===delimiter){row.push(field.trim());field="";}
    else if(!quoted&&(c==="\n"||c==="\r")){
      if(c==="\r"&&input[i+1]==="\n")i++;
      row.push(field.trim());if(row.some(Boolean))rows.push(row);row=[];field="";
    }else field+=c;
  }
  if(quoted)throw Error("A quoted field is missing its closing quote.");
  row.push(field.trim());if(row.some(Boolean))rows.push(row);
  if(rows[0]?.[0]?.toLowerCase()==="question"&&rows[0]?.[1]?.toLowerCase()==="answer")rows.shift();
  if(rows.some(r=>r.length!==2||!r[0]||!r[1]))throw Error("Each row must contain a question and an answer.");
  if(rows.length>200)throw Error("Import up to 200 cards at a time.");
  return rows.map(([question,answer])=>({question,answer}));
}
