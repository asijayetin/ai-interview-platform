const catalog=require("./content/coding-practice-catalog.json");
const languages=["Java","C++","Python","JavaScript","C#"];
const keys={Java:"java","C++":"cpp",Python:"py",JavaScript:"js","C#":"cs"};
const fsType=t=>t.endsWith("[]")?t.slice(0,-2):t.startsWith("List<")?({"Integer":"int","Boolean":"boolean","Double":"double"}[t.slice(5,-1)]||t.slice(5,-1)):null;
const base=t=>t.replace(/\[\]/g,"");
// A line-oriented, length-prefixed format supports strings and nested arrays.
function encode(t,v){
  const inner=fsType(t);
  if(inner)return [String(v.length),...v.flatMap(x=>encode(inner,x))];
  if(t==="TreeNode"||t==="ListNode")return [String((v||[]).length),...(v||[]).map(x=>x===null?"null":String(x))];
  if(t==="String"||t==="char")return [Buffer.from(String(v),"utf8").toString("base64")];
  return [String(v)];
}
function inputFor(q,args){return q.params.flatMap(([t],i)=>encode(t,args[i])).join("\n")+"\n";}
const javaReader=`
  static ListNode readListNode(Scanner s){int n=Integer.parseInt(s.nextLine());ListNode head=null,tail=null;for(int i=0;i<n;i++){ListNode v=new ListNode(Integer.parseInt(s.nextLine()));if(head==null)head=v;else tail.next=v;tail=v;}return head;}
  static TreeNode readTreeNode(Scanner s){int n=Integer.parseInt(s.nextLine());if(n==0)return null;String first=s.nextLine();if(first.equals("null"))return null;TreeNode root=new TreeNode(Integer.parseInt(first));Queue<TreeNode> q=new LinkedList<>();q.add(root);int i=1;while(i<n&&!q.isEmpty()){TreeNode p=q.remove();for(int side=0;side<2&&i<n;side++,i++){String v=s.nextLine();TreeNode c=v.equals("null")?null:new TreeNode(Integer.parseInt(v));if(side==0)p.left=c;else p.right=c;if(c!=null)q.add(c);}}return root;}
  static String str(Scanner s){return new String(Base64.getDecoder().decode(s.nextLine()),java.nio.charset.StandardCharsets.UTF_8);}
  static String json(Object x){
    if(x==null)return "null";
    if(x instanceof ListNode){StringJoiner j=new StringJoiner(",","[","]");while(x!=null){ListNode n=(ListNode)x;j.add(json(n.val));x=n.next;}return j.toString();}
    if(x instanceof TreeNode){StringJoiner j=new StringJoiner(",","[","]");Queue<TreeNode> q=new LinkedList<>();q.add((TreeNode)x);List<String> a=new ArrayList<>();while(!q.isEmpty()){TreeNode n=q.remove();a.add(n==null?"null":json(n.val));if(n!=null){q.add(n.left);q.add(n.right);}}while(!a.isEmpty()&&a.get(a.size()-1).equals("null"))a.remove(a.size()-1);return "["+String.join(",",a)+"]";}
    if(x instanceof List){StringJoiner j=new StringJoiner(",","[","]");for(Object v:(List<?>)x)j.add(json(v));return j.toString();}
    if(x.getClass().isArray()){StringJoiner j=new StringJoiner(",","[","]");for(int i=0;i<java.lang.reflect.Array.getLength(x);i++)j.add(json(java.lang.reflect.Array.get(x,i)));return j.toString();}
    if(x instanceof String || x instanceof Character){String v=x.toString().replace("\\\\","\\\\\\\\").replace("\\\"","\\\\\\\"").replace("\\n","\\\\n").replace("\\r","\\\\r").replace("\\t","\\\\t");return "\\\""+v+"\\\"";}
    return x.toString();
  }`;
