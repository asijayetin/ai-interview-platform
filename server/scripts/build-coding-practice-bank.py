"""Build a distinct, verified practice catalog from local reference archives.

Inputs are downloaded separately. See CONTENT_CODING_PRACTICE.md.
"""
import ast
import copy
import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / ".bank-work"
import html

def plain_html(content):
    content = re.sub(r"<sup[^>]*>(.*?)</sup>", r"^\1", content, flags=re.I | re.S)
    content = re.sub(r"</(?:p|li|div|ul|ol)>", "\n", content, flags=re.I)
    return html.unescape(re.sub(r"<[^>]+>", "", content)).replace("\xa0", " ")

def clean_metadata(content):
    plain=plain_html(content)
    statement=re.split(r"Example\s+\d+\s*:|Constraints:|Follow-up:",plain,maxsplit=1,flags=re.I)[0].strip()
    statement=re.sub(r"\n{3,}", "\n\n", statement)
    match=re.search(r"Constraints:\s*(.*?)(?:Follow-up:|$)",plain,re.S|re.I)
    limits=[line.strip().lstrip("* ") for line in match[1].splitlines() if line.strip()] if match else []
    return statement,limits
new = zipfile.ZipFile(WORK / "newbank.zip")
doocs_data = zipfile.ZipFile(WORK / "doocs.zip")
metadata = json.loads(doocs_data.read("leetcode-main/solution/result.json"))
questions = []
for q in metadata:
    if q["category"] != "Algorithms" or not q["frontend_question_id"].isdigit():
        continue
    content = q.get("content_en") or ""
    plain = re.sub(r"</(?:p|li|div|ul|ol)>", "\n", content, flags=re.I)
    plain = html.unescape(re.sub(r"<[^>]+>", "", plain)).replace("\xa0", " ")
    parts = re.split(r"Example\s+\d+\s*:", plain, flags=re.I)
    description, constraints = clean_metadata(content)
    examples = []
    for part in parts[1:]:
        m = re.search(r"Input:\s*(.*?)\s*Output:\s*(.*?)(?=\n|Explanation:|Constraints:|$)", part, re.S | re.I)
        if m:
            examples.append({"input":m[1].strip(), "output":m[2].strip()})
    snippets = {s["langSlug"]:s["code"] for s in q.get("code_snippets", [])}
    questions.append({"frontend_id": str(int(q["frontend_question_id"])), "problem_slug": q["question_title_slug"],
        "title": q["title_en"], "difficulty": q["difficulty_en"], "code_snippets": snippets,
        "topics": q.get("tags_en", []), "description": description, "constraints": constraints, "examples": examples})
known = {q["frontend_id"] for q in questions}
for path in new.namelist():
    if "/questions/dsa/" not in path or not path.endswith(".json"): continue
    q=json.loads(new.read(path))
    if q["id"] in known or not str(q["id"]).isdigit(): continue
    questions.append({"frontend_id":str(q["id"]), "problem_slug":q["slug"], "title":q["title"],
      "difficulty":q["difficulty"], "code_snippets":q.get("starterCode",{}),
      "topics":q.get("tags",[]), "description":q["statement"].split("**Example")[0],
      "constraints":q.get("constraints",[]), "examples":q.get("examples",[])})
questions.sort(key=lambda q: int(q["frontend_id"]))
archive = zipfile.ZipFile(WORK / "doocs.zip")
kamyu = zipfile.ZipFile(WORK / "solutions.zip")
kamyu_python = {n.rsplit("/", 1)[-1][:-3]: n for n in kamyu.namelist()
                if "/Python/" in n and n.endswith(".py")}
files = {}
for entry in archive.namelist():
    match = re.search(r"/(\d+)\.[^/]+/Solution\.(java|py|js|cpp|cs)$", entry)
    if match:
        files.setdefault(int(match[1]), {})[match[2]] = entry

def parse_value(text):
    text = text.strip()
    try:
        return json.loads(text)
    except (ValueError, TypeError):
        return ast.literal_eval(text)

def parse_example(text):
    match = re.search(r"(?:^|\n)Input:\s*(.*?)\s*\nOutput:\s*(.*?)(?=\n(?:Explanation|Note|Constraints):|$)", text, re.S | re.I)
    if not match:
        return None
    raw, result = match.groups()
    # Split only at top-level argument separators.
    parts = re.split(r',\s*(?=[A-Za-z_]\w*\s*=)', raw)
    args = {}
    try:
        for part in parts:
            key, val = part.split("=", 1)
            args[key.strip()] = parse_value(val)
        return args, parse_value(result.strip().splitlines()[0])
    except (ValueError, SyntaxError, IndexError):
        return None

