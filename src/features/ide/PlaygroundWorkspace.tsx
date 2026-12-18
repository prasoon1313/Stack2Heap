"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  Cpu,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  Trash2,
  WrapText,
} from "lucide-react";
import type { SupportedLanguage } from "@/features/problems/types";
import {
  LANGUAGE_BY_ID,
  SUPPORTED_LANGUAGES,
} from "@/features/problems/languages";
import {
  runJsOrTsInBrowserWorker,
  runPythonInPyodide,
} from "@/lib/runner/browserRunner";
import { useIdeStore } from "@/lib/stores/ideStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[380px] items-center justify-center bg-background font-mono text-xs text-muted-foreground">
      Loading Monaco Web IDE...
    </div>
  ),
});

interface RuntimeCapability {
  id: SupportedLanguage;
  label: string;
  localAvailable: boolean;
  localVersion: string | null;
  remoteAvailable: boolean;
  browserFallback: boolean;
  ready: boolean;
}

interface IdePreset {
  id: string;
  label: string;
  language: SupportedLanguage;
  stdin: string;
  code: string;
}

const IDE_PRESETS: IdePreset[] = [
  {
    id: "py-binary-search",
    label: "Python • Binary Search",
    language: "python",
    stdin: "1 3 5 7 9 11 15\n9",
    code: `import sys

def binary_search(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

lines = sys.stdin.read().strip().splitlines()
arr = list(map(int, lines[0].split())) if lines else [1, 3, 5, 7, 9]
target = int(lines[1]) if len(lines) > 1 else 7
print("Array:", arr)
print("Found target", target, "at index:", binary_search(arr, target))`,
  },
  {
    id: "cpp-bfs",
    label: "C++ • Fast Sort + Two Pointers",
    language: "cpp",
    stdin: "5\n10 4 7 2 9\n13",
    code: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n = 5;
    if (!(cin >> n)) n = 5;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    int target = 13;
    cin >> target;

    sort(a.begin(), a.end());
    int l = 0, r = n - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == target) {
            cout << "Pair found: " << a[l] << " + " << a[r] << " = " << target << "\\n";
            return 0;
        }
        if (s < target) l++;
        else r--;
    }
    cout << "No pair sums to " << target << "\\n";
    return 0;
}`,
  },
  {
    id: "c-pointers",
    label: "C • Pointers & Heap Array",
    language: "c",
    stdin: "",
    code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n = 5;
    int *heapArr = (int *)malloc(n * sizeof(int));
    for (int i = 0; i < n; i++) {
        heapArr[i] = (i + 1) * 10;
    }

    int *ptr = heapArr;
    for (int i = 0; i < n; i++) {
        printf("index=%d value=%d offset=%ld\\n", i, *(ptr + i), (long)(ptr + i - heapArr));
    }

    free(heapArr);
    return 0;
}`,
  },
  {
    id: "js-sliding-window",
    label: "JS • Sliding Window",
    language: "javascript",
    stdin: "[2,1,5,1,3,2]\n3",
    code: `function maxSubarraySum(nums, k) {
  let windowSum = 0;
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    windowSum += nums[i];
    if (i >= k) windowSum -= nums[i - k];
    if (i >= k - 1) best = Math.max(best, windowSum);
  }
  return best;
}

const raw = require("fs").readFileSync(0, "utf8").trim().split(/\\r?\\n/);
const nums = raw[0] ? JSON.parse(raw[0]) : [2, 1, 5, 1, 3, 2];
const k = raw[1] ? Number(raw[1]) : 3;
console.log("Max sum of size", k, "is:", maxSubarraySum(nums, k));`,
  },
  {
    id: "ts-stack",
    label: "TS • Balanced Brackets",
    language: "typescript",
    stdin: "{[()]}",
    code: `declare function require(name: string): any;

function isValid(s: string): boolean {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  for (const ch of s) {
    if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false;
    } else {
      stack.push(ch);
    }
  }
  return stack.length === 0;
}

const input: string = require("fs").readFileSync(0, "utf8").trim() || "{[()]}";
console.log(input, "->", isValid(input));`,
  },
  {
    id: "go-map",
    label: "Go • Frequency Counter",
    language: "go",
    stdin: "stack2heap",
    code: `package main

import (
\t"fmt"
\t"io"
\t"os"
\t"strings"
)

func main() {
\traw, _ := io.ReadAll(os.Stdin)
\ts := strings.TrimSpace(string(raw))
\tif s == "" {
\t\ts = "stack2heap"
\t}
\tfreq := map[rune]int{}
\tfor _, ch := range s {
\t\tfreq[ch]++
\t}
\tfmt.Printf("Unique runes in %q: %d\\n", s, len(freq))
}`,
  },
];