function javaRead(t){
  const inner=fsType(t);
  if(inner)return `read${t.startsWith("List<")?t.replace(/[^A-Za-z]/g,""):t.replace(/\[\]/g,"A")}(s)`;
  if(t==="TreeNode"||t==="ListNode")return `read${t}(s)`;
  return ({int:"Integer.parseInt(s.nextLine())",long:"Long.parseLong(s.nextLine())",double:"Double.parseDouble(s.nextLine())",
    boolean:"Boolean.parseBoolean(s.nextLine())",String:"str(s)",char:"str(s).charAt(0)"})[t];
}
function javaReaders(types){
  const needed=new Set();
  function add(t){const inner=fsType(t);if(inner){add(inner);needed.add(t);}}
  types.forEach(add);
  return [...needed].map(t=>{
    const inner=fsType(t);
    if(t.startsWith("List<"))return `
  static ${t} read${t.replace(/[^A-Za-z]/g,"")}(Scanner s){int n=Integer.parseInt(s.nextLine());${t} a=new ArrayList<>();for(int i=0;i<n;i++)a.add(${javaRead(inner)});return a;}`;
    return `
  static ${t} read${t.replace(/\[\]/g,"A")}(Scanner s){int n=Integer.parseInt(s.nextLine());${t} a=new ${base(t)}[n]${"[]".repeat((t.match(/\[\]/g)||[]).length-1)};for(int i=0;i<n;i++)a[i]=${javaRead(inner)};return a;}`;
  }).join("");
}
function program(q,language,reference=false){
  const types=q.params.map(p=>p[0]), name=q.name, ret=q.returnType;
  const source=q.references[keys[language]];
  if(reference&&!source)return null;
  const cases=q.cases.map(c=>({input:inputFor(q,c.args),output:JSON.stringify(c.output),
    args:c.args,displayInput:q.params.map(([,n],i)=>n+" = "+JSON.stringify(c.args[i])).join(", ")}));
  let code,fn=name;
  if(language==="Java"){
    const args=types.map(javaRead);
    const signature=`public static ${ret} ${name}(${q.params.map(([t,n])=>t+" "+n).join(", ")})`;
    const body=ret==="boolean"?"false":ret==="String"||ret.endsWith("[]")||ret.startsWith("List<")||ret.endsWith("Node")?"null":ret==="char"?"'\\0'":"0";
    const treeClass="class TreeNode {int val;TreeNode left,right;TreeNode(){} TreeNode(int v){val=v;} TreeNode(int v,TreeNode l,TreeNode r){val=v;left=l;right=r;}}\n";
    const listClass="class ListNode {int val;ListNode next;ListNode(){} ListNode(int v){val=v;} ListNode(int v,ListNode n){val=v;next=n;}}\n";
    const nodes=(types.includes("TreeNode")||ret==="TreeNode"?treeClass:"")+(types.includes("ListNode")||ret==="ListNode"?listClass:"");
    const starter=`import java.util.*;\n${nodes}class Solution {\n  ${signature} {\n    // BEGIN SOLUTION\n    return ${body};\n    // END SOLUTION\n  }\n  // BEGIN HELPERS\n  // END HELPERS\n}\n`;
    const ref=(source||"").replace(/^import .*;\s*/gm,"").replace(/\bpublic\s+class\s+Solution\b/,"class Solution");
    const hiddenNodes=(!types.includes("TreeNode")&&ret!=="TreeNode"?treeClass:"")+(!types.includes("ListNode")&&ret!=="ListNode"?listClass:"");
    const driver=`// BEGIN DRIVER\n${hiddenNodes}class Main {\n${javaReader}\n${javaReaders(types)}\n  public static void main(String[] args){Scanner s=new Scanner(System.in);Object result=new Solution().${name}(${args.join(",")});System.out.println(${ret.endsWith("Node")?'result==null?"[]":':""}json(result));}\n}\n// END DRIVER\n`;
    const pair=/\bPair\s*</.test(ref)?"class Pair<K,V>{final K key;final V value;Pair(K k,V v){key=k;value=v;}K getKey(){return key;}V getValue(){return value;}}\n":"";
    code=(reference?"import java.util.*;\nimport java.util.function.*;\nimport java.util.stream.*;\nimport java.util.regex.*;\nimport static java.lang.Math.*;\n"+nodes+pair+ref+"\n":starter)+driver;
  } else if(language==="Python"){
    const nodes=`class ListNode:
    def __init__(self, val=0, next=None): self.val, self.next = val, next
class TreeNode:
    def __init__(self, val=0, left=None, right=None): self.val, self.left, self.right = val, left, right
`;
    const stub=`class Solution:\n    def ${name}(self${q.params.map(([,n])=>", "+n).join("")}):\n        # BEGIN SOLUTION\n        return None\n        # END SOLUTION\n`;
    const driver=`\n# BEGIN DRIVER\nimport sys, json, base64\n_it=iter(sys.stdin.read().splitlines())\ndef read(t):\n    if t.endswith("[]"): return [read(t[:-2]) for _ in range(int(next(_it)))]\n    if t.startswith("List<"): return [read(t[5:-1].replace("Integer","int")) for _ in range(int(next(_it)))]\n    v=next(_it)\n    if t in ("String","char"): return base64.b64decode(v).decode("utf8")\n    if t=="boolean": return v=="true"\n    return float(v) if t=="double" else int(v)\ndef node(t):
    n=int(next(_it))
    vals=[next(_it) for _ in range(n)]
    if t=="ListNode":
        head=None
        for v in reversed(vals): head=ListNode(int(v),head)
        return head
    if not vals or vals[0]=="null": return None
    root=TreeNode(int(vals[0])); queue=[root]; i=1
    for p in queue:
        for side in ("left","right"):
            if i>=n: break
            v=vals[i]; i+=1
            child=None if v=="null" else TreeNode(int(v))
            setattr(p,side,child)
            if child: queue.append(child)
    return root
args=[node(t) if t.endswith("Node") else read(t) for t in ${JSON.stringify(types)}]
result=Solution().${name}(*args)
if "${ret}"=="ListNode":
    a=[]
    while result: a.append(result.val); result=result.next
    result=a
if "${ret}"=="TreeNode":
    a=[]; queue=[result] if result else []
    for p in queue:
        a.append(p.val if p else None)
        if p: queue.extend([p.left,p.right])
    while a and a[-1] is None: a.pop()
    result=a
print(json.dumps(result,ensure_ascii=False,separators=(",",":")))\n# END DRIVER\n`;
    code="from __future__ import annotations\nfrom typing import *\nfrom collections import *\nfrom functools import *\nfrom itertools import *\nfrom math import *\nfrom heapq import *\nfrom bisect import *\nfrom string import *\nfrom operator import *\nimport heapq, bisect, math, collections, functools, itertools, string, re, operator, random\n"+nodes+(reference?source:stub)+driver;
  } else if(language==="JavaScript"){
    const nodes=`class ListNode {constructor(val=0,next=null){this.val=val;this.next=next;}}
class TreeNode {constructor(val=0,left=null,right=null){this.val=val;this.left=left;this.right=right;}}
`;
    const stub=`function ${name}(${q.params.map(p=>p[1]).join(",")}) {\n  // BEGIN SOLUTION\n  return null;\n  // END SOLUTION\n}\n`;
    const driver=`
 // BEGIN DRIVER
const lines=require("fs").readFileSync(0,"utf8").split("\\n");let pos=0;
function read(t){
 if(t.endsWith("[]"))return Array.from({length:Number(lines[pos++])},()=>read(t.slice(0,-2)));
 if(t.startsWith("List<"))return Array.from({length:Number(lines[pos++])},()=>read(t.slice(5,-1).replace("Integer","int")));
 if(t==="ListNode"||t==="TreeNode"){
  const n=Number(lines[pos++]), a=lines.slice(pos,pos+n).map(v=>v==="null"?null:Number(v));pos+=n;
  if(t==="ListNode"){let head=null;for(let i=n-1;i>=0;i--)head=new ListNode(a[i],head);return head;}
  if(!n||a[0]===null)return null;
  const root=new TreeNode(a[0]),q=[root];let i=1;
  for(const p of q)for(const side of ["left","right"]){if(i>=n)break;const v=a[i++];p[side]=v===null?null:new TreeNode(v);if(p[side])q.push(p[side]);}
  return root;
 }
 const v=lines[pos++];if(t==="String"||t==="char")return Buffer.from(v,"base64").toString("utf8");if(t==="boolean")return v==="true";return Number(v);
}
let result=${name}(...${JSON.stringify(types)}.map(read));
if("${ret}"==="ListNode"){const a=[];while(result){a.push(result.val);result=result.next;}result=a;}
if("${ret}"==="TreeNode"){const a=[],q=result?[result]:[];for(const p of q){a.push(p?p.val:null);if(p)q.push(p.left,p.right);}while(a.length&&a[a.length-1]===null)a.pop();result=a;}
console.log(JSON.stringify(result));
// END DRIVER
`;
    code=nodes+(reference?source:stub)+driver;
  } else {
    const cpp=t=>t==="TreeNode"||t==="ListNode"?t+"*":fsType(t)?`std::vector<${cpp(fsType(t))}>`:({String:"std::string",boolean:"bool",long:"long long",double:"double",char:"char",int:"int"})[t];
    const cs=t=>t==="TreeNode"||t==="ListNode"?t:t.startsWith("List<")?`List<${cs(fsType(t))}>`:fsType(t)?cs(fsType(t))+"[]":({String:"string",boolean:"bool",long:"long",double:"double",char:"char",int:"int"})[t];
    if(language==="C++"){
      const stub=`class Solution {public:\n  ${cpp(ret)} ${name}(${q.params.map(([t,n])=>cpp(t)+" "+n).join(",")}) {\n    // BEGIN SOLUTION\n    return {};\n    // END SOLUTION\n  }\n  // BEGIN HELPERS\n  // END HELPERS\n};\n`;
      const read=t=>fsType(t)?`read<${cpp(t)}>()`:`read<${cpp(t)}>()`;
      const driver=`\n// BEGIN DRIVER\ntemplate<class T> struct Reader {static T get(){string s;getline(cin,s);istringstream in(s);T v{};in>>boolalpha>>v;return v;}};\ntemplate<> struct Reader<string>{static string get(){string s;getline(cin,s);return decode(s);}};\ntemplate<> struct Reader<char>{static char get(){return Reader<string>::get().at(0);}};\ntemplate<class T> struct Reader<vector<T>>{static vector<T> get(){int n=Reader<int>::get();vector<T> v;for(int i=0;i<n;i++)v.push_back(Reader<T>::get());return v;}};\ntemplate<class T> T read(){return Reader<T>::get();}\ntemplate<class T> void print(vector<T> v);\nvoid print(string s){cout<<quoted(s);} void print(char c){print(string(1,c));} template<class T> void print(T v){cout<<boolalpha<<v;}\ntemplate<class T> void print(vector<T> v){cout<<"[";for(size_t i=0;i<v.size();i++){if(i)cout<<",";T item=v[i];print(item);}cout<<"]";}\nint main(){${types.map((t,i)=>`auto a${i}=${read(t)};`).join("")}Solution sol;auto result=sol.${name}(${types.map((_,i)=>"a"+i).join(",")});print(result);cout<<"\\n";}\n// END DRIVER`;
      // Decode base64 without external libraries.
      const decode=`string decode(string s){string chars="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",out;unsigned val=0;int bits=-8;for(char c:s){if(c=='=')break;auto p=chars.find(c);if(p==string::npos)continue;val=(val<<6)+p;bits+=6;if(bits>=0){out.push_back(char((val>>bits)&255));bits-=8;}}return out;}\n`;
      const nodes="struct ListNode{int val;ListNode* next;ListNode(int v=0):val(v),next(nullptr){}}; struct TreeNode{int val;TreeNode *left,*right;TreeNode(int v=0):val(v),left(nullptr),right(nullptr){}};\n";
      const nodeReaders=`template<> struct Reader<ListNode*>{static ListNode* get(){int n=Reader<int>::get();ListNode *head=nullptr,*tail=nullptr;while(n--){auto v=new ListNode(Reader<int>::get());if(head)tail->next=v;else head=v;tail=v;}return head;}};
template<> struct Reader<TreeNode*>{static TreeNode* get(){int n=Reader<int>::get();if(!n)return nullptr;string v;getline(cin,v);if(v=="null")return nullptr;auto root=new TreeNode(stoi(v));queue<TreeNode*> q;q.push(root);int i=1;while(i<n&&!q.empty()){auto p=q.front();q.pop();for(int j=0;j<2&&i<n;j++,i++){getline(cin,v);auto c=v=="null"?nullptr:new TreeNode(stoi(v));if(j)p->right=c;else p->left=c;if(c)q.push(c);}}return root;}};
`;
      const printers=`void print(ListNode* p){cout<<"[";bool first=true;while(p){if(!first)cout<<",";first=false;cout<<p->val;p=p->next;}cout<<"]";}
void print(TreeNode* p){vector<string> a;queue<TreeNode*> q;if(p)q.push(p);while(!q.empty()){auto n=q.front();q.pop();a.push_back(n?to_string(n->val):"null");if(n){q.push(n->left);q.push(n->right);}}while(!a.empty()&&a.back()=="null")a.pop_back();cout<<"[";for(int i=0;i<(int)a.size();i++){if(i)cout<<",";cout<<a[i];}cout<<"]";}
`;
      code="#include <bits/stdc++.h>\nusing namespace std;\n"+nodes+(reference?source:stub)+decode+driver.replace("template<class T> T read()",nodeReaders+"template<class T> T read()").replace("int main()",printers+"int main()");
    } else {
      fn=name[0].toUpperCase()+name.slice(1);
      const stub=`public class Solution {\n  public ${cs(ret)} ${fn}(${q.params.map(([t,n])=>cs(t)+" "+n).join(",")}) {\n    // BEGIN SOLUTION\n    return default;\n    // END SOLUTION\n  }\n}\n`;
      const read=t=>fsType(t)?`Read<${cs(t)}>("${t}")`:`Read<${cs(t)}>("${t}")`;
      const driver=`\n// BEGIN DRIVER\nclass Program {\n static T Read<T>(string t){object value;if(t.EndsWith("[]")){int n=int.Parse(Console.ReadLine());var el=typeof(T).GetElementType();var arr=Array.CreateInstance(el,n);for(int i=0;i<n;i++)arr.SetValue(typeof(Program).GetMethod("Read",System.Reflection.BindingFlags.Static|System.Reflection.BindingFlags.NonPublic).MakeGenericMethod(el).Invoke(null,new object[]{t.Substring(0,t.Length-2)}),i);value=arr;}else{string s=Console.ReadLine();value=t=="String"||t=="char"?System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(s)):s; if(t=="char")value=((string)value)[0];else if(t!="String")value=Convert.ChangeType(value,typeof(T),System.Globalization.CultureInfo.InvariantCulture);}return (T)value;}\n static void Main(){${types.map((t,i)=>`var a${i}=${read(t)};`).join("")}var result=new Solution().${fn}(${types.map((_,i)=>"a"+i).join(",")});Console.WriteLine(System.Text.Json.JsonSerializer.Serialize(result));}\n}\n// END DRIVER`;
      const nodes="public class ListNode {public int val;public ListNode next;public ListNode(int v=0){val=v;}} public class TreeNode {public int val;public TreeNode left,right;public TreeNode(int v=0){val=v;}}\n";
      const readers=`if(t=="ListNode"||t=="TreeNode"){int n=int.Parse(Console.ReadLine());var a=new string[n];for(int i=0;i<n;i++)a[i]=Console.ReadLine();if(t=="ListNode"){ListNode h=null;for(int i=n-1;i>=0;i--){var v=new ListNode(int.Parse(a[i]));v.next=h;h=v;}return (T)(object)h;}if(n==0||a[0]=="null")return default(T);var root=new TreeNode(int.Parse(a[0]));var q=new Queue<TreeNode>();q.Enqueue(root);int k=1;while(k<n&&q.Count>0){var p=q.Dequeue();for(int side=0;side<2&&k<n;side++,k++){var v=a[k]=="null"?null:new TreeNode(int.Parse(a[k]));if(side==0)p.left=v;else p.right=v;if(v!=null)q.Enqueue(v);}}return (T)(object)root;}`;
      const listReader=`if(t.StartsWith("List<")){int n=int.Parse(Console.ReadLine());var list=(System.Collections.IList)Activator.CreateInstance(typeof(T));var el=typeof(T).GetGenericArguments()[0];for(int i=0;i<n;i++)list.Add(typeof(Program).GetMethod("Read",System.Reflection.BindingFlags.Static|System.Reflection.BindingFlags.NonPublic).MakeGenericMethod(el).Invoke(null,new object[]{t.Substring(5,t.Length-6).Replace("Integer","int").Replace("Boolean","boolean").Replace("Double","double")}));return (T)list;}`;
      const format=`static object Format(object x){if(x is ListNode l){var a=new List<int>();while(l!=null){a.Add(l.val);l=l.next;}return a;}if(x is TreeNode t){var a=new List<object>();var q=new Queue<TreeNode>();q.Enqueue(t);while(q.Count>0){var p=q.Dequeue();a.Add(p==null?null:(object)p.val);if(p!=null){q.Enqueue(p.left);q.Enqueue(p.right);}}while(a.Count>0&&a[a.Count-1]==null)a.RemoveAt(a.Count-1);return a;}return x;}`;
      code="using System;\nusing System.Collections.Generic;\nusing System.Linq;\n"+nodes+(reference?source:stub)+driver.replace("object value;",readers+listReader+"object value;").replace(" static void Main()",format+" static void Main()").replace("Serialize(result)","Serialize(Format(result))");
    }
  }
  return {id:"lc-"+q.id,leetcodeId:q.id,argumentTypes:q.params.map(([type,name])=>({type,name})),
    description:q.description,constraints:q.constraints,unordered:/\b(?:any|any valid) order\b/i.test(q.description),title:q.title,difficulty:q.difficulty,category:q.topics.join(", ")||"Algorithms",
    question:q.description+(q.constraints.length?"\nConstraints: "+q.constraints.join("; "):"")+"\nImplement the required function. Examples are shown as function arguments below.",
    functionName:fn,starterCode:reference?undefined:code,referenceCode:reference?code:undefined,
    exampleInput:cases[0].input,exampleOutput:cases[0].output,testCases:cases};
}
function buildCatalog(language){
  if(!languages.includes(language))return [];
  return catalog.map(q=>{
    const p=program(q,language),r=program(q,"Python",true);
    return {...p,referenceCode:r.referenceCode};
  });
}
module.exports={catalog,buildCatalog,program,inputFor,languages};