def signature(q):
    java = q.get("code_snippets", {}).get("java", "")
    match = re.search(r"public\s+([\w\[\]<>]+)\s+(\w+)\(([^()]*)\)\s*\{", java)
    if not match:
        return None
    ret, name, raw = match.groups()
    types = {"int", "long", "boolean", "double", "String", "char", "int[]", "long[]", "String[]", "char[]", "int[][]", "char[][]", "boolean[]", "double[]", "List<Integer>", "List<String>", "List<Boolean>", "List<Double>", "List<List<Integer>>", "List<List<String>>", "TreeNode", "ListNode"}
    if ret not in types:
        return None
    params = []
    for part in raw.split(",") if raw.strip() else []:
        p = re.fullmatch(r"\s*([\w\[\]<>]+)\s+(\w+)\s*", part)
        if not p or p[1] not in types:
            return None
        params.append((p[1], p[2]))
    return ret, name, params

def valid_type(value, typ):
    if typ in ("TreeNode", "ListNode"):
        return value is None or isinstance(value, list) and all(v is None or type(v) is int for v in value)
    if typ.startswith("List<"):
        return isinstance(value, list) and all(valid_type(v, typ[5:-1]) for v in value)
    typ = {"Integer":"int", "Boolean":"boolean", "Double":"double"}.get(typ, typ)
    if typ.endswith("[]"):
        return isinstance(value, list) and all(valid_type(v, typ[:-2]) for v in value)
    if typ in ("String", "char"):
        return isinstance(value, str) and (typ != "char" or len(value) == 1)
    if typ == "boolean":
        return type(value) is bool
    return type(value) in (int, float) if typ == "double" else type(value) is int and -(2**31) <= value < 2**31

def equivalent(a, b):
    if isinstance(a, (float, int)) and not isinstance(a, bool) and isinstance(b, (float, int)):
        return abs(a-b) <= 1e-6 * max(1, abs(b))
    if isinstance(a,list) and isinstance(b,list):
        return len(a)==len(b) and all(equivalent(x,y) for x,y in zip(a,b))
    return a == b

def run_reference(source, name, args, params, ret):
    runner = """import json,sys,contextlib,io
ns={}
exec(sys.stdin.readline(),ns)
name,args,params,ret=json.loads(sys.stdin.readline())
class ListNode:
    def __init__(self,val=0,next=None): self.val,self.next=val,next
class TreeNode:
    def __init__(self,val=0,left=None,right=None): self.val,self.left,self.right=val,left,right
ns.update(ListNode=ListNode,TreeNode=TreeNode)
def make(t,v):
    if t=="ListNode":
        head=None
        for x in reversed(v or []): head=ListNode(x,head)
        return head
    if t=="TreeNode":
        if not v or v[0] is None: return None
        root=TreeNode(v[0]); queue=[root]; i=1
        for node in queue:
            for attr in ("left","right"):
                if i>=len(v): break
                child=TreeNode(v[i]) if v[i] is not None else None
                setattr(node,attr,child)
                if child: queue.append(child)
                i+=1
        return root
    return v
with contextlib.redirect_stdout(io.StringIO()):
    result=getattr(ns['Solution'](),name)(*[make(t,v) for (t,_),v in zip(params,args)])
if ret=="ListNode":
    out=[]
    while result is not None: out.append(result.val); result=result.next
    result=out
if ret=="TreeNode":
    out=[]; queue=[result] if result else []
    for node in queue:
        out.append(node.val if node else None)
        if node: queue.extend([node.left,node.right])
    while out and out[-1] is None: out.pop()
    result=out
print(json.dumps(result,allow_nan=False,separators=(',',':')))
"""
    try:
        # JSON-encode source on one line; the worker executes only archived reference code.
        runner = runner.replace("exec(sys.stdin.readline(),ns)", "from typing import *\nfrom collections import *\nfrom functools import *\nfrom itertools import *\nfrom math import *\nimport heapq, bisect, math, collections, functools, itertools\nns.update(globals())\nexec(json.loads(sys.stdin.readline()),ns)")
        p = subprocess.run([sys.executable, "-I", "-c", runner],
                           input=json.dumps(source) + "\n" + json.dumps([name, args, params, ret]) + "\n",
                           text=True, capture_output=True, timeout=2)
        return json.loads(p.stdout) if p.returncode == 0 else None
    except (ValueError, subprocess.TimeoutExpired):
        return None

