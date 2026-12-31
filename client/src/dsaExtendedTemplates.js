// Typed, locked-driver workspaces for the extended catalog.
export function extendedTemplate(question, language, answer=false) {
  const {typed}=question;
  const name=typed.signature.match(/(\w+)\(/)[1], hasK=typed.signature.includes("int k");
  const body=answer?typed.solution:"return 0;";
  const args=hasK?"a, k":"a";
  if(language==="java") return `import java.util.*;
import static java.util.Arrays.sort;
class Solution {
    ${typed.signature} {
        // BEGIN SOLUTION
        ${body}
        // END SOLUTION
    }
    // BEGIN HELPERS
    // Add helper methods here.
    // END HELPERS
}
// BEGIN DRIVER
class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] a = new int[n];
        for (int i=0;i<n;i++) a[i]=sc.nextInt();
        ${hasK?"int k=sc.nextInt();":""}
        System.out.println(Solution.${name}(${args}));
    }
}
// END DRIVER`;
  if(language==="python") return `import math
class Solution:
    @staticmethod
    def ${name}(a${hasK?", k":""}):
        # BEGIN SOLUTION
        return 0
        # END SOLUTION

    # BEGIN HELPERS
    # Add helper methods here.
    # END HELPERS
# BEGIN DRIVER
import sys
values = list(map(int, sys.stdin.read().split()))
n = values[0]
a = values[1:1+n]
${hasK?"k = values[n+1]":""}
print(Solution.${name}(${args}))
# END DRIVER`;
  if(language==="javascript") return `class Solution {
    static ${name}(${args}) {
        // BEGIN SOLUTION
        return 0;
        // END SOLUTION
    }
    // BEGIN HELPERS
    // Add helper methods here.
    // END HELPERS
}
// BEGIN DRIVER
const values = require("fs").readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
const n = values[0], a = values.slice(1, 1+n);
${hasK?"const k = values[n+1];":""}
console.log(Solution.${name}(${args}));
// END DRIVER`;
  if(language==="cpp") return `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    static long long ${name}(vector<int>& a${hasK?", int k":""}) {
        // BEGIN SOLUTION
        return 0;
        // END SOLUTION
    }
    // BEGIN HELPERS
    // Add helper methods here.
    // END HELPERS
};
// BEGIN DRIVER
int main() {
    int n; cin >> n; vector<int> a(n);
    for (int& x : a) cin >> x;
    ${hasK?"int k; cin >> k;":""}
    cout << Solution::${name}(${args}) << "\\n";
}
// END DRIVER`;
  if(language==="csharp") return `using System;
using System.Linq;
using System.Collections.Generic;
class Solution {
    public static long ${name}(int[] a${hasK?", int k":""}) {
        // BEGIN SOLUTION
        return 0;
        // END SOLUTION
    }
    // BEGIN HELPERS
    // Add helper methods here.
    // END HELPERS
}
// BEGIN DRIVER
class Program {
    static void Main() {
        var v=Console.In.ReadToEnd().Split((char[])null,StringSplitOptions.RemoveEmptyEntries).Select(int.Parse).ToArray();
        int n=v[0]; int[] a=v.Skip(1).Take(n).ToArray();
        ${hasK?"int k=v[n+1];":""}
        Console.WriteLine(Solution.${name}(${args}));
    }
}
// END DRIVER`;
  throw new Error("Unsupported language");
}
