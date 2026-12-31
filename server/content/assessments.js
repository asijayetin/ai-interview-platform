const {makeCatalog}=require("./catalog");

// Original multiple-choice questions, with stable IDs for assessment composition.
const technical = [
  ["java-1","Java","What happens when a Java String is modified?","A new string is returned","Its existing characters change","Its reference becomes null","Its hash code is always zero","Strings are immutable; operations return a result without changing the original."],
  ["java-2","Java","Which pair must be consistent for equal HashMap keys?","equals and hashCode","run and start","wait and sleep","clone and finalize","Equal keys must have equal hash codes."],
  ["java-3","Java","Does volatile make count++ atomic?","No, it is a read-modify-write operation","Yes, for every numeric type","Yes, if count starts at zero","Only in a HashMap","Visibility does not make a compound increment atomic."],
  ["python-1","Python","Which Python type has fixed element positions?","Tuple","List","Set","Dictionary","A tuple is immutable, though its elements can themselves be mutable."],
  ["python-2","Python","When is a default argument expression evaluated?","When the function is defined","On every call","Only on the first call","When the module is deleted","A mutable default can be shared across calls."],
  ["js-1","JavaScript","What does a closure retain access to?","Its lexical environment","Only global variables","Only its return value","The browser history","A closure retains access to bindings in its surrounding lexical scope."],
  ["js-2","JavaScript","Which normally runs first after the current stack clears?","A queued promise reaction","A zero-delay timer task","The next page load","A new synchronous statement","Promise reactions run as microtasks before the next task."],
  ["react-1","React","What should an effect cleanup do for an event listener?","Remove the listener","Add another listener","Reset every component","Reload the page","Cleanup runs before a changed effect reruns and on unmount."],
  ["react-2","React","Which key best preserves a list item's identity?","A stable item ID","A random value each render","The current timestamp","The item index in every case","Stable IDs help React match siblings across renders."],
  ["sql-1","SQL","Which join retains unmatched rows from the left table?","LEFT JOIN","INNER JOIN","CROSS JOIN","A self join","A left join fills unmatched right-side columns with NULL."],
  ["sql-2","SQL","Which clause filters groups after aggregation?","HAVING","WHERE","ORDER BY","LIMIT","HAVING applies conditions to groups."],
  ["mongo-1","MongoDB","When is embedding often a good fit?","Related bounded data is read together","Every relationship grows without limit","All records must be separate","The document exceeds size limits","Embedding can keep related data together within document limits."],
  ["os-1","Operating systems","What can trigger a page fault?","Access to a missing or protected mapping","Every arithmetic instruction","A successful disk write only","A CPU cache hit","The OS handles the fault or rejects the access."],
  ["net-1","Networks","Which exchange establishes a TCP connection?","SYN, SYN-ACK, ACK","ACK, FIN, ACK","GET, POST, PUT","DNS, ARP, DNS","The three-way handshake synchronizes sequence numbers."],
  ["dsa-1","DSA","Which structure removes the most recently added item?","Stack","Queue","Unordered set","Heap","A stack follows last-in, first-out ordering."],
  ["dsa-2","DSA","Which structure supports breadth-first traversal?","Queue","Stack only","Sorted array only","A single counter","A queue visits discovered vertices in increasing distance."],
  ["cloud-1","Cloud","What does a load balancer distribute?","Traffic across backends","Source code across files","Encryption keys to users","Database schemas to clients","Health checks can help avoid failed backends."],
  ["ml-1","Machine learning","What can data leakage do to evaluation?","Inflate measured performance","Guarantee generalization","Remove all bias","Make labels unnecessary","Keep evaluation information separate from training."],
  ["design-1","System design","What does a cache TTL bound?","How long an entry remains valid in the cache","The size of every response","The number of database tables","The network round trip","TTL limits cache lifetime; freshness still depends on invalidation."],
  ["python-3","Python","What does a context manager commonly release?","A resource such as an open file","Every global variable","All Python threads","The interpreter","The exit method can release resources even when a block raises."],
  ["sql-3","SQL","What does a composite index contain?","Keys based on multiple columns","Only the table name","Every query result","A transaction log only","The order of indexed columns affects which predicates can use it."],
  ["mongo-2","MongoDB","What is a document in MongoDB?","A BSON record of fields and values","A SQL join","A database server","A fixed-size index","Documents store field values and may contain nested documents."],
  ["dsa-3","DSA","What is the time complexity of binary search on a sorted array?","O(log n)","O(n²)","O(n)","O(1) in every case","Each comparison halves the remaining search range."],
  ["ml-2","Machine learning","What does recall measure?","The fraction of actual positives found","The fraction of predicted positives correct","Training time","The number of features","Recall is true positives divided by all actual positives."],
  ["js-3","JavaScript","What does typeof null return in JavaScript?","object","null","undefined","number","This historical behavior makes explicit null checks useful."],
  ["react-3","React","What triggers a render after a state update?","React schedules an update for the component","The browser reloads the page","The DOM is always replaced","All effects run before rendering","React schedules rendering and commits changes as needed."]
].map(([id,topic,q,correct,b,c,d,why])=>({id,type:"Technical",topic,q,options:[b,correct,c,d],answer:1,why}));

