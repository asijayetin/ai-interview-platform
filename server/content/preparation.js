const {makeCatalog}=require("./catalog");
const topics=new Set(makeCatalog().map(r=>r.category));
const tracks=[
  ["Java developer","Java|OOP|DBMS|SQL|DSA|Git"],
  ["Python developer","Python|OOP|REST APIs|SQL|Algorithms|Git"],
  ["Frontend developer","HTML|CSS|JavaScript|React|TypeScript|Next.js"],
  ["Backend developer","Node.js|Express|REST APIs|DBMS|Authentication|System design"],
  ["Full-stack developer","JavaScript|React|Express|SQL|Sessions|Docker"],
  ["MERN developer","JavaScript|React|Node.js|Express|MongoDB|REST APIs"],
  ["FastAPI developer","Python|FastAPI|REST APIs|SQL|Docker|CORS"],
  ["DSA preparation","DSA|Algorithms|Java|System design|Git|Software engineering"],
  ["System design","System design|Networks|DBMS|Cloud|Microservices|Redis"],
  ["Campus placement","Aptitude|Reasoning|HR|Communication|DSA|OOP"],
  ["SQL developer","SQL|DBMS|PostgreSQL|MySQL|MongoDB|Software engineering"],
  ["AI engineer","LLMs|RAG|AI agents|AI evaluation|Python|REST APIs"],
  ["ML engineer","Machine learning|Deep learning|AI evaluation|Python|Docker|Cloud"],
  ["DevOps engineer","Linux|Docker|Kubernetes|CI/CD|Cloud|Networks"],
  ["Data analyst","SQL|Aptitude|Python|DBMS|Communication|HR"],
  ["Cloud engineer","Cloud|AWS|Azure|Google Cloud|Networks|Kubernetes"],
  ["JavaScript engineer","JavaScript|TypeScript|Node.js|React|WebSockets|Git"],
  ["C++ engineer","C++|DSA|Algorithms|Operating systems|Computer architecture|Git"],
  ["Systems engineer","C|Rust|Operating systems|Computer architecture|Networks|Linux"],
  ["API security","Authentication|Authorization|JWT|OAuth|Sessions|API security"],
  ["Database engineer","DBMS|SQL|PostgreSQL|MySQL|MongoDB|Redis"],
  ["Data science","Python|Machine learning|Deep learning|NLP|AI evaluation|SQL"],
  ["Software engineering","Software engineering|Git|Algorithms|OOP|System design|Communication"],
  ["Technical communication","Communication|HR|Software engineering|REST APIs|System design|OOP"],
  ["Interview readiness","HR|Communication|Technical|Aptitude|Reasoning|DSA"]
];
const companies=["TCS","Infosys","Wipro","Accenture","Cognizant","Capgemini","HCLTech","Tech Mahindra","IBM","Deloitte","Microsoft","Amazon","Google","Adobe","Oracle","Cisco","Salesforce","SAP"];
// Suggested study directions, not claims about an employer's interview process.
const companyFocus={
  TCS:["Java|OOP|SQL|Aptitude|HR","Explain how you would validate a small business application."],
  Infosys:["Java|DBMS|Algorithms|Reasoning|Communication","Design a database-backed service and explain its trade-offs."],
  Wipro:["REST APIs|Java|SQL|Aptitude|HR","Describe how two services exchange and validate data."],
  Accenture:["Cloud|System design|SQL|Communication|HR","Outline a cloud migration and its risks."],
  Cognizant:["SQL|Python|DBMS|Reasoning|HR","Explain how you would investigate inconsistent reporting data."],
  Capgemini:["Software engineering|Git|Java|Aptitude|Communication","Plan tests for a feature delivered by a team."],
  HCLTech:["Linux|Networks|Operating systems|SQL|HR","Describe how you would diagnose a slow service."],
  "Tech Mahindra":["Networks|REST APIs|System design|Reasoning|HR","Explain the path of a request through a networked service."],
  IBM:["System design|DBMS|Cloud|Java|Communication","Design an integration between two enterprise systems."],
  Deloitte:["SQL|Python|Aptitude|Communication|HR","Present a data finding to a nontechnical stakeholder."],
  Microsoft:["C++|C#|System design|Algorithms|Cloud","Compare two approaches to scaling a service."],
  Amazon:["DSA|System design|Java|AWS|HR","Explain a reliability trade-off in an online service."],
  Google:["Algorithms|DSA|Networks|System design|Communication","Compare time and space costs for a search solution."],
  Adobe:["JavaScript|React|C++|System design|Communication","Design a responsive interface for editing media."],
  Oracle:["SQL|DBMS|Java|Cloud|System design","Explain how an index affects a transactional workload."],
  Cisco:["Networks|Linux|Python|Operating systems|System design","Trace a packet and identify possible failure points."],
  Salesforce:["JavaScript|REST APIs|SQL|Authentication|Communication","Design a secure integration for customer records."],
  SAP:["SQL|Java|DBMS|REST APIs|Communication","Describe a data flow between inventory and billing."]
};
function preparation(){
  const catalog=makeCatalog();
  const roadmaps=tracks.map(([title,sequence],i)=>{
    const order=sequence.split("|").map(t=>topics.has(t)?t:({"Authorization":"Authentication","Technical":"Software engineering"}[t]||t));
    const phases=[0,2,4].map((start,j)=>({title:["Foundations","Applied practice","Interview review"][j],hours:[4,6,4][j],
      topics:order.slice(start,start+2).map(topic=>({topic,resources:catalog.filter(r=>r.category===topic||r.type===topic).slice(0,4).map(r=>({id:r.id,title:r.title}))}))}));
    return {id:"path-"+(i+1),title,skills:order,difficulty:"Intermediate",hours:14,description:"Build foundations, apply core concepts and prepare for role-focused interviews.",phases};
  });
  const employers=companies.map((name,i)=>({id:"company-"+(i+1),name,careerUrl:require("./companyLinks").links[name],
    overview:"Suggested practice for "+name+" technology roles. Check the employer's careers site for current role details.",
    practicePrompt:companyFocus[name][1],
    roles:["Software engineer","Developer","Technology analyst"],
    topics:companyFocus[name][0].split("|").map(topic=>({topic,resources:catalog.filter(r=>r.category===topic||r.type===topic).slice(0,3).map(r=>({id:r.id,title:r.title}))})),
    roadmapId:"path-10"}));
  return {roadmaps,companies:employers};
}
module.exports={preparation};

