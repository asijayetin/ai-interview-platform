const vocabulary=[
 ["concise","brief","lengthy","uncertain"],["resilient","able to recover","easily broken","unwilling to listen"],
 ["meticulous","very careful","careless","hasty"],["ambiguous","open to multiple meanings","perfectly clear","irrelevant"],
 ["prudent","careful and sensible","reckless","impatient"],["obsolete","no longer in use","recently introduced","essential"],
 ["candid","honest and direct","evasive","hostile"],["feasible","possible to do","impossible","costly"],
 ["subtle","not immediately obvious","obvious","loud"],["diligent","hard-working","lazy","careless"],
 ["impartial","fair to all sides","biased","angry"],["innovative","introducing new ideas","unoriginal","outdated"],
 ["coherent","logically connected","confused","silent"],["tentative","not yet certain","definitive","irrelevant"],
 ["scarce","in short supply","abundant","valuable"],["vivid","clear and striking","dull","vague"],
 ["robust","strong and dependable","fragile","complex"],["lucid","easy to understand","confusing","lengthy"],
 ["explicit","clearly stated","implied","hidden"],["implicit","suggested without being stated","directly stated","false"],
 ["detrimental","harmful","helpful","neutral"],["versatile","adaptable to different uses","limited","fragile"],
 ["imminent","about to happen","distant","unlikely"],["credible","believable","doubtful","irrelevant"],
 ["analytical","examining parts carefully","impulsive","indifferent"],["equitable","fair","unequal","unusual"],
 ["redundant","unnecessarily repeated","essential","original"],["ambitious","aiming for achievement","apathetic","timid"],
 ["neutral","not taking sides","biased","excited"],["adaptive","able to adjust","rigid","obsolete"],
 ["pragmatic","focused on practical results","impractical","uncertain"],["eloquent","expressive and persuasive","inarticulate","silent"],
 ["dormant","inactive for a time","active","permanent"],["transparent","open and clear","secretive","opaque"],
 ["rational","based on reason","irrational","emotional"],["impartiality","fairness","bias","confusion"],
 ["sustainable","able to continue over time","short-lived","wasteful"],["rigorous","thorough and exacting","casual","vague"],
 ["tentativeness","lack of certainty","confidence","speed"],["systematic","following an organized method","random","careless"],
 ["diminish","reduce","increase","maintain"],["facilitate","make easier","obstruct","delay"],
 ["mitigate","make less severe","worsen","ignore"],["allocate","assign for a purpose","remove","combine"],
 ["derive","obtain from a source","discard","conceal"],["infer","draw a conclusion","state a fact directly","deny"],
 ["validate","check soundness","invalidate","guess"],["prioritize","arrange by importance","randomize","ignore"],
 ["synthesize","combine into a whole","separate","repeat"],["articulate","express clearly","conceal","hesitate"]
];
function makeVerbal(){return vocabulary.flatMap(([word,meaning,bad1,bad2],i)=>{
 const contexts=["In a project review, the word","In a workplace discussion, the word","In a formal interview, the word","In a written proposal, the word","In a team update, the word","In a research summary, the word","In a feedback meeting, the word","In a planning document, the word","In a presentation, the word","In a professional email, the word"];
 return contexts.map((prefix,j)=>{
  const title=prefix+' “'+word+'” most closely means what?';
  const answer=meaning, options=[bad1,bad2,["unrelated","temporary","automatic"][j%3]].filter(x=>x!==answer);
  return ["Verbal","Vocabulary",title,answer,options.join("|"),'“'+word+'” means '+meaning+'. The other choices do not capture its meaning in this context.',"Choose the closest definition."];
 });
});}
module.exports={makeVerbal};
