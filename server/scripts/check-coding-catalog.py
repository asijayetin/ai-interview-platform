"""Verify the bundled Python runner against all stored examples."""
import concurrent.futures
import json
import subprocess
import sys

WORKER = r"""
import contextlib, io, json, sys
p=json.load(sys.stdin)
for case in p["testCases"]:
    sys.stdin=io.StringIO(case["input"])
    out=io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(p["referenceCode"],"<reference>","exec"), {"__name__":"__main__"})
        actual=json.loads(out.getvalue())
        expected=json.loads(case["output"])
        if actual != expected:
            if not (p.get("unordered") and isinstance(actual,list) and isinstance(expected,list)
                    and sorted(map(str,actual))==sorted(map(str,expected))):
                raise ValueError("output mismatch: "+str(actual)[:100]+" != "+str(expected)[:100])
    except BaseException as e:
        print(type(e).__name__+": "+str(e)[:200]);sys.exit(1)
"""

def check(p):
    try:
        r=subprocess.run([sys.executable,"-I","-c",WORKER],input=json.dumps(p),capture_output=True,text=True,timeout=12)
        return None if r.returncode==0 else (p["title"],(r.stdout+r.stderr)[:250])
    except subprocess.TimeoutExpired:
        return (p["title"],"timeout")

if __name__=="__main__":
    rows=json.load(sys.stdin)
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        bad=[r for r in pool.map(check,rows) if r]
    print(json.dumps({"checked":len(rows),"failed":len(bad),"examples":bad[:30]},ensure_ascii=True))
    sys.exit(bool(bad))