function defaultSnippetForLanguage(lang: SupportedLanguage): {
  code: string;
  stdin: string;
} {
  const preset = IDE_PRESETS.find((p) => p.language === lang);
  if (preset) return { code: preset.code, stdin: preset.stdin };

  switch (lang) {
    case "ruby":
      return {
        stdin: "stack2heap",
        code: `s = STDIN.read.strip\ns = "stack2heap" if s.empty?\nputs "Reversed: #{s.reverse}"`,
      };
    case "swift":
      return {
        stdin: "5",
        code: `import Foundation\nlet s = String(data: FileHandle.standardInput.readDataToEndOfFile(), encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""\nprint("Hello from Swift:", s.isEmpty ? "Stack2Heap" : s)`,
      };
    default:
      return {
        stdin: "",
        code: `${LANGUAGE_BY_ID.get(lang)?.commentPrefix ?? "//"} Write your ${LANGUAGE_BY_ID.get(lang)?.label ?? lang} program here\n`,
      };
  }
}

export function PlaygroundWorkspace() {
  const { resolvedTheme } = useTheme();
  const preferences = useIdeStore((s) => s.preferences);
  const updatePreferences = useIdeStore((s) => s.updatePreferences);
  const storedLang = useIdeStore((s) => s.scratchLanguage);
  const setStoredLang = useIdeStore((s) => s.setScratchLanguage);
  const storedCodeByLang = useIdeStore((s) => s.scratchCodeByLang);
  const saveScratchCode = useIdeStore((s) => s.saveScratchCode);
  const storedStdin = useIdeStore((s) => s.scratchStdin);
  const setStoredStdin = useIdeStore((s) => s.setScratchStdin);

  const [language, setLanguage] = React.useState<SupportedLanguage>(storedLang);
  const [code, setCode] = React.useState<string>(() => {
    const saved = storedCodeByLang[storedLang];
    return saved && saved.trim().length > 0
      ? saved
      : defaultSnippetForLanguage(storedLang).code;
  });
  const [stdin, setStdin] = React.useState<string>(
    () => storedStdin || defaultSnippetForLanguage(storedLang).stdin
  );

  const [runtimes, setRuntimes] = React.useState<RuntimeCapability[]>([]);
  const [running, setRunning] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [output, setOutput] = React.useState<{
    backendLabel: string;
    compileError: string | null;
    compileMs: number;
    stdout: string;
    stderr: string;
    runtimeMs: number;
    exitCode: number | null;
    timedOut: boolean;
  } | null>(null);

  // Check for "Run in IDE" handoff payload from MDX lessons
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem("s2h:ide-handoff");
      if (raw) window.localStorage.removeItem("s2h:ide-handoff");
    } catch {
      return;
    }
    if (!raw) return;

    queueMicrotask(() => {
      try {
        const parsed = JSON.parse(raw!) as {
          language?: SupportedLanguage;
          code?: string;
          stdin?: string;
        };
        if (parsed.language && parsed.code) {
          setLanguage(parsed.language);
          setStoredLang(parsed.language);
          setCode(parsed.code);
          saveScratchCode(parsed.language, parsed.code);
          setStdin(parsed.stdin ?? "");
        }
      } catch {
        // Ignore invalid handoff payload
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/execute")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.runtimes) setRuntimes(data.runtimes);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    setStoredLang(nextLang);
    const saved = storedCodeByLang[nextLang];
    if (saved && saved.trim().length > 0) {
      setCode(saved);
    } else {
      const def = defaultSnippetForLanguage(nextLang);
      setCode(def.code);
      setStdin(def.stdin);
      setStoredStdin(def.stdin);
    }
    setErrorMsg(null);
  };

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    saveScratchCode(language, nextCode);
  };

  const handleStdinChange = (nextStdin: string) => {
    setStdin(nextStdin);
    setStoredStdin(nextStdin);
  };

  const handleRun = React.useCallback(async () => {
    setRunning(true);
    setErrorMsg(null);
    setOutput(null);

    try {
      const res = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          code,
          mode: "custom",
          customInput: stdin,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (language === "javascript" || language === "typescript") {
          const workerRes = await runJsOrTsInBrowserWorker(language, code, stdin);
          setOutput({
            backendLabel: "Browser Sandbox Worker",
            compileError: workerRes.compileError || null,
            compileMs: 0,
            stdout: workerRes.stdout,
            stderr: workerRes.stderr,
            runtimeMs: workerRes.runtimeMs,
            exitCode: workerRes.stderr ? 1 : 0,
            timedOut: workerRes.timedOut,
          });
          return;
        }
        if (language === "python") {
          const pyRes = await runPythonInPyodide(code, stdin);
          setOutput({
            backendLabel: "Browser Python (Pyodide)",
            compileError: pyRes.compileError || null,
            compileMs: 0,
            stdout: pyRes.stdout,
            stderr: pyRes.stderr,
            runtimeMs: pyRes.runtimeMs,
            exitCode: pyRes.stderr ? 1 : 0,
            timedOut: pyRes.timedOut,
          });
          return;
        }
        setErrorMsg(data.error ?? "Execution failed.");
        return;
      }

      setOutput({
        backendLabel: data.backendLabel ?? "Runner",
        compileError: data.compileError ?? null,
        compileMs: data.compileMs ?? 0,
        stdout: data.stdout ?? "",
        stderr: data.stderr ?? "",
        runtimeMs: data.runtimeMs ?? 0,
        exitCode: data.exitCode ?? 0,
        timedOut: Boolean(data.timedOut),
      });
    } catch (err) {
      if (language === "javascript" || language === "typescript") {
        const workerRes = await runJsOrTsInBrowserWorker(language, code, stdin);
        setOutput({
          backendLabel: "Browser Sandbox Worker",
          compileError: workerRes.compileError || null,
          compileMs: 0,
          stdout: workerRes.stdout,
          stderr: workerRes.stderr,
          runtimeMs: workerRes.runtimeMs,
          exitCode: workerRes.stderr ? 1 : 0,
          timedOut: workerRes.timedOut,
        });
        return;
      }
      if (language === "python") {
        const pyRes = await runPythonInPyodide(code, stdin);
        setOutput({
          backendLabel: "Browser Python (Pyodide)",
          compileError: pyRes.compileError || null,
          compileMs: 0,
          stdout: pyRes.stdout,
          stderr: pyRes.stderr,
          runtimeMs: pyRes.runtimeMs,
          exitCode: pyRes.stderr ? 1 : 0,
          timedOut: pyRes.timedOut,
        });
        return;
      }
      setErrorMsg(
        err instanceof Error ? err.message : "Network error executing code."
      );
    } finally {
      setRunning(false);
    }
  }, [code, language, stdin]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (!running) void handleRun();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRun, running]);

  const activeRuntime = runtimes.find((r) => r.id === language);
  const monacoLang = LANGUAGE_BY_ID.get(language)?.monaco ?? "python";

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-7 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white">
              <Terminal className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-bold tracking-tight">
              Stack2Heap Web IDE & Compiler Sandbox
            </h1>
            <Badge variant="cyan">Direct Execution</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Write and execute Python, JavaScript, TypeScript, C++, C, Go, Ruby,
            and Swift directly with live stdin, timing metrics, and instant console output.
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <Sparkles className="h-3 w-3 text-violet-400" />
            Presets:
          </span>
          {IDE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setLanguage(preset.language);
                setStoredLang(preset.language);
                handleCodeChange(preset.code);
                handleStdinChange(preset.stdin);
                setOutput(null);
                setErrorMsg(null);
              }}
              className="rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-cyan-500/40 hover:text-foreground cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split IDE */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_0.9fr]">
        {/* Left: Monaco Editor */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Code2 className="h-4 w-4 text-cyan-400" />
              <select
                aria-label="IDE Language"
                value={language}
                onChange={(e) =>
                  handleLanguageChange(e.target.value as SupportedLanguage)
                }
                className="rounded-lg border border-border bg-background px-2.5 py-1 font-mono text-xs text-foreground outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => {
                  const cap = runtimes.find((r) => r.id === l.id);
                  const suffix = cap?.localAvailable
                    ? " [Ready]"
                    : cap?.remoteAvailable
                    ? " [Cloud]"
                    : cap?.browserFallback
                    ? " [Browser]"
                    : "";
                  return (
                    <option key={l.id} value={l.id}>
                      {l.label}
                      {suffix}
                    </option>
                  );
                })}
              </select>

              {activeRuntime && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px]",
                    activeRuntime.ready
                      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-500/35 bg-amber-500/10 text-amber-300"
                  )}
                >
                  <Cpu className="h-2.5 w-2.5" />
                  {activeRuntime.localAvailable
                    ? activeRuntime.localVersion?.split(" ").slice(0, 2).join(" ") ||
                      "Local Ready"
                    : activeRuntime.browserFallback
                    ? "Browser Worker"
                    : activeRuntime.remoteAvailable
                    ? "Cloud Runner"
                    : "Not Installed"}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  updatePreferences({
                    fontSize: preferences.fontSize >= 17 ? 12 : preferences.fontSize + 1,
                  })
                }
                className="rounded-lg border border-border bg-background px-2 py-1 font-mono text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                title="Cycle font size"
              >
                {preferences.fontSize}px
              </button>
              <button
                type="button"
                onClick={() =>
                  updatePreferences({ wordWrap: !preferences.wordWrap })
                }
                className={cn(
                  "rounded-lg border p-1.5 cursor-pointer",
                  preferences.wordWrap
                    ? "border-violet-500/40 bg-violet-500/10 text-violet-300"
                    : "border-border bg-background text-muted-foreground"
                )}
                title="Toggle word wrap"
              >
                <WrapText className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(code).catch(() => undefined);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1400);
                }}
                className="rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Copy code"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const def = defaultSnippetForLanguage(language);
                  handleCodeChange(def.code);
                  handleStdinChange(def.stdin);
                  setOutput(null);
                  setErrorMsg(null);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={running}
                onClick={handleRun}
              >
                <Play className="h-3.5 w-3.5" />
                {running ? "Running..." : "Run Code"}
              </Button>
            </div>
          </div>

          <div className="h-[460px] w-full">
            <MonacoEditor
              height="100%"
              language={monacoLang}
              theme={resolvedTheme === "light" ? "light" : "vs-dark"}
              value={code}
              onChange={(val) => handleCodeChange(val ?? "")}
              options={{
                minimap: { enabled: false },
                fontSize: preferences.fontSize,
                wordWrap: preferences.wordWrap ? "on" : "off",
                fontFamily: "var(--font-jetbrains-mono), monospace",
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 2,
                padding: { top: 12 },
              }}
            />
          </div>

          <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-1.5 font-mono text-[11px] text-muted-foreground">
            <span>
              Press{" "}
              <kbd className="rounded bg-muted px-1 py-0.5 text-[10px]">
                ⌘/Ctrl + Enter
              </kbd>{" "}
              to execute directly
            </span>
            <span>Auto-saved in browser</span>
          </div>
        </div>

        {/* Right: Stdin & Terminal Output */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="ide-stdin"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Standard Input (stdin)
              </label>
              <button
                type="button"
                onClick={() => handleStdinChange("")}
                className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Clear stdin
              </button>
            </div>
            <textarea
              id="ide-stdin"
              rows={5}
              value={stdin}
              onChange={(e) => handleStdinChange(e.target.value)}
              placeholder="Optional program input lines passed via stdin..."
              className="w-full rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex flex-1 flex-col rounded-2xl border border-border bg-card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Execution Output
              </span>
              <div className="flex items-center gap-2">
                {output && (
                  <Badge
                    variant={
                      output.compileError || output.stderr || output.timedOut
                        ? "danger"
                        : "success"
                    }
                  >
                    {output.timedOut
                      ? "TLE"
                      : output.compileError
                      ? "Compile Error"
                      : output.stderr
                      ? "Runtime Error"
                      : `OK • ${output.runtimeMs} ms`}
                  </Badge>
                )}
                {output && (
                  <button
                    type="button"
                    onClick={() => setOutput(null)}
                    className="rounded-lg border border-border p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Clear output"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-3 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {!output && !errorMsg && (
              <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                Click <strong>Run Code</strong> or press{" "}
                <strong className="mx-1">⌘/Ctrl + Enter</strong> to compile and run
                your program immediately.
              </div>
            )}

            {output && (
              <div className="flex-1 space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Engine: {output.backendLabel}</span>
                  <span>
                    {output.compileMs > 0
                      ? `Compile: ${output.compileMs} ms • `
                      : ""}
                    Run: {output.runtimeMs} ms • Exit: {output.exitCode ?? 0}
                  </span>
                </div>

                {output.compileError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/35 p-3 text-rose-200">
                    <div className="mb-1 text-[10px] uppercase tracking-wider text-rose-400">
                      Compiler Error
                    </div>
                    <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap">
                      {output.compileError}
                    </pre>
                  </div>
                )}

                <div className="rounded-xl border border-border bg-slate-950 p-3.5 text-slate-100">
                  <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-400">
                    Stdout
                  </div>
                  <pre className="min-h-[80px] max-h-64 overflow-y-auto whitespace-pre-wrap">
                    {output.stdout || "(no stdout)"}
                  </pre>
                </div>

                {output.stderr && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/35 p-3 text-rose-200">
                    <div className="mb-1 text-[10px] uppercase tracking-wider text-rose-400">
                      Stderr
                    </div>
                    <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap">
                      {output.stderr}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