def variants(args, params):
    for i, (typ, _) in enumerate(params):
        value = args[i]
        choices = []
        if typ in ("int", "long"):
            choices = [value-1, value+1, 0, 1]
        elif typ == "String":
            choices = [value[:-1], value+"a", value[1:]]
        elif isinstance(value, list):
            choices = [value[:-1], value[1:], list(reversed(value))]
        for v in choices:
            if v == value: continue
            new = copy.deepcopy(args); new[i] = v
            yield new

def satisfies_simple_bounds(args, params, constraints):
    def power(n,p): return (-1 if int(n)<0 else 1)*abs(int(n))**int(p or 1)
    for (typ,name),value in zip(params,args):
        fields=[(name,value)] if type(value) is int else []
        if isinstance(value,(str,list)): fields.append((name+".length",len(value)))
        for field,v in fields:
            for line in constraints:
                m=re.fullmatch(r"(-?\d+)(?:\^(\d+))?\s*<=\s*"+re.escape(field)+r"\s*<=\s*(-?\d+)(?:\^(\d+))?",line)
                if m and not power(*m.groups()[:2])<=v<=power(*m.groups()[2:]):return False
    return True

out = []
counts = {"Easy": 0, "Medium": 0}
for q in questions:
    difficulty = q["difficulty"]
    if difficulty not in counts or counts[difficulty] >= {"Easy": 700, "Medium": 300}[difficulty]:
        continue
    try:
        number = int(q["frontend_id"])
    except (ValueError, TypeError):
        continue
    sig = signature(q)
    refs = files.get(number, {})
    if not sig or ("py" not in refs and q["problem_slug"] not in kamyu_python):
        continue
    ret, name, params = sig
    sources = {lang: archive.read(path).decode("utf8").replace("\r\n", "\n") for lang, path in refs.items()}
    if "py" not in sources:
        sources["py"] = kamyu.read(kamyu_python[q["problem_slug"]]).decode("utf8").replace("\r\n", "\n")
    py = sources["py"]
    if not re.search(r"\bdef " + re.escape(name) + r"\(", py):
        continue
    cases = []
    for ex in q.get("examples", []):
        try:
            parsed = (parse_example("Input: " + ex["input"] + "\nOutput: " + ex["output"]))
        except (KeyError, TypeError):
            parsed = None
        if not parsed:
            continue
        values, expected = parsed
        if set(values) != {p[1] for p in params}:
            continue
        args = [values[n] for _, n in params]
        if not all(valid_type(v, t) for v, (t, _) in zip(args, params)):
            continue
        if not satisfies_simple_bounds(args,params,q["constraints"]):
            continue
        actual = run_reference(py, name, args, params, ret)
        if actual is None or not equivalent(actual, expected):
            continue
        if all(c["args"] != args for c in cases):
            cases.append({"args": args, "output": actual})
        if len(cases) == 3:
            break
    if not cases:
        continue
    if len(cases) < 3:
        candidates = [a for c in list(cases) for a in variants(c["args"], params)]
        for args in candidates:
            if not all(valid_type(v,t) for v,(t,_) in zip(args,params)):
                continue
            if not satisfies_simple_bounds(args,params,q["constraints"]):
                continue
            if any(c["args"] == args for c in cases):
                continue
            actual = run_reference(py, name, args, params, ret)
            if actual is not None and valid_type(actual, ret):
                cases.append({"args": args, "output": actual})
                if len(cases) == 3:
                    break
    if len(cases) != 3 or not all(valid_type(c["output"], ret) for c in cases):
        continue
    # Keep factual metadata and independently constructed examples. Full editorial text is not bundled.
    description = re.sub(r"<[^>]+>", "", q.get("description", "")).split("**Constraints:")[0].strip()
    description = re.sub(r"[*_\x60]", "", description)
    out.append({"id": number, "slug": q["problem_slug"], "title": q["title"], "difficulty": difficulty,
                "topics": q.get("topics", []), "description": description, "constraints": q.get("constraints", []),
                "returnType": ret, "name": name, "params": params, "cases": cases, "references": sources})
    counts[difficulty] += 1
    if len(out) % 100 == 0:
        print(len(out), counts, flush=True)
    if counts == {"Easy": 700, "Medium": 300}:
        break
(ROOT / "content/coding-practice-catalog.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf8")
print("Built", len(out), counts, flush=True)
