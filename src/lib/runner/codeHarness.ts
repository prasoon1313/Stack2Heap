import type { Problem, SupportedLanguage } from "@/features/problems/types";

interface PySig {
  fnName: string;
  params: { name: string; pyType: string }[];
  retType: string;
  usesJsonDumps: boolean;
  sortsInnerGroups: boolean;
  sortsOuterResult: boolean;
}

function toCamel(s: string): string {
  return s.replace(/_([a-z0-9])/g, (_, ch: string) => ch.toUpperCase());
}

function parsePythonInfo(pyStarter: string | undefined): PySig {
  if (!pyStarter) {
    return {
      fnName: "solve",
      params: [{ name: "nums", pyType: "list[int]" }],
      retType: "int",
      usesJsonDumps: false,
      sortsInnerGroups: false,
      sortsOuterResult: false,
    };
  }

  const mainIdx = pyStarter.indexOf("if __name__");
  const head = mainIdx >= 0 ? pyStarter.slice(0, mainIdx) : pyStarter;
  const driver = mainIdx >= 0 ? pyStarter.slice(mainIdx) : "";
  const defs = [
    ...head.matchAll(/^def\s+(\w+)\(([^)]*)\)\s*(?:->\s*([^:]+))?:/gm),
  ];
  const last = defs[defs.length - 1];
  const fnName = last?.[1] || "solve";
  const rawParams = last?.[2] || "";
  const retType = (last?.[3] || "int").trim();

  const params = rawParams
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .map((part, idx) => {
      const colon = part.indexOf(":");
      if (colon === -1) return { name: part || `arg${idx}`, pyType: "list[int]" };
      return {
        name: part.slice(0, colon).trim() || `arg${idx}`,
        pyType: part.slice(colon + 1).trim(),
      };
    });

  return {
    fnName,
    params,
    retType,
    usesJsonDumps: /print\(\s*json\.dumps/.test(driver),
    sortsInnerGroups: /\[sorted\([^)]+\)\s+for\s+/.test(driver),
    sortsOuterResult: /sorted\(/.test(driver),
  };
}

function preparePythonCode(problem: Problem, rawCode: string): string {
  const hasEntryPoint =
    /if\s+__name__\s*==\s*['"]__main__['"]/.test(rawCode) ||
    /sys\.stdin/.test(rawCode) ||
    /\binput\s*\(/.test(rawCode) ||
    /^print\s*\(/m.test(rawCode);

  const leetImports =
    "from __future__ import annotations\nfrom typing import *\nfrom collections import *\nimport heapq, math, bisect, functools, itertools\n";

  // Strip duplicate __future__ imports so line 1 remains valid
  const cleanedUserCode = rawCode.replace(
    /^\s*from\s+__future__\s+import\s+[^\n]+\n?/gm,
    ""
  );

  if (hasEntryPoint) {
    // Always ensure PEP 585/604 type annotations (`list[int]`, `Node | None`) work on Python 3.8+
    const needsTyping =
      /\b(List|Optional|Dict|Set|Tuple|deque|defaultdict|Counter)\b/.test(
        cleanedUserCode
      ) && !/\bfrom\s+typing\s+import\b/.test(cleanedUserCode);
    if (needsTyping) {
      return `${leetImports}\n${cleanedUserCode}`;
    }
    if (/^\s*from\s+__future__\s+import\b/m.test(rawCode)) {
      return rawCode;
    }
    return `from __future__ import annotations\n${cleanedUserCode}`;
  }

  const starter = problem.starterCode.python || "";
  const mainIdx = starter.indexOf("if __name__");
  if (mainIdx === -1) return rawCode;

  const head = starter.slice(0, mainIdx);
  const topDefs = [...head.matchAll(/^def\s+(\w+)\(/gm)];
  const lastDef = topDefs[topDefs.length - 1];
  const targetFn = lastDef?.[1] || "solve";
  const prefixRaw = lastDef ? head.slice(0, lastDef.index) : "";
  const driver = starter.slice(mainIdx);

  // Include starter class definitions (Node, TreeNode) unless user already declared them
  const prefixBlocks: string[] = [];
  const hasNodeClass = /\bclass\s+(?:Node|ListNode)\b/.test(cleanedUserCode);
  const hasTreeClass = /\bclass\s+TreeNode\b/.test(cleanedUserCode);

  if (prefixRaw.trim()) {
    if (
      (/\bclass\s+Node\b/.test(prefixRaw) && !hasNodeClass) ||
      (/\bclass\s+TreeNode\b/.test(prefixRaw) && !hasTreeClass)
    ) {
      prefixBlocks.push(prefixRaw.trim());
    }
  }
  if (
    (/\bListNode\b/.test(cleanedUserCode) || /\bListNode\b/.test(prefixRaw)) &&
    !/\bclass\s+ListNode\b/.test(cleanedUserCode) &&
    (/\bclass\s+Node\b/.test(prefixRaw) || /\bclass\s+Node\b/.test(cleanedUserCode))
  ) {
    prefixBlocks.push("ListNode = Node");
  }
  if (
    /\bListNode\b/.test(cleanedUserCode) &&
    !/\bclass\s+Node\b/.test(cleanedUserCode) &&
    !/\bclass\s+Node\b/.test(prefixRaw)
  ) {
    prefixBlocks.push("Node = ListNode");
  }

  // Resolve entrypoint mapping if user pasted class Solution or a differently named def
  const hasExactTarget = new RegExp(`^def\\s+${targetFn}\\s*\\(`, "m").test(
    cleanedUserCode
  );

  let adapterLine = "";
  if (!hasExactTarget) {
    const hasSolutionClass = /^class\s+Solution\b/m.test(cleanedUserCode);
    if (hasSolutionClass) {
      const classBlock = cleanedUserCode.slice(
        cleanedUserCode.search(/^class\s+Solution\b/m)
      );
      const methodMatches = [
        ...classBlock.matchAll(/^\s{2,}def\s+(\w+)\s*\(\s*self/gm),
      ].filter((m) => m[1] !== "__init__");
      const targetCamel = toCamel(targetFn).toLowerCase();
      const targetPlain = targetFn.replace(/_/g, "").toLowerCase();
      const picked =
        methodMatches.find(
          (m) =>
            m[1].replace(/_/g, "").toLowerCase() === targetPlain ||
            m[1].toLowerCase() === targetCamel
        )?.[1] ?? methodMatches[methodMatches.length - 1]?.[1];
      if (picked) {
        adapterLine = `\ndef ${targetFn}(*args, **kwargs):\n    return Solution().${picked}(*args, **kwargs)\n`;
      }
    } else {
      const userDefs = [...cleanedUserCode.matchAll(/^def\s+(\w+)\s*\(/gm)];
      const picked = userDefs[userDefs.length - 1]?.[1];
      if (picked && picked !== targetFn) {
        adapterLine = `\n${targetFn} = ${picked}\n`;
      }
    }
  }

  return [
    leetImports,
    ...prefixBlocks,
    cleanedUserCode,
    adapterLine,
    driver,
  ]
    .filter(Boolean)
    .join("\n");
}

function detectJsFunctionExpr(code: string, expectedCamel: string): {
  callTarget: string;
  isMethodOnSolution: boolean;
} {
  // Check exact name first
  if (
    new RegExp(`\\bfunction\\s+${expectedCamel}\\b`).test(code) ||
    new RegExp(`\\b(?:const|let|var)\\s+${expectedCamel}\\s*=`).test(code)
  ) {
    return { callTarget: expectedCamel, isMethodOnSolution: false };
  }

  // Top-level function declarations
  const fnDecls = [...code.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)];
  if (fnDecls.length > 0) {
    return {
      callTarget: fnDecls[0][1],
      isMethodOnSolution: false,
    };
  }

  // Const/let/var function expressions or arrow functions
  const varFns = [
    ...code.matchAll(
      /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s+)?(?:function|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)/g
    ),
  ];
  if (varFns.length > 0) {
    return { callTarget: varFns[0][1], isMethodOnSolution: false };
  }

  // Class Solution method
  const classMatch = /\bclass\s+Solution\b/.test(code);
  if (classMatch) {
    const methodMatch = code.match(/\bclass\s+Solution[\s\S]*?\n\s+([A-Za-z_$][\w$]*)\s*\(/);
    if (methodMatch) {
      return { callTarget: methodMatch[1], isMethodOnSolution: true };
    }
  }

  return { callTarget: expectedCamel, isMethodOnSolution: false };
}

function prepareJsOrTsCode(
  problem: Problem,
  rawCode: string,
  isTs: boolean
): string {
  const alreadyInteractive =
    /readFileSync\s*\(/.test(rawCode) ||
    /process\.stdin/.test(rawCode) ||
    /\breadline\b/.test(rawCode) ||
    /^console\.(?:log|info|warn|error)\s*\(/m.test(rawCode);

  if (alreadyInteractive) {
    return rawCode;
  }

  const sig = parsePythonInfo(problem.starterCode.python);
  const expectedCamel = toCamel(sig.fnName);
  const { callTarget, isMethodOnSolution } = detectJsFunctionExpr(
    rawCode,
    expectedCamel
  );

  const invoker = isMethodOnSolution
    ? `new Solution().${callTarget}`
    : callTarget;

  const isLinkedList =
    problem.slug === "reverse-linked-list" ||
    problem.slug === "linked-list-cycle";
  const isTree =
    problem.slug === "binary-tree-depth" ||
    problem.slug === "validate-bst-order";

  const helperDecls: string[] = [];
  if (isLinkedList && !/\bclass\s+(?:ListNode|Node)\b/.test(rawCode) && !/\bfunction\s+(?:ListNode|Node)\b/.test(rawCode)) {
    helperDecls.push(
      isTs
        ? `class ListNode { val: number; next: ListNode | null; constructor(val = 0, next: ListNode | null = null) { this.val = val; this.next = next; } }\nconst Node = ListNode;`
        : `function ListNode(val = 0, next = null) { this.val = val; this.next = next; }\nconst Node = ListNode;`
    );
  }
  if (isTree && !/\bclass\s+TreeNode\b/.test(rawCode) && !/\bfunction\s+TreeNode\b/.test(rawCode)) {
    helperDecls.push(
      isTs
        ? `class TreeNode { val: number; left: TreeNode | null; right: TreeNode | null; constructor(val = 0, left: TreeNode | null = null, right: TreeNode | null = null) { this.val = val; this.left = left; this.right = right; } }`
        : `function TreeNode(val = 0, left = null, right = null) { this.val = val; this.left = left; this.right = right; }`
    );
  }

  const fsSetup = isTs
    ? `import * as __s2hFs from "fs";\nconst __s2hRead = (): string => __s2hFs.readFileSync(0, "utf8").trim();`
    : `const __s2hFs = require("fs");\nconst __s2hRead = () => __s2hFs.readFileSync(0, "utf8").trim();`;

  let bodyDriver = "";
  if (problem.slug === "reverse-linked-list") {
    bodyDriver = `
const __vals = JSON.parse(__s2hRead() || "[]");
const __dummy = new ListNode(0);
let __cur = __dummy;
for (const __v of __vals) { __cur.next = new ListNode(__v); __cur = __cur.next; }
let __res = ${invoker}(__dummy.next);
const __out = [];
while (__res) { __out.push(__res.val); __res = __res.next; }
console.log(JSON.stringify(__out));`;
  } else if (problem.slug === "linked-list-cycle") {
    bodyDriver = `
const __lines = __s2hRead().split(/\\r?\\n/);
const __vals = JSON.parse(__lines[0] || "[]");
const __pos = Number(__lines[1] ?? -1);
const __nodes = __vals.map((v${isTs ? ": number" : ""}) => new ListNode(v));
for (let i = 0; i < __nodes.length - 1; i++) __nodes[i].next = __nodes[i + 1];
if (__nodes.length && __pos >= 0) __nodes[__nodes.length - 1].next = __nodes[__pos];
console.log(JSON.stringify(Boolean(${invoker}(__nodes[0] ?? null))));`;
  } else if (isTree) {
    bodyDriver = `
const __arr = JSON.parse(__s2hRead() || "[]");
let __root = null;
if (__arr.length && __arr[0] !== null) {
  __root = new TreeNode(__arr[0]);
  const __q = [__root];
  let __i = 1;
  while (__q.length && __i < __arr.length) {
    const __n = __q.shift();
    if (__i < __arr.length && __arr[__i] !== null) { __n.left = new TreeNode(__arr[__i]); __q.push(__n.left); }
    __i++;
    if (__i < __arr.length && __arr[__i] !== null) { __n.right = new TreeNode(__arr[__i]); __q.push(__n.right); }
    __i++;
  }
}
const __res = ${invoker}(__root);
console.log(${sig.retType === "bool" ? "JSON.stringify(Boolean(__res))" : "__res"});`;
  } else {
    const argParsers = sig.params
      .map((_, i) => `JSON.parse(__lines[${i}] ?? "null")`)
      .join(", ");
    const postNormalize = sig.sortsInnerGroups
      ? `if (Array.isArray(__res)) __res = __res.map((g${isTs ? ": any" : ""}) => Array.isArray(g) ? [...g].sort() : g).sort();`
      : sig.sortsOuterResult && sig.retType.startsWith("list")
      ? `if (Array.isArray(__res)) __res = [...__res].sort();`
      : "";
    const outExpr =
      sig.retType === "str" && !sig.usesJsonDumps
        ? `console.log(String(__res));`
        : sig.retType === "int" || sig.retType === "float"
        ? `console.log(__res);`
        : `console.log(JSON.stringify(__res));`;

    bodyDriver = `
const __raw = __s2hRead();
const __lines = __raw ? __raw.split(/\\r?\\n/) : [];
let __res = ${invoker}(${argParsers});
${postNormalize}
${outExpr}`;
  }

  return [...helperDecls, rawCode, fsSetup, bodyDriver].join("\n");
}

function stripParamName(param: string): { rawType: string; name: string } {
  const cleaned = param.trim().replace(/\s*=\s*[^,]+$/, "");
  const m = cleaned.match(/^(.*?)([A-Za-z_]\w*)$/);
  if (!m) return { rawType: cleaned, name: "arg" };
  return { rawType: m[1].trim(), name: m[2] };
}

function detectCppSignature(code: string): {
  fnName: string;
  retType: string;
  params: { rawType: string; name: string }[];
  inSolutionClass: boolean;
} | null {
  const inSolutionClass = /\bclass\s+Solution\b/.test(code);
  const sigRegex =
    /([\w:<>\s*&]+?)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:const\s*)?\{/g;
  const matches = [...code.matchAll(sigRegex)].filter(
    (m) =>
      m[2] !== "if" &&
      m[2] !== "for" &&
      m[2] !== "while" &&
      m[2] !== "switch" &&
      m[2] !== "main" &&
      !/^\s*#/.test(m[1])
  );
  if (matches.length === 0) return null;
  const picked = matches[matches.length - 1];
  const retType = picked[1].replace(/\b(inline|static|virtual)\b/g, "").trim();
  const fnName = picked[2];
  const rawParams = picked[3].trim();
  const params =
    !rawParams || rawParams === "void"
      ? []
      : rawParams.split(",").map(stripParamName);
  return { fnName, retType, params, inSolutionClass };
}

function cppBaseType(rawType: string): string {
  return rawType
    .replace(/\bconst\b/g, "")
    .replace(/&/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function prepareCppCode(problem: Problem, rawCode: string): string {
  if (/\bint\s+main\s*\(/.test(rawCode)) {
    return rawCode;
  }

  const parsed = detectCppSignature(rawCode);
  const headers = `
#include <iostream>
#include <vector>
#include <string>
#include <sstream>
#include <algorithm>
#include <unordered_map>
#include <unordered_set>
#include <map>
#include <set>
#include <queue>
#include <stack>
#include <deque>
#include <climits>
#include <cmath>
#include <numeric>
using namespace std;

struct __S2HListNode {
    int val;
    __S2HListNode* next;
    __S2HListNode(int x = 0, __S2HListNode* n = nullptr) : val(x), next(n) {}
};
struct __S2HTreeNode {
    int val;
    __S2HTreeNode* left;
    __S2HTreeNode* right;
    __S2HTreeNode(int x = 0) : val(x), left(nullptr), right(nullptr) {}
};
`;

  const nodeAliases = [
    !/\bstruct\s+Node\b|\bclass\s+Node\b/.test(rawCode) &&
    (/\bNode\s*\*/.test(rawCode) ||
      problem.slug === "reverse-linked-list" ||
      problem.slug === "linked-list-cycle")
      ? "using Node = __S2HListNode;"
      : "",
    !/\bstruct\s+ListNode\b|\bclass\s+ListNode\b/.test(rawCode) &&
    (/\bListNode\s*\*/.test(rawCode) ||
      problem.slug === "reverse-linked-list" ||
      problem.slug === "linked-list-cycle")
      ? "using ListNode = __S2HListNode;"
      : "",
    !/\bstruct\s+TreeNode\b|\bclass\s+TreeNode\b/.test(rawCode) &&
    (/\bTreeNode\s*\*/.test(rawCode) ||
      problem.slug === "binary-tree-depth" ||
      problem.slug === "validate-bst-order")
      ? "using TreeNode = __S2HTreeNode;"
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const parserHelpers = `
inline long long __s2hLL(const string& s) { return s.empty() ? 0 : stoll(s); }
inline int __s2hInt(const string& s) { return s.empty() ? 0 : stoi(s); }
inline double __s2hDbl(const string& s) { return s.empty() ? 0.0 : stod(s); }
inline bool __s2hBool(const string& s) { return s.find("true") != string::npos || s == "1"; }
inline string __s2hStr(string s) {
    size_t a = s.find('"'), b = s.rfind('"');
    if (a != string::npos && b != string::npos && b > a) return s.substr(a + 1, b - a - 1);
    return s;
}
inline vector<int> __s2hIntVec(const string& s) {
    vector<int> out; string cur;
    for (char c : s) {
        if ((c >= '0' && c <= '9') || c == '-') cur += c;
        else if (!cur.empty()) { out.push_back(stoi(cur)); cur.clear(); }
    }
    if (!cur.empty()) out.push_back(stoi(cur));
    return out;
}
inline vector<long long> __s2hLLVec(const string& s) {
    vector<long long> out; string cur;
    for (char c : s) {
        if ((c >= '0' && c <= '9') || c == '-') cur += c;
        else if (!cur.empty()) { out.push_back(stoll(cur)); cur.clear(); }
    }
    if (!cur.empty()) out.push_back(stoll(cur));
    return out;
}
inline vector<string> __s2hStrVec(const string& s) {
    vector<string> out; bool inQ = false; string cur;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == '"' && (i == 0 || s[i - 1] != '\\\\')) {
            if (inQ) { out.push_back(cur); cur.clear(); }
            inQ = !inQ;
        } else if (inQ) cur += s[i];
    }
    return out;
}
inline vector<vector<int>> __s2h2DIntVec(const string& s) {
    vector<vector<int>> out; int depth = 0; size_t start = string::npos;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == '[') { if (depth == 1) start = i; depth++; }
        else if (s[i] == ']') { depth--; if (depth == 1 && start != string::npos) out.push_back(__s2hIntVec(s.substr(start, i - start + 1))); }
    }
    return out;
}
inline vector<vector<long long>> __s2h2DLLVec(const string& s) {
    vector<vector<long long>> out; int depth = 0; size_t start = string::npos;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == '[') { if (depth == 1) start = i; depth++; }
        else if (s[i] == ']') { depth--; if (depth == 1 && start != string::npos) out.push_back(__s2hLLVec(s.substr(start, i - start + 1))); }
    }
    return out;
}
inline __S2HListNode* __s2hBuildList(const string& s, int cyclePos = -1) {
    auto vals = __s2hIntVec(s);
    if (vals.empty()) return nullptr;
    vector<__S2HListNode*> nodes;
    for (int v : vals) nodes.push_back(new __S2HListNode(v));
    for (size_t i = 0; i + 1 < nodes.size(); i++) nodes[i]->next = nodes[i + 1];
    if (cyclePos >= 0 && cyclePos < (int)nodes.size()) nodes.back()->next = nodes[cyclePos];
    return nodes[0];
}
inline __S2HTreeNode* __s2hBuildTree(const string& s) {
    vector<string> tokens; string cur;
    for (char c : s) {
        if (c == '[' || c == ']' || c == ',' || isspace((unsigned char)c)) {
            if (!cur.empty()) { tokens.push_back(cur); cur.clear(); }
        } else cur += c;
    }
    if (!cur.empty()) tokens.push_back(cur);
    if (tokens.empty() || tokens[0] == "null") return nullptr;
    auto* root = new __S2HTreeNode(stoi(tokens[0]));
    queue<__S2HTreeNode*> q; q.push(root);
    size_t i = 1;
    while (!q.empty() && i < tokens.size()) {
        auto* n = q.front(); q.pop();
        if (i < tokens.size() && tokens[i] != "null") { n->left = new __S2HTreeNode(stoi(tokens[i])); q.push(n->left); }
        i++;
        if (i < tokens.size() && tokens[i] != "null") { n->right = new __S2HTreeNode(stoi(tokens[i])); q.push(n->right); }
        i++;
    }
    return root;
}
inline void __s2hOut(int v) { cout << v << "\\n"; }
inline void __s2hOut(long long v) { cout << v << "\\n"; }
inline void __s2hOut(double v) { cout << v << "\\n"; }
inline void __s2hOut(bool v) { cout << (v ? "true" : "false") << "\\n"; }
inline void __s2hOut(const vector<int>& v) {
    cout << "["; for (size_t i = 0; i < v.size(); i++) cout << (i ? ", " : "") << v[i]; cout << "]\\n";
}
inline void __s2hOut(const vector<long long>& v) {
    cout << "["; for (size_t i = 0; i < v.size(); i++) cout << (i ? ", " : "") << v[i]; cout << "]\\n";
}
inline void __s2hOut(const vector<string>& v) {
    cout << "["; for (size_t i = 0; i < v.size(); i++) cout << (i ? ", " : "") << "\\"" << v[i] << "\\""; cout << "]\\n";
}
inline void __s2hOut(const vector<vector<int>>& v) {
    cout << "["; for (size_t i = 0; i < v.size(); i++) { if (i) cout << ", "; cout << "["; for (size_t j = 0; j < v[i].size(); j++) cout << (j ? ", " : "") << v[i][j]; cout << "]"; } cout << "]\\n";
}
inline void __s2hOut(const vector<vector<long long>>& v) {
    cout << "["; for (size_t i = 0; i < v.size(); i++) { if (i) cout << ", "; cout << "["; for (size_t j = 0; j < v[i].size(); j++) cout << (j ? ", " : "") << v[i][j]; cout << "]"; } cout << "]\\n";
}
inline void __s2hOut(__S2HListNode* head) {
    cout << "["; bool first = true;
    while (head) { cout << (first ? "" : ", ") << head->val; first = false; head = head->next; }
    cout << "]\\n";
}
`;

  if (!parsed) {
    return `${headers}\n${nodeAliases}\n${parserHelpers}\n${rawCode}\nint main() { return 0; }\n`;
  }

  const pySig = parsePythonInfo(problem.starterCode.python);
  const invoker = parsed.inSolutionClass
    ? `Solution __sol;\n    auto __res = __sol.${parsed.fnName}`
    : `auto __res = ${parsed.fnName}`;

  let mainBody = "";
  if (problem.slug === "linked-list-cycle") {
    mainBody = `
    auto* head = __s2hBuildList(__lines[0], __s2hInt(__lines[1]));
    ${parsed.inSolutionClass ? "Solution __sol; auto __res = __sol." + parsed.fnName : "auto __res = " + parsed.fnName}(head);
    __s2hOut(__res);`;
  } else {
    const argInitLines = parsed.params
      .map((param, idx) => {
        const base = cppBaseType(param.rawType);
        if (base === "int") return `    int __arg${idx} = __s2hInt(__lines[${idx}]);`;
        if (base === "long" || base === "long long")
          return `    long long __arg${idx} = __s2hLL(__lines[${idx}]);`;
        if (base === "double" || base === "float")
          return `    double __arg${idx} = __s2hDbl(__lines[${idx}]);`;
        if (base === "bool")
          return `    bool __arg${idx} = __s2hBool(__lines[${idx}]);`;
        if (base === "string")
          return `    string __arg${idx} = __s2hStr(__lines[${idx}]);`;
        if (base === "vector<int>")
          return `    vector<int> __arg${idx} = __s2hIntVec(__lines[${idx}]);`;
        if (base === "vector<long long>")
          return `    vector<long long> __arg${idx} = __s2hLLVec(__lines[${idx}]);`;
        if (base === "vector<string>")
          return `    vector<string> __arg${idx} = __s2hStrVec(__lines[${idx}]);`;
        if (base === "vector<vector<int>>")
          return `    vector<vector<int>> __arg${idx} = __s2h2DIntVec(__lines[${idx}]);`;
        if (base === "vector<vector<long long>>")
          return `    vector<vector<long long>> __arg${idx} = __s2h2DLLVec(__lines[${idx}]);`;
        if (base.includes("TreeNode*"))
          return `    auto* __arg${idx} = __s2hBuildTree(__lines[${idx}]);`;
        if (base.includes("Node*") || base.includes("ListNode*"))
          return `    auto* __arg${idx} = __s2hBuildList(__lines[${idx}]);`;
        return `    auto __arg${idx} = __s2hIntVec(__lines[${idx}]);`;
      })
      .join("\n");

    const callArgs = parsed.params.map((_, i) => `__arg${i}`).join(", ");
    const retBase = cppBaseType(parsed.retType);
    const outStmt =
      retBase === "string"
        ? pySig.usesJsonDumps
          ? `    cout << "\\"" << __res << "\\"\\n";`
          : `    cout << __res << "\\n";`
        : `    __s2hOut(__res);`;

    mainBody = `
${argInitLines}
    ${invoker}(${callArgs});
${outStmt}`;
  }

  return `${headers}
${nodeAliases}
${parserHelpers}
${rawCode}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    vector<string> __lines;
    string __l;
    while (getline(cin, __l)) {
        if (!__l.empty() && __l.back() == '\\r') __l.pop_back();
        if (!__l.empty()) __lines.push_back(__l);
    }
    __lines.resize(max<size_t>(__lines.size(), ${Math.max(2, parsed.params.length)}));
${mainBody}
    return 0;
}
`;
}

/**
 * Ensures any user submission — whether a full program with main()/stdin OR a copied
 * solution function / LeetCode `class Solution` — executes cleanly against problem test cases.
 */
export function prepareProblemExecutionCode(params: {
  problem?: Problem;
  language: SupportedLanguage;
  code: string;
}): string {
  const { problem, language, code } = params;
  if (!problem) return code;

  switch (language) {
    case "python":
      return preparePythonCode(problem, code);
    case "javascript":
      return prepareJsOrTsCode(problem, code, false);
    case "typescript":
      return prepareJsOrTsCode(problem, code, true);
    case "cpp":
      return prepareCppCode(problem, code);
    default:
      return code;
  }
}
