"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Eye,
  Lightbulb,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  PlayCircle,
  RotateCcw,
  Send,
  Terminal,
  WrapText,
  XCircle,
} from "lucide-react";
import type { Problem, SupportedLanguage } from "../types";
import {
  getStarterCodeForLanguage,
  LANGUAGE_BY_ID,
  SUPPORTED_LANGUAGES,
} from "../languages";
import { useProgressStore } from "@/lib/stores/progressStore";
import { useSettingsStore } from "@/lib/stores/settingsStore";
import { useIdeStore } from "@/lib/stores/ideStore";
import {
  runJsOrTsInBrowserWorker,
  runPythonInPyodide,
} from "@/lib/runner/browserRunner";
import { prepareProblemExecutionCode } from "@/lib/runner/codeHarness";
import { normalizeOutput, outputsMatch } from "@/lib/runner/compare";

interface RuntimeCapability {
  id: SupportedLanguage;
  label: string;
  localAvailable: boolean;
  localVersion: string | null;
  remoteAvailable: boolean;
  browserFallback: boolean;
  ready: boolean;
}
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BookmarkButton,
  PersonalNotesBox,
} from "@/components/shared/BookmarkAndNotes";
import { cn } from "@/lib/utils";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[340px] items-center justify-center bg-background font-mono text-xs text-muted-foreground">
      Loading Monaco Editor...
    </div>
  ),
});

interface TestRunResult {
  id: string;
  isSample: boolean;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  stderr?: string;
  passed: boolean;
  runtimeMs: number;
  timedOut?: boolean;
  error: string | null;
}

interface CustomConsoleResult {
  backend: string;
  status: string;
  compileError: string;
  compileMs: number;
  stdout: string;
  stderr: string;
  runtimeMs: number;
  exitCode: number;
  timedOut: boolean;
}

type LeftTab = "description" | "hints" | "solution" | "complexity";
type OutputTab = "tests" | "custom";

