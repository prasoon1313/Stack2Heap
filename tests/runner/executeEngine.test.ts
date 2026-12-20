import { describe, expect, it, vi } from "vitest";
import { outputsMatch, normalizeOutput } from "@/lib/runner/compare";
import {
  executeCodeBatch,
  getRuntimeCapabilities,
} from "@/lib/runner/executeEngine";
import { getAllProblems } from "@/features/problems/loader";
import { getStarterCodeForLanguage } from "@/features/problems/languages";
import { prepareProblemExecutionCode } from "@/lib/runner/codeHarness";

describe("Code Execution Engine & Starter Templates", () => {
  it("normalizes whitespace and matches JSON spacing variants accurately", () => {
    expect(outputsMatch("[2,3]\n", "[2, 3]")).toBe(true);
    expect(outputsMatch("true\r\n", "true")).toBe(true);
    expect(outputsMatch("[1, 2]", "[2, 1]")).toBe(false);
    expect(normalizeOutput("hello   \r\nworld  ")).toBe("hello\nworld");
  });

  it("detects local compilers and interpreters accurately", async () => {
    const caps = await getRuntimeCapabilities();
    const byId = new Map(caps.runtimes.map((r) => [r.id, r]));

    expect(byId.get("python")?.localAvailable).toBe(true);
    expect(byId.get("javascript")?.localAvailable).toBe(true);
    expect(byId.get("typescript")?.localAvailable).toBe(true);
    expect(byId.get("cpp")?.localAvailable).toBe(true);
    expect(byId.get("c")?.localAvailable).toBe(true);
    expect(byId.get("go")?.localAvailable).toBe(true);
  });

  it("executes Python, JavaScript, TypeScript, and C++ directly without cloud keys", async () => {
    const py = await executeCodeBatch({
      language: "python",
      code: `import sys, json\nnums = json.loads(sys.stdin.read().strip())\nprint(json.dumps([x * 2 for x in nums]))`,
      inputs: [
        { id: "t1", stdin: "[1, 2, 3]" },
        { id: "t2", stdin: "[4, 5]" },
      ],
    });
    expect(py.compileError).toBe("");
    expect(outputsMatch(py.runs[0].stdout, "[2, 4, 6]")).toBe(true);
    expect(outputsMatch(py.runs[1].stdout, "[8, 10]")).toBe(true);

    const js = await executeCodeBatch({
      language: "javascript",
      code: `const arr = JSON.parse(require("fs").readFileSync(0, "utf8").trim());\nconsole.log(JSON.stringify(arr.map(x => x + 1)));`,
      inputs: [{ id: "t1", stdin: "[10, 20]" }],
    });
    expect(js.compileError).toBe("");
    expect(outputsMatch(js.runs[0].stdout, "[11, 21]")).toBe(true);

    const ts = await executeCodeBatch({
      language: "typescript",
      code: `import * as fs from "fs";\nconst raw: string = fs.readFileSync(0, "utf8").trim();\nconst arr: number[] = JSON.parse(raw);\nconsole.log(arr.reduce((a, b) => a + b, 0));`,
      inputs: [{ id: "t1", stdin: "[3, 4, 5]" }],
    });
    expect(ts.compileError).toBe("");
    expect(outputsMatch(ts.runs[0].stdout, "12")).toBe(true);

    const cpp = await executeCodeBatch({
      language: "cpp",
      code: `#include <iostream>\nusing namespace std;\nint main(){ int a, b; if (cin >> a >> b) cout << (a + b) << "\\n"; return 0; }`,
      inputs: [
        { id: "t1", stdin: "7 8" },
        { id: "t2", stdin: "100 23" },
      ],
    });
    expect(cpp.compileError).toBe("");
    expect(outputsMatch(cpp.runs[0].stdout, "15")).toBe(true);
    expect(outputsMatch(cpp.runs[1].stdout, "123")).toBe(true);
  }, 20_000);

  it("reports compiler errors cleanly when C++ fails to build", async () => {
    const res = await executeCodeBatch({
      language: "cpp",
      code: `int main() { undeclared_symbol = 5; return 0; }`,
      inputs: [{ id: "t1", stdin: "" }],
    });
    expect(res.compileError.length).toBeGreaterThan(0);
    expect(res.runs).toHaveLength(1);
    expect(res.runs[0].compileError).toBe(res.compileError);
    expect(res.runs[0].exitCode).not.toBe(0);
  });

  it("synthesizes non-Python runnable starter templates for JS/TS/Go/C++ on later problems", () => {
    const problems = getAllProblems();
    const p45 = problems.find((p) => p.id === "p45")!;

    const jsCode = getStarterCodeForLanguage(
      p45.starterCode,
      "javascript",
      p45.title,
      p45.testCases[0].input
    );
    expect(jsCode).toContain("function ");
    expect(jsCode).not.toContain("def ");

    const goCode = getStarterCodeForLanguage(
      p45.starterCode,
      "go",
      p45.title,
      p45.testCases[0].input
    );
    expect(goCode).toContain("package main");
    expect(goCode).toContain("json.Unmarshal");

    const p01 = problems[0];
    const cppP01 = getStarterCodeForLanguage(
      p01.starterCode,
      "cpp",
      p01.title,
      p01.testCases[0].input
    );
    expect(cppP01).toContain("s2hParseIntVec");
  });

  it("auto-harnesses copied solution functions, LeetCode classes, JS, and C++ snippets", async () => {
    const problems = getAllProblems();
    const p01 = problems.find((p) => p.id === "p01")!;
    const p09 = problems.find((p) => p.id === "p09")!;
    const p11 = problems.find((p) => p.id === "p11")!;

    // 1. Copied Python solution from Approach/Solution tab (no __main__ driver)
    const pyWrapped = prepareProblemExecutionCode({
      problem: p01,
      language: "python",
      code: p01.solution.code.python!,
    });
    const pyRun = await executeCodeBatch({
      language: "python",
      code: pyWrapped,
      inputs: p01.testCases.map((tc) => ({ id: tc.id, stdin: tc.input })),
    });
    expect(pyRun.runs.every((r, idx) => outputsMatch(r.stdout, p01.testCases[idx].expectedOutput))).toBe(true);

    // 2. Copied LeetCode `class Solution:` Python snippet using List[int]
    const lcPy = prepareProblemExecutionCode({
      problem: p01,
      language: "python",
      code: `class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        seen = {}\n        for i, x in enumerate(nums):\n            if target - x in seen: return [seen[target - x], i]\n            seen[x] = i`,
    });
    const lcRun = await executeCodeBatch({
      language: "python",
      code: lcPy,
      inputs: [{ id: "tc1", stdin: p01.testCases[0].input }],
    });
    expect(outputsMatch(lcRun.runs[0].stdout, p01.testCases[0].expectedOutput)).toBe(true);

    // 3. Copied JavaScript function-only solution on Linked List problem
    const jsWrapped = prepareProblemExecutionCode({
      problem: p09,
      language: "javascript",
      code: p09.solution.code.javascript!,
    });
    const jsRun = await executeCodeBatch({
      language: "javascript",
      code: jsWrapped,
      inputs: p09.testCases.map((tc) => ({ id: tc.id, stdin: tc.input })),
    });
    expect(jsRun.runs.every((r, idx) => outputsMatch(r.stdout, p09.testCases[idx].expectedOutput))).toBe(true);

    // 4. Copied C++ function-only solution on p01 and TreeNode p11
    const cppP01Wrapped = prepareProblemExecutionCode({
      problem: p01,
      language: "cpp",
      code: p01.solution.code.cpp!,
    });
    const cppP01Run = await executeCodeBatch({
      language: "cpp",
      code: cppP01Wrapped,
      inputs: p01.testCases.map((tc) => ({ id: tc.id, stdin: tc.input })),
    });
    expect(cppP01Run.compileError).toBe("");
    expect(cppP01Run.runs.every((r, idx) => outputsMatch(r.stdout, p01.testCases[idx].expectedOutput))).toBe(true);

    const cppP11Wrapped = prepareProblemExecutionCode({
      problem: p11,
      language: "cpp",
      code: p11.solution.code.cpp!,
    });
    const cppP11Run = await executeCodeBatch({
      language: "cpp",
      code: cppP11Wrapped,
      inputs: p11.testCases.map((tc) => ({ id: tc.id, stdin: tc.input })),
    });
    expect(cppP11Run.compileError).toBe("");
    expect(cppP11Run.runs.every((r, idx) => outputsMatch(r.stdout, p11.testCases[idx].expectedOutput))).toBe(true);
  }, 25_000);

  it("formats Python (with PEP 585 type annotations) cleanly for free Judge0 CE cloud", async () => {
    const problems = getAllProblems();
    const p01 = problems.find((p) => p.id === "p01")!;
    const pyWrapped = prepareProblemExecutionCode({
      problem: p01,
      language: "python",
      code: p01.solution.code.python!,
    });

    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body ?? "{}"));
      const decoded = Buffer.from(payload.source_code, "base64").toString("utf8");
      expect(decoded.startsWith("from __future__ import annotations")).toBe(true);
      expect(payload.language_id).toBe(71);
      return new Response(
        JSON.stringify({
          stdout: Buffer.from("[2, 3]\n", "utf8").toString("base64"),
          stderr: null,
          compile_output: null,
          time: "0.014",
          status: { id: 3, description: "Accepted" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    try {
      const res = await executeCodeBatch({
        language: "python",
        code: pyWrapped,
        inputs: [{ id: "tc1", stdin: p01.testCases[0].input }],
        providerPreference: "judge0",
      });
      expect(res.backend).toBe("judge0");
      expect(res.compileError).toBe("");
      expect(outputsMatch(res.runs[0].stdout, p01.testCases[0].expectedOutput)).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