const definitions = [
  ["java","Java fundamentals","Beginner",8,["java-1","java-2","java-3"]],
  ["python","Python foundations","Beginner",6,["python-1","python-2","python-3"]],
  ["web","Web application fundamentals","Intermediate",8,["js-1","js-2","js-3"]],
  ["react","React fundamentals","Beginner",6,["react-1","react-2","react-3"]],
  ["sql","Relational queries","Beginner",6,["sql-1","sql-2","sql-3"]],
  ["mongo","MongoDB foundations","Beginner",6,["mongo-1","mongo-2","sql-3"]],
  ["systems","Systems fundamentals","Intermediate",8,["os-1","net-1","cloud-1","design-1"]],
  ["dsa","Data structures and traversal","Beginner",6,["dsa-1","dsa-2","dsa-3"]],
  ["ai","AI application foundations","Intermediate",6,["ml-1","ml-2","design-1"]],
  ["campus","Campus quantitative practice","Beginner",10,["problem-1","problem-2","problem-3","problem-4","problem-5"]],
  ["reasoning","Logical reasoning","Beginner",8,["problem-13","problem-14","problem-15","problem-16","problem-17"]],
  ["aptitude","Applied quantitative skills","Intermediate",10,["problem-7","problem-9","problem-10","problem-11","problem-12"]],
  ["mixed","Software placement practice","Intermediate",10,["java-2","sql-1","dsa-2","net-1","problem-6"]]
];
function assessmentLibrary(){
  const problems=makeCatalog().filter(r=>r.options?.length).map(r=>({id:r.id,type:r.type,topic:r.category,difficulty:r.difficulty,q:r.title,options:r.options,answer:r.correct,why:r.explanation}));
  const byId=new Map([...technical.map(q=>({...q,difficulty:"Intermediate"})),...problems].map(q=>[q.id,q]));
  const base=definitions.map(([id,title,difficulty,minutes,ids])=>({id,title,difficulty,minutes,questions:ids.map(key=>byId.get(key)).filter(Boolean)}));
  const bank=[...byId.values()];
  const topics=["Java","Python","JavaScript","React","Backend","SQL","DBMS","Operating systems","Networks","DSA","Machine learning","Cloud","System design","Aptitude","Reasoning","Verbal"];
  const extra=[];
  for(const topic of topics){
    const pool=bank.filter(q=>q.topic===topic||q.type===topic);
    if(pool.length<3)continue;
    for(const [suffix,label,minutes,count] of [["quick","Quick revision",5,3],["core","Core practice",10,5],["extended","Extended practice",15,8]]){
      if(suffix==="extended"&&pool.length<6)continue;
      const offset=suffix==="core"?1:suffix==="extended"?2:0;
      const rotated=[...pool.slice(offset),...pool.slice(0,offset)];
      extra.push({id:"topic-"+topic.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"-"+suffix,title:topic+" · "+label,
        difficulty:suffix==="extended"?"Intermediate":"Beginner",minutes,questions:rotated.slice(0,count)});
    }
  }
  const mix=(types,count)=>{const pools=types.map(t=>bank.filter(q=>q.type===t));const result=[];
    for(let i=0;result.length<count&&pools.some(p=>p.length>i);i++)for(const p of pools)if(p[i]&&result.length<count)result.push(p[i]);
    return result;};
  const placement=mix(["Aptitude","Reasoning","Verbal","Technical"],100);
  const mixed=[15,30,45,60,120].map((minutes,i)=>({id:"placement-"+minutes,title:"Campus placement · "+minutes+" minute mock",
    difficulty:i<2?"Beginner":"Intermediate",minutes,questions:placement.slice(0,[5,12,20,30,100][i])}));
  return [...base,...extra,...mixed];
}
module.exports={assessmentLibrary};