export function ProblemWorkspace({
  problem,
  isCustom = false,
}: {
  problem: Problem;
  isCustom?: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const defaultLanguage = useSettingsStore((s) => s.settings.defaultLanguage);
  const runnerProvider = useSettingsStore((s) => s.settings.runnerProvider);

  const preferences = useIdeStore((s) => s.preferences);
  const updatePreferences = useIdeStore((s) => s.updatePreferences);
  const problemDrafts = useIdeStore((s) => s.problemDrafts);
  const saveProblemDraft = useIdeStore((s) => s.saveProblemDraft);
  const clearProblemDraft = useIdeStore((s) => s.clearProblemDraft);

  const sampleInput0 = problem.testCases[0]?.input ?? "";

  const [leftTab, setLeftTab] = React.useState<LeftTab>("description");
  const [outputTab, setOutputTab] = React.useState<OutputTab>("tests");
  const [revealedHints, setRevealedHints] = React.useState(0);
  const [solutionUnlocked, setSolutionUnlocked] = React.useState(false);
  const [expandedIde, setExpandedIde] = React.useState(false);
  const [copiedCode, setCopiedCode] = React.useState(false);
  const [copiedSolution, setCopiedSolution] = React.useState(false);

  const [language, setLanguage] =
    React.useState<SupportedLanguage>(defaultLanguage);
  const [code, setCode] = React.useState<string>(() => {
    return (
      problemDrafts[`${problem.slug}:${defaultLanguage}`] ??
      getStarterCodeForLanguage(
        problem.starterCode,
        defaultLanguage,
        problem.title,
        sampleInput0
      )
    );
  });

  const [customStdin, setCustomStdin] = React.useState<string>(sampleInput0);
  const [runtimes, setRuntimes] = React.useState<RuntimeCapability[]>([]);
  const [remoteConfigured, setRemoteConfigured] = React.useState<{
    piston: boolean;
    judge0: boolean;
  }>({ piston: false, judge0: false });

  const [runningMode, setRunningMode] = React.useState<
    "run" | "submit" | "custom" | null
  >(null);
  const [execError, setExecError] = React.useState<string | null>(null);
  const [backendUsed, setBackendUsed] = React.useState<string | null>(null);
  const [verdictStatus, setVerdictStatus] = React.useState<string | null>(null);
  const [compileMs, setCompileMs] = React.useState<number>(0);
  const [results, setResults] = React.useState<TestRunResult[] | null>(null);
  const [activeCaseIdx, setActiveCaseIdx] = React.useState(0);
  const [allPassed, setAllPassed] = React.useState<boolean | null>(null);
  const [customResult, setCustomResult] =
    React.useState<CustomConsoleResult | null>(null);

  const solvedMap = useProgressStore((s) => s.solvedProblems);
  const markProblemSolved = useProgressStore((s) => s.markProblemSolved);
  const toggleProblemSolved = useProgressStore((s) => s.toggleProblemSolved);
  const recordVisit = useProgressStore((s) => s.recordVisit);

  const isSolved = Boolean(solvedMap[problem.id]);

  React.useEffect(() => {
    recordVisit({
      kind: "problem",
      slug: problem.slug,
      title: problem.title,
      href: `/problems/${problem.slug}`,
    });
  }, [problem.slug, problem.title, recordVisit]);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/execute")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.runtimes) {
          setRuntimes(data.runtimes);
          setRemoteConfigured({
            piston: Boolean(data.providers?.piston),
            judge0: Boolean(data.providers?.judge0),
          });
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const runtimeMap = React.useMemo(
    () => new Map(runtimes.map((r) => [r.id, r])),
    [runtimes]
  );

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    const saved = problemDrafts[`${problem.slug}:${nextLang}`];
    setCode(
      saved ??
        getStarterCodeForLanguage(
          problem.starterCode,
          nextLang,
          problem.title,
          sampleInput0
        )
    );
    setExecError(null);
  };

  const handleCodeChange = (nextValue: string) => {
    setCode(nextValue);
    saveProblemDraft(problem.slug, language, nextValue);
  };

  const handleResetTemplate = () => {
    const starter = getStarterCodeForLanguage(
      problem.starterCode,
      language,
      problem.title,
      sampleInput0
    );
    clearProblemDraft(problem.slug, language);
    setCode(starter);
    setExecError(null);
  };

  const runInBrowserFallback = React.useCallback(
    async (mode: "run" | "submit" | "custom") => {
      if (
        language !== "javascript" &&
        language !== "typescript" &&
        language !== "python"
      ) {
        return false;
      }
      const preparedCode = prepareProblemExecutionCode({
        problem,
        language,
        code,
      });
      const runnerLabel =
        language === "python"
          ? "Browser Python (Pyodide)"
          : "Browser Sandbox (Web Worker)";
      const execOne = (stdinText: string) =>
        language === "python"
          ? runPythonInPyodide(preparedCode, stdinText)
          : runJsOrTsInBrowserWorker(language, preparedCode, stdinText);

      if (mode === "custom") {
        const res = await execOne(customStdin);
        const exitCode = res.stderr ? 1 : 0;
        setBackendUsed(runnerLabel);
        setVerdictStatus(res.timedOut ? "TLE" : exitCode !== 0 ? "RE" : "OK");
        setCustomResult({
          backend: runnerLabel,
          status: res.timedOut ? "TLE" : exitCode !== 0 ? "RE" : "OK",
          compileError: res.compileError || "",
          compileMs: 0,
          stdout: res.stdout,
          stderr: res.stderr,
          runtimeMs: res.runtimeMs,
          exitCode,
          timedOut: res.timedOut,
        });
        return true;
      }

      const selected =
        mode === "run"
          ? problem.testCases.filter((t) => t.isSample)
          : problem.testCases;
      const cases = selected.length > 0 ? selected : problem.testCases;
      const outResults: TestRunResult[] = [];
      for (const tc of cases) {
        const exec = await execOne(tc.input);
        const actual = normalizeOutput(exec.stdout);
        const expected = normalizeOutput(tc.expectedOutput);
        const hasErr = exec.timedOut || Boolean(exec.stderr) || Boolean(exec.compileError);
        const passed = !hasErr && outputsMatch(exec.stdout, tc.expectedOutput);
        outResults.push({
          id: tc.id,
          isSample: tc.isSample,
          input: tc.isSample ? tc.input : "Hidden test case",
          expectedOutput: tc.isSample
            ? expected
            : passed
            ? "Matched"
            : "Mismatch",
          actualOutput: hasErr ? exec.stderr || exec.compileError : actual,
          stderr: exec.stderr,
          passed,
          runtimeMs: exec.runtimeMs,
          timedOut: exec.timedOut,
          error: hasErr ? exec.stderr || exec.compileError : null,
        });
      }
      const passedAll = outResults.every((r) => r.passed);
      setBackendUsed(runnerLabel);
      setVerdictStatus(passedAll ? "AC" : "WA");
      setCompileMs(0);
      setResults(outResults);
      setActiveCaseIdx(0);
      setAllPassed(passedAll);
      if (mode === "submit" && passedAll) {
        markProblemSolved(problem.id, language);
      }
      return true;
    },
    [code, customStdin, language, markProblemSolved, problem]
  );

  const executeCode = React.useCallback(
    async (mode: "run" | "submit" | "custom") => {
      setRunningMode(mode);
      setExecError(null);

      if (mode === "custom") {
        setOutputTab("custom");
      } else {
        setOutputTab("tests");
        setResults(null);
        setAllPassed(null);
      }

      try {
        const res = await fetch("/api/execute", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            problemSlug: problem.slug,
            language,
            code,
            mode,
            provider: runnerProvider,
            ...(mode === "custom" ? { customInput: customStdin } : {}),
            ...(isCustom ? { customProblem: { testCases: problem.testCases } } : {}),
          }),
        });
        const data = await res.json();

        if (!res.ok) {
          if (
            language === "javascript" ||
            language === "typescript" ||
            language === "python"
          ) {
            const ok = await runInBrowserFallback(mode);
            if (ok) return;
          }
          setExecError(data.error ?? "Execution failed.");
          return;
        }

        setBackendUsed(data.backendLabel ?? data.backend ?? null);
        setVerdictStatus(
          data.compileError
            ? "CE"
            : mode === "custom"
            ? data.timedOut
              ? "TLE"
              : data.stderr || (data.exitCode !== null && data.exitCode !== 0)
              ? "RE"
              : "OK"
            : data.allPassed
            ? "AC"
            : "WA"
        );
        setCompileMs(Number(data.compileMs || 0));

        if (mode === "custom") {
          setCustomResult({
            backend: data.backendLabel ?? data.backend ?? "Local",
            status: data.compileError
              ? "CE"
              : data.timedOut
              ? "TLE"
              : data.stderr || (data.exitCode !== null && data.exitCode !== 0)
              ? "RE"
              : "OK",
            compileError: data.compileError ?? "",
            compileMs: Number(data.compileMs || 0),
            stdout: data.stdout ?? "",
            stderr: data.stderr ?? "",
            runtimeMs: Number(data.runtimeMs || 0),
            exitCode: Number(data.exitCode ?? 0),
            timedOut: Boolean(data.timedOut),
          });
          return;
        }

        setResults(data.results ?? []);
        setActiveCaseIdx(0);
        setAllPassed(Boolean(data.allPassed));

        if (mode === "submit" && data.allPassed) {
          markProblemSolved(problem.id, language);
        }
      } catch (err) {
        if (
          language === "javascript" ||
          language === "typescript" ||
          language === "python"
        ) {
          const ok = await runInBrowserFallback(mode);
          if (ok) return;
        }
        setExecError(
          err instanceof Error ? err.message : "Network error executing code."
        );
      } finally {
        setRunningMode(null);
      }
    },
    [
      code,
      customStdin,
      isCustom,
      language,
      markProblemSolved,
      problem.id,
      problem.slug,
      problem.testCases,
      runInBrowserFallback,
      runnerProvider,
    ]
  );

  // Latest ref for Monaco Cmd/Ctrl+Enter & Cmd/Ctrl+Shift+Enter keybindings
  const executeRef = React.useRef(executeCode);
  const outputTabRef = React.useRef(outputTab);
  React.useEffect(() => {
    executeRef.current = executeCode;
    outputTabRef.current = outputTab;
  }, [executeCode, outputTab]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const solutionCode =
    problem.solution.code[language] ??
    problem.solution.code.python ??
    "// Reference solution available in Python.";

  const handleCopySolution = async () => {
    try {
      await navigator.clipboard.writeText(solutionCode);
      setCopiedSolution(true);
      setTimeout(() => setCopiedSolution(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const difficultyVariant =
    problem.difficulty === "Easy"
      ? "success"
      : problem.difficulty === "Medium"
      ? "warning"
      : "danger";

  const monacoLang = LANGUAGE_BY_ID.get(language)?.monaco ?? "python";
  const currentRuntime = runtimeMap.get(language);
  const isLanguageRunnable =
    currentRuntime?.ready ||
    currentRuntime?.localAvailable ||
    language === "javascript" ||
    language === "typescript" ||
    language === "python" ||
    remoteConfigured.piston ||
    remoteConfigured.judge0 ||
    true;

  const sortedLanguages = React.useMemo(() => {
    if (runtimes.length === 0) return SUPPORTED_LANGUAGES;
    return [...SUPPORTED_LANGUAGES].sort((a, b) => {
      const ra =
        runtimeMap.get(a.id)?.localAvailable ||
        a.id === "python" ||
        a.id === "javascript"
          ? 0
          : 1;
      const rb =
        runtimeMap.get(b.id)?.localAvailable ||
        b.id === "python" ||
        b.id === "javascript"
          ? 0
          : 1;
      return ra - rb;
    });
  }, [runtimeMap, runtimes.length]);

  const activeCase = results?.[activeCaseIdx] ?? results?.[0] ?? null;

  return (
    <div className="mx-auto max-w-[1480px] space-y-4 px-4 py-6 sm:px-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold tracking-tight">{problem.title}</h1>
          <Badge variant={difficultyVariant}>{problem.difficulty}</Badge>
          <Badge variant="cyan">{problem.pattern}</Badge>
          {isSolved && (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" />
              Solved
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/playground">
            <Button variant="outline" size="sm">
              <Terminal className="h-3.5 w-3.5 text-violet-400" />
              Web IDE
            </Button>
          </Link>
          {problem.relatedVisualizer && (
            <Link href={`/visualizers/${problem.relatedVisualizer}`}>
              <Button variant="outline" size="sm">
                <PlayCircle className="h-3.5 w-3.5 text-cyan-400" />
                Pattern Visualizer
              </Button>
            </Link>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => toggleProblemSolved(problem.id, language)}
          >
            <CheckCircle2
              className={cn(
                "h-3.5 w-3.5",
                isSolved ? "text-emerald-400" : "text-muted-foreground"
              )}
            />
            {isSolved ? "Marked Solved" : "Mark Solved"}
          </Button>
          <BookmarkButton
            kind="problem"
            slug={problem.slug}
            title={problem.title}
          />
        </div>
      </div>

      {/* Split View */}
      <div
        className={cn(
          "grid gap-5",
          expandedIde ? "grid-cols-1" : "lg:grid-cols-[0.95fr_1.25fr]"
        )}
      >
        {/* Left Panel */}
        {!expandedIde && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card">
              <div
                className="flex flex-wrap gap-1 border-b border-border bg-muted/40 p-2"
                role="tablist"
              >
                {(
                  [
                    { id: "description", label: "Description" },
                    { id: "hints", label: `Hints (${problem.hints.length})` },
                    { id: "solution", label: "Approach / Solution" },
                    { id: "complexity", label: "Complexity" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={leftTab === tab.id}
                    onClick={() => setLeftTab(tab.id)}
                    className={cn(
                      "rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      leftTab === tab.id
                        ? "bg-violet-500/20 text-violet-400"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm leading-relaxed">
                {leftTab === "description" && (
                  <>
                    <p className="text-foreground">{problem.description}</p>

                    <div className="space-y-3">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Examples
                      </h2>
                      {problem.examples.map((ex, idx) => (
                        <div
                          key={idx}
                          className="space-y-1.5 rounded-xl border border-border bg-muted/30 p-3.5 font-mono text-xs"
                        >
                          <div>
                            <span className="text-muted-foreground">Input: </span>
                            <span className="text-foreground">{ex.input}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Output: </span>
                            <span className="text-cyan-400">{ex.output}</span>
                          </div>
                          {ex.explanation && (
                            <div className="font-sans text-muted-foreground">
                              {ex.explanation}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Constraints
                      </h2>
                      <ul className="list-disc space-y-1 pl-5 font-mono text-xs text-muted-foreground">
                        {problem.constraints.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}

                {leftTab === "hints" && (
                  <div className="space-y-4">
                    {problem.hints.slice(0, revealedHints).map((hint, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm"
                      >
                        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                          <Lightbulb className="h-3.5 w-3.5" />
                          Hint {idx + 1}
                        </div>
                        <p>{hint}</p>
                      </div>
                    ))}

                    {revealedHints < problem.hints.length ? (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setRevealedHints((h) => h + 1)}
                      >
                        <Lightbulb className="h-4 w-4 text-amber-400" />
                        Reveal Hint {revealedHints + 1} of {problem.hints.length}
                      </Button>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        All hints revealed.
                      </p>
                    )}
                  </div>
                )}

                {leftTab === "solution" && (
                  <div>
                    {!solutionUnlocked ? (
                      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-muted/30 p-8 text-center">
                        <Lock className="h-8 w-8 text-violet-400" />
                        <h3 className="text-base font-semibold">
                          Solution Locked
                        </h3>
                        <p className="max-w-sm text-xs text-muted-foreground">
                          Try using the progressive hints first. Click below
                          when you are ready to inspect the optimal approach and
                          code.
                        </p>
                        <Button
                          type="button"
                          onClick={() => setSolutionUnlocked(true)}
                        >
                          <Eye className="h-4 w-4" />
                          Reveal Approach & Solution
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="default">
                            {problem.solution.approach}
                          </Badge>
                          <div className="flex items-center gap-2">
                            {problem.solution.code[language] && (
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => handleCodeChange(solutionCode)}
                              >
                                <Play className="h-3.5 w-3.5 text-cyan-400" />
                                Load in Editor
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={handleCopySolution}
                            >
                              {copiedSolution ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Copy Code
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                        <p className="text-foreground">
                          {problem.solution.explanation}
                        </p>
                        <pre className="overflow-x-auto rounded-xl border border-border bg-slate-950 p-4 font-mono text-xs text-slate-100">
                          <code>{solutionCode}</code>
                        </pre>
                      </div>
                    )}
                  </div>
                )}

                {leftTab === "complexity" && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-border bg-muted/30 p-4">
                      <div className="text-xs text-muted-foreground">
                        Optimal Time Complexity
                      </div>
                      <div className="mt-1 font-mono text-lg font-bold text-emerald-400">
                        {problem.solution.timeComplexity}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-4">
                      <div className="text-xs text-muted-foreground">
                        Optimal Space Complexity
                      </div>
                      <div className="mt-1 font-mono text-lg font-bold text-cyan-400">
                        {problem.solution.spaceComplexity}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <PersonalNotesBox noteKey={`problem:${problem.slug}`} />
          </div>
        )}

        {/* Right Panel: Interactive Web IDE */}
        <div className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            {/* Primary IDE Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="problem-lang-select"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Language:
                </label>
                <select
                  id="problem-lang-select"
                  value={language}
                  onChange={(e) =>
                    handleLanguageChange(e.target.value as SupportedLanguage)
                  }
                  className="rounded-lg border border-border bg-background px-2.5 py-1 font-mono text-xs text-foreground outline-none"
                >
                  {sortedLanguages.map((l) => {
                    const rt = runtimeMap.get(l.id);
                    return (
                      <option key={l.id} value={l.id}>
                        {l.label}{" "}
                        {rt?.localAvailable
                          ? "● Local"
                          : rt?.browserFallback
                          ? "● Cloud / Browser"
                          : "● Cloud Ready"}
                      </option>
                    );
                  })}
                </select>

                <span
                  className={cn(
                    "hidden items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] sm:inline-flex",
                    isLanguageRunnable
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                  )}
                >
                  <Cpu className="h-3 w-3" />
                  {currentRuntime?.localAvailable
                    ? `Local: ${currentRuntime.localVersion?.split(/\s+/).slice(0, 2).join(" ") || "Ready"}`
                    : language === "javascript" || language === "typescript"
                    ? "Cloud + Browser Worker"
                    : language === "python"
                    ? "Cloud + Browser Pyodide"
                    : "Cloud Runner Ready"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {/* Editor Typography & Utility Controls */}
                <div className="hidden items-center rounded-lg border border-border bg-background/70 px-1 py-0.5 text-[11px] sm:flex">
                  <button
                    type="button"
                    onClick={() =>
                      updatePreferences({
                        fontSize: Math.max(11, preferences.fontSize - 1),
                      })
                    }
                    className="px-1.5 text-muted-foreground hover:text-foreground"
                    title="Decrease font size"
                    aria-label="Decrease font size"
                  >
                    A-
                  </button>
                  <span className="px-1 font-mono text-[10px] text-muted-foreground">
                    {preferences.fontSize}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updatePreferences({
                        fontSize: Math.min(20, preferences.fontSize + 1),
                      })
                    }
                    className="px-1.5 text-muted-foreground hover:text-foreground"
                    title="Increase font size"
                    aria-label="Increase font size"
                  >
                    A+
                  </button>
                </div>

                <Button
                  type="button"
                  variant={preferences.wordWrap ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() =>
                    updatePreferences({ wordWrap: !preferences.wordWrap })
                  }
                  title="Toggle word wrap"
                  aria-label="Toggle word wrap"
                >
                  <WrapText className="h-3.5 w-3.5" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyCode}
                  title="Copy editor code"
                  aria-label="Copy editor code"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetTemplate}
                  title="Reset to starter code"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setExpandedIde((prev) => !prev)}
                  title={expandedIde ? "Exit focus view" : "Expand editor"}
                  aria-label={expandedIde ? "Exit focus view" : "Expand editor"}
                >
                  {expandedIde ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={runningMode !== null}
                  onClick={() => executeCode("run")}
                  title="Run Sample Tests (Cmd/Ctrl + Enter)"
                >
                  <Play className="h-3.5 w-3.5" />
                  {runningMode === "run" ? "Running..." : "Run Sample"}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  disabled={runningMode !== null}
                  onClick={() => executeCode("submit")}
                  title="Submit All Tests (Cmd/Ctrl + Shift + Enter)"
                >
                  <Send className="h-3.5 w-3.5" />
                  {runningMode === "submit" ? "Testing..." : "Submit"}
                </Button>
              </div>
            </div>

            {/* Monaco Editor Surface */}
            <div className={cn("w-full", expandedIde ? "h-[500px]" : "h-[400px]")}>
              <MonacoEditor
                height="100%"
                language={monacoLang}
                theme={resolvedTheme === "light" ? "light" : "vs-dark"}
                value={code}
                onChange={(val) => handleCodeChange(val ?? "")}
                onMount={(editor, monaco) => {
                  editor.addCommand(
                    monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
                    () => {
                      const activeTab = outputTabRef.current;
                      void executeRef.current(
                        activeTab === "custom" ? "custom" : "run"
                      );
                    }
                  );
                  editor.addCommand(
                    monaco.KeyMod.CtrlCmd |
                      monaco.KeyMod.Shift |
                      monaco.KeyCode.Enter,
                    () => {
                      void executeRef.current("submit");
                    }
                  );
                }}
                options={{
                  minimap: { enabled: false },
                  fontSize: preferences.fontSize,
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  wordWrap: preferences.wordWrap ? "on" : "off",
                  padding: { top: 12, bottom: 12 },
                }}
              />
            </div>

            {/* Shortcut Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/25 px-4 py-1.5 text-[11px] text-muted-foreground">
              <span>
                Shortcuts:{" "}
                <kbd className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">
                  ⌘/Ctrl + Enter
                </kbd>{" "}
                Run{" "}
                <kbd className="ml-1.5 rounded bg-muted px-1 py-0.5 font-mono text-[10px]">
                  ⌘/Ctrl + Shift + Enter
                </kbd>{" "}
                Submit
              </span>
              <span>Auto-saved locally</span>
            </div>
          </div>

          {/* Bottom Console & Test Runner */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-xl bg-muted/50 p-1">
                <button
                  type="button"
                  onClick={() => setOutputTab("tests")}
                  className={cn(
                    "rounded-lg px-3 py-1 text-xs font-medium transition-colors",
                    outputTab === "tests"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Test Results
                </button>
                <button
                  type="button"
                  onClick={() => setOutputTab("custom")}
                  className={cn(
                    "rounded-lg px-3 py-1 text-xs font-medium transition-colors",
                    outputTab === "custom"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Custom Input & Console
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {backendUsed && (
                  <span className="rounded-lg border border-border bg-muted/40 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {backendUsed}
                    {compileMs > 0 ? ` • compile ${compileMs}ms` : ""}
                  </span>
                )}
                {outputTab === "tests" && allPassed !== null && (
                  <Badge variant={allPassed ? "success" : "danger"}>
                    {verdictStatus ? `${verdictStatus} • ` : ""}
                    {allPassed ? "All Cases Passed" : "Needs Fix"}
                  </Badge>
                )}
              </div>
            </div>

            {execError && (
              <div
                role="alert"
                className="mb-3 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{execError}</span>
              </div>
            )}

            {outputTab === "tests" ? (
              <>
                {!execError && !results && (
                  <p className="text-xs text-muted-foreground">
                    Ready to execute locally (Python 3, JavaScript, TypeScript,
                    C++, C, Go, Ruby, Swift). Click <strong>Run Sample</strong>{" "}
                    or press <kbd className="rounded bg-muted px-1 font-mono">⌘/Ctrl+Enter</kbd>.
                  </p>
                )}

                {results && results.length > 0 && (
                  <div className="space-y-3">
                    {/* Case Selector Tabs */}
                    <div className="flex flex-wrap gap-1.5">
                      {results.map((r, idx) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setActiveCaseIdx(idx)}
                          className={cn(
                            "flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors",
                            activeCaseIdx === idx
                              ? "ring-1 ring-violet-500/60 bg-muted"
                              : "bg-muted/30 hover:bg-muted/60",
                            r.passed
                              ? "border-emerald-500/40 text-emerald-300"
                              : "border-rose-500/40 text-rose-300"
                          )}
                        >
                          {r.passed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-rose-400" />
                          )}
                          Case {idx + 1}
                          {!r.isSample && " (Hidden)"}
                        </button>
                      ))}
                    </div>

                    {activeCase && (
                      <div
                        className={cn(
                          "space-y-2 rounded-xl border p-3.5 font-mono text-xs",
                          activeCase.passed
                            ? "border-emerald-500/35 bg-emerald-500/8"
                            : "border-rose-500/35 bg-rose-500/8"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">
                            {activeCase.passed ? "Passed" : "Failed"}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {activeCase.runtimeMs} ms
                          </span>
                        </div>

                        {activeCase.isSample && (
                          <div className="space-y-2 text-[11px]">
                            <div>
                              <div className="mb-0.5 text-muted-foreground">
                                Input
                              </div>
                              <pre className="overflow-x-auto rounded-lg bg-background/70 p-2 text-foreground">
                                {activeCase.input}
                              </pre>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2">
                              <div>
                                <div className="mb-0.5 text-muted-foreground">
                                  Expected Output
                                </div>
                                <pre className="overflow-x-auto rounded-lg bg-background/70 p-2 text-emerald-300">
                                  {activeCase.expectedOutput}
                                </pre>
                              </div>
                              <div>
                                <div className="mb-0.5 text-muted-foreground">
                                  Your Output
                                </div>
                                <pre
                                  className={cn(
                                    "overflow-x-auto rounded-lg bg-background/70 p-2",
                                    activeCase.passed
                                      ? "text-emerald-300"
                                      : "text-rose-300"
                                  )}
                                >
                                  {activeCase.actualOutput || "(empty)"}
                                </pre>
                              </div>
                            </div>
                          </div>
                        )}

                        {activeCase.error && (
                          <div>
                            <div className="mb-0.5 text-[11px] text-rose-400">
                              Compiler / Runtime Output
                            </div>
                            <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-slate-950 p-2.5 text-[11px] text-rose-300">
                              {activeCase.error}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {problem.testCases
                      .filter((t) => t.isSample)
                      .map((tc, idx) => (
                        <Button
                          key={tc.id}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setCustomStdin(tc.input)}
                        >
                          Load Case {idx + 1}
                        </Button>
                      ))}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={runningMode !== null}
                    onClick={() => executeCode("custom")}
                  >
                    <Play className="h-3.5 w-3.5" />
                    {runningMode === "custom"
                      ? "Running..."
                      : "Run Custom Input"}
                  </Button>
                </div>

                <div>
                  <label
                    htmlFor="custom-stdin-box"
                    className="mb-1 block font-mono text-[11px] text-muted-foreground"
                  >
                    Standard Input (stdin)
                  </label>
                  <textarea
                    id="custom-stdin-box"
                    rows={3}
                    value={customStdin}
                    onChange={(e) => setCustomStdin(e.target.value)}
                    placeholder="Enter stdin lines passed to your program..."
                    className="w-full rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground outline-none focus:border-violet-500/60"
                  />
                </div>

                {customResult && (
                  <div className="space-y-2 rounded-xl border border-border bg-slate-950 p-3.5 font-mono text-xs text-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>
                        Status:{" "}
                        <strong
                          className={
                            customResult.status === "OK"
                              ? "text-emerald-400"
                              : "text-rose-400"
                          }
                        >
                          {customResult.status}
                        </strong>{" "}
                        (exit {customResult.exitCode})
                      </span>
                      <span>{customResult.runtimeMs} ms</span>
                    </div>

                    {customResult.compileError && (
                      <pre className="whitespace-pre-wrap text-rose-300">
                        {customResult.compileError}
                      </pre>
                    )}

                    {!customResult.compileError && (
                      <>
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-400">
                            Stdout
                          </div>
                          <pre className="mt-1 whitespace-pre-wrap text-emerald-300">
                            {customResult.stdout || "(no output)"}
                          </pre>
                        </div>
                        {customResult.stderr && (
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-rose-400">
                              Stderr
                            </div>
                            <pre className="mt-1 whitespace-pre-wrap text-rose-300">
                              {customResult.stderr}
                            </pre>
                          </div>
                        )}
                      </>
                    )}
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
