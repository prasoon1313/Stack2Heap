import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  LANGUAGE_BY_ID,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "@/features/problems/languages";

export interface RuntimeCapability {
  id: SupportedLanguage;
  label: string;
  localAvailable: boolean;
  localVersion: string | null;
  remoteAvailable: boolean;
  browserFallback: boolean;
  ready: boolean;
}

export interface ExecutionInputCase {
  id: string;
  stdin: string;
}

export interface SingleRunOutput {
  id: string;
  stdout: string;
  stderr: string;
  compileError: string;
  runtimeMs: number;
  exitCode: number | null;
  timedOut: boolean;
}

export interface BatchExecutionResult {
  backend: "local" | "piston" | "judge0";
  backendLabel: string;
  compileMs: number;
  compileError: string;
  runs: SingleRunOutput[];
}

const MAX_OUTPUT_BYTES = 64 * 1024;
const COMPILE_TIMEOUT_MS = 15_000;
const RUN_TIMEOUT_MS = 3_500;
const PROBE_TIMEOUT_MS = 2_500;

interface ProbeDef {
  cmd: string;
  args: string[];
  altCmd?: string;
}

const LOCAL_PROBES: Partial<Record<SupportedLanguage, ProbeDef>> = {
  python: { cmd: "python3", args: ["--version"] },
  javascript: { cmd: "node", args: ["--version"] },
  typescript: { cmd: "node", args: ["--version"] },
  cpp: { cmd: "g++", args: ["--version"], altCmd: "clang++" },
  c: { cmd: "gcc", args: ["--version"], altCmd: "clang" },
  go: { cmd: "go", args: ["version"] },
  java: { cmd: "javac", args: ["-version"] },
  rust: { cmd: "rustc", args: ["--version"] },
  ruby: { cmd: "ruby", args: ["--version"] },
  php: { cmd: "php", args: ["--version"] },
  swift: { cmd: "swiftc", args: ["--version"] },
  kotlin: { cmd: "kotlinc", args: ["-version"] },
  dart: { cmd: "dart", args: ["--version"] },
  scala: { cmd: "scalac", args: ["-version"] },
  haskell: { cmd: "ghc", args: ["--version"] },
};

let cachedProbe: {
  at: number;
  resolvedCmds: Partial<Record<SupportedLanguage, { cmd: string; version: string }>>;
} | null = null;

function sanitizePaths(text: string, workDir: string): string {
  if (!text) return "";
  const escaped = workDir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text
    .replace(new RegExp(`${escaped}/?`, "g"), "")
    .trim();
}

function runProcess(
  cmd: string,
  args: string[],
  options: {
    cwd?: string;
    stdin?: string;
    timeoutMs: number;
  }
): Promise<{
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  runtimeMs: number;
  spawnError?: string;
}> {
  return new Promise((resolve) => {
    const started = Date.now();
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let settled = false;

    const child = spawn(cmd, args, {
      cwd: options.cwd,
      shell: false,
      stdio: ["pipe", "pipe", "pipe"],
      env: {
        ...process.env,
        PYTHONDONTWRITEBYTECODE: "1",
        PYTHONUNBUFFERED: "1",
      },
    });

    const timer = setTimeout(() => {
      if (settled) return;
      timedOut = true;
      try {
        child.kill("SIGKILL");
      } catch {
        // Ignore already-exited child
      }
    }, options.timeoutMs);

    child.stdout?.on("data", (chunk: Buffer) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString("utf8");
        if (stdout.length > MAX_OUTPUT_BYTES) {
          stdout = `${stdout.slice(0, MAX_OUTPUT_BYTES)}\n... [output truncated at 64 KB]`;
        }
      }
    });

    child.stderr?.on("data", (chunk: Buffer) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString("utf8");
        if (stderr.length > MAX_OUTPUT_BYTES) {
          stderr = `${stderr.slice(0, MAX_OUTPUT_BYTES)}\n... [stderr truncated at 64 KB]`;
        }
      }
    });

    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        exitCode: null,
        timedOut: false,
        runtimeMs: Date.now() - started,
        spawnError: err.message,
      });
    });

    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        exitCode: code,
        timedOut,
        runtimeMs: Math.max(1, Date.now() - started),
      });
    });

    if (options.stdin !== undefined && child.stdin) {
      child.stdin.on("error", () => {
        // Process may exit before consuming all stdin; ignore EPIPE.
      });
      child.stdin.end(options.stdin);
    } else {
      child.stdin?.end();
    }
  });
}

async function probeCommand(cmd: string, args: string[]): Promise<string | null> {
  const res = await runProcess(cmd, args, { timeoutMs: PROBE_TIMEOUT_MS });
  if (res.spawnError || res.timedOut || res.exitCode !== 0) {
    return null;
  }
  const combined = `${res.stdout}\n${res.stderr}`.trim();
  const firstLine = combined.split(/\r?\n/)[0]?.trim() || "available";
  return firstLine.slice(0, 72);
}

async function detectLocalCommands(): Promise<
  Partial<Record<SupportedLanguage, { cmd: string; version: string }>>
> {
  const now = Date.now();
  if (cachedProbe && now - cachedProbe.at < 60_000) {
    return cachedProbe.resolvedCmds;
  }

  const entries = await Promise.all(
    SUPPORTED_LANGUAGES.map(async (lang) => {
      const def = LOCAL_PROBES[lang.id];
      if (!def) return [lang.id, null] as const;

      let version = await probeCommand(def.cmd, def.args);
      let resolvedCmd = def.cmd;

      if (!version && def.altCmd) {
        version = await probeCommand(def.altCmd, def.args);
        resolvedCmd = def.altCmd;
      }

      // Java needs both javac AND java to be functional (not OS stub wrappers)
      if (version && lang.id === "java") {
        const javaCheck = await probeCommand("java", ["-version"]);
        if (!javaCheck) {
          version = null;
        }
      }

      return [lang.id, version ? { cmd: resolvedCmd, version } : null] as const;
    })
  );

  const resolvedCmds: Partial<
    Record<SupportedLanguage, { cmd: string; version: string }>
  > = {};
  for (const [id, info] of entries) {
    if (info) resolvedCmds[id] = info;
  }

  cachedProbe = { at: now, resolvedCmds };
  return resolvedCmds;
}

export async function getRuntimeCapabilities(): Promise<{
  pistonConfigured: boolean;
  judge0Configured: boolean;
  runtimes: RuntimeCapability[];
}> {
  const localCmds = await detectLocalCommands();
  const pistonConfigured = Boolean(process.env.PISTON_API_URL?.trim());
  const judge0Configured = Boolean(process.env.JUDGE0_API_URL?.trim());
  // Free public Judge0 CE cloud endpoint requires no API key, so all 16 languages are ready on Vercel
  const remoteAvailable = true;

  const runtimes: RuntimeCapability[] = SUPPORTED_LANGUAGES.map((spec) => {
    const local = localCmds[spec.id];
    const browserFallback =
      spec.id === "python" ||
      spec.id === "javascript" ||
      spec.id === "typescript";
    return {
      id: spec.id,
      label: spec.label,
      localAvailable: Boolean(local),
      localVersion: local?.version ?? null,
      remoteAvailable,
      browserFallback,
      ready: Boolean(local) || remoteAvailable || browserFallback,
    };
  });

  return { pistonConfigured, judge0Configured, runtimes };
}

async function executeLocally(
  language: SupportedLanguage,
  cmdName: string,
  code: string,
  inputs: ExecutionInputCase[]
): Promise<BatchExecutionResult> {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "s2h-run-"));

  try {
    let execCmd = cmdName;
    let execArgs: string[] = [];
    let compileMs = 0;

    if (language === "python") {
      const file = path.join(workDir, "main.py");
      fs.writeFileSync(file, code, "utf8");
      execArgs = [file];
    } else if (language === "javascript") {
      const file = path.join(workDir, "main.cjs");
      fs.writeFileSync(file, code, "utf8");
      execArgs = [file];
    } else if (language === "typescript") {
      let runnableCode = code;
      try {
        const tsModule = await import("typescript");
        const ts = tsModule.default ?? tsModule;
        const transpiled = ts.transpileModule(code, {
          compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true,
            strict: false,
          },
          reportDiagnostics: true,
        });
        const errs = (transpiled.diagnostics ?? []).filter(
          (d) => d.category === ts.DiagnosticCategory.Error
        );
        if (errs.length > 0) {
          const msg = errs
            .map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"))
            .join("\n");
          return {
            backend: "local",
            backendLabel: "Local TypeScript + Node",
            compileMs: 0,
            compileError: msg,
            runs: inputs.map((tc) => ({
              id: tc.id,
              stdout: "",
              stderr: "",
              compileError: msg,
              runtimeMs: 0,
              exitCode: 1,
              timedOut: false,
            })),
          };
        }
        runnableCode = transpiled.outputText;
        const outJs = path.join(workDir, "main.cjs");
        fs.writeFileSync(outJs, runnableCode, "utf8");
        execArgs = [outJs];
      } catch {
        // Fallback to Node native TS execution (Node 22.6+/26+)
        const outTs = path.join(workDir, "main.ts");
        fs.writeFileSync(outTs, code, "utf8");
        execArgs = [outTs];
      }
    } else if (language === "ruby") {
      const file = path.join(workDir, "main.rb");
      fs.writeFileSync(file, code, "utf8");
      execArgs = [file];
    } else if (language === "php") {
      const file = path.join(workDir, "main.php");
      fs.writeFileSync(file, code, "utf8");
      execArgs = [file];
    } else if (language === "dart") {
      const file = path.join(workDir, "main.dart");
      fs.writeFileSync(file, code, "utf8");
      execArgs = ["run", file];
    } else if (language === "cpp" || language === "c") {
      const srcFile = path.join(workDir, language === "cpp" ? "main.cpp" : "main.c");
      const binFile = path.join(workDir, "main");
      fs.writeFileSync(srcFile, code, "utf8");
      const stdFlag = language === "cpp" ? "-std=c++17" : "-std=c17";
      const compiled = await runProcess(
        cmdName,
        [stdFlag, "-O2", srcFile, "-o", binFile],
        { cwd: workDir, timeoutMs: COMPILE_TIMEOUT_MS }
      );
      compileMs = compiled.runtimeMs;
      if (compiled.timedOut || compiled.exitCode !== 0) {
        const msg =
          sanitizePaths(compiled.stderr || compiled.stdout, workDir) ||
          "Compilation failed.";
        return {
          backend: "local",
          backendLabel: `Local ${cmdName}`,
          compileMs,
          compileError: msg,
          runs: inputs.map((tc) => ({
            id: tc.id,
            stdout: "",
            stderr: "",
            compileError: msg,
            runtimeMs: 0,
            exitCode: compiled.exitCode,
            timedOut: compiled.timedOut,
          })),
        };
      }
      execCmd = binFile;
      execArgs = [];
    } else if (language === "go") {
      const srcFile = path.join(workDir, "main.go");
      const binFile = path.join(workDir, "main");
      fs.writeFileSync(srcFile, code, "utf8");
      const compiled = await runProcess(
        cmdName,
        ["build", "-o", binFile, srcFile],
        { cwd: workDir, timeoutMs: COMPILE_TIMEOUT_MS }
      );
      compileMs = compiled.runtimeMs;
      if (compiled.timedOut || compiled.exitCode !== 0) {
        const msg =
          sanitizePaths(compiled.stderr || compiled.stdout, workDir) ||
          "Go build failed.";
        return {
          backend: "local",
          backendLabel: "Local Go",
          compileMs,
          compileError: msg,
          runs: inputs.map((tc) => ({
            id: tc.id,
            stdout: "",
            stderr: "",
            compileError: msg,
            runtimeMs: 0,
            exitCode: compiled.exitCode,
            timedOut: compiled.timedOut,
          })),
        };
      }
      execCmd = binFile;
      execArgs = [];
    } else if (language === "rust") {
      const srcFile = path.join(workDir, "main.rs");
      const binFile = path.join(workDir, "main");
      fs.writeFileSync(srcFile, code, "utf8");
      const compiled = await runProcess(
        cmdName,
        ["-O", srcFile, "-o", binFile],
        { cwd: workDir, timeoutMs: COMPILE_TIMEOUT_MS }
      );
      compileMs = compiled.runtimeMs;
      if (compiled.timedOut || compiled.exitCode !== 0) {
        const msg =
          sanitizePaths(compiled.stderr || compiled.stdout, workDir) ||
          "Rust compilation failed.";
        return {
          backend: "local",
          backendLabel: "Local rustc",
          compileMs,
          compileError: msg,
          runs: inputs.map((tc) => ({
            id: tc.id,
            stdout: "",
            stderr: "",
            compileError: msg,
            runtimeMs: 0,
            exitCode: compiled.exitCode,
            timedOut: compiled.timedOut,
          })),
        };
      }
      execCmd = binFile;
      execArgs = [];
    } else if (language === "swift") {
      const srcFile = path.join(workDir, "main.swift");
      const binFile = path.join(workDir, "main");
      fs.writeFileSync(srcFile, code, "utf8");
      const compiled = await runProcess(
        cmdName,
        ["-O", srcFile, "-o", binFile],
        { cwd: workDir, timeoutMs: COMPILE_TIMEOUT_MS }
      );
      compileMs = compiled.runtimeMs;
      if (compiled.timedOut || compiled.exitCode !== 0) {
        const msg =
          sanitizePaths(compiled.stderr || compiled.stdout, workDir) ||
          "Swift compilation failed.";
        return {
          backend: "local",
          backendLabel: "Local swiftc",
          compileMs,
          compileError: msg,
          runs: inputs.map((tc) => ({
            id: tc.id,
            stdout: "",
            stderr: "",
            compileError: msg,
            runtimeMs: 0,
            exitCode: compiled.exitCode,
            timedOut: compiled.timedOut,
          })),
        };
      }
      execCmd = binFile;
      execArgs = [];
    } else if (language === "java") {
      const srcFile = path.join(workDir, "Main.java");
      fs.writeFileSync(srcFile, code, "utf8");
      const compiled = await runProcess("javac", [srcFile], {
        cwd: workDir,
        timeoutMs: COMPILE_TIMEOUT_MS,
      });
      compileMs = compiled.runtimeMs;
      if (compiled.timedOut || compiled.exitCode !== 0) {
        const msg =
          sanitizePaths(compiled.stderr || compiled.stdout, workDir) ||
          "Java compilation failed.";
        return {
          backend: "local",
          backendLabel: "Local JDK",
          compileMs,
          compileError: msg,
          runs: inputs.map((tc) => ({
            id: tc.id,
            stdout: "",
            stderr: "",
            compileError: msg,
            runtimeMs: 0,
            exitCode: compiled.exitCode,
            timedOut: compiled.timedOut,
          })),
        };
      }
      execCmd = "java";
      execArgs = ["-cp", workDir, "Main"];
    } else if (language === "kotlin") {
      const srcFile = path.join(workDir, "Main.kt");
      const jarFile = path.join(workDir, "Main.jar");
      fs.writeFileSync(srcFile, code, "utf8");
      const compiled = await runProcess(
        cmdName,
        [srcFile, "-include-runtime", "-d", jarFile],
        { cwd: workDir, timeoutMs: COMPILE_TIMEOUT_MS }
      );
      compileMs = compiled.runtimeMs;
      if (compiled.timedOut || compiled.exitCode !== 0) {
        const msg =
          sanitizePaths(compiled.stderr || compiled.stdout, workDir) ||
          "Kotlin compilation failed.";
        return {
          backend: "local",
          backendLabel: "Local kotlinc",
          compileMs,
          compileError: msg,
          runs: inputs.map((tc) => ({
            id: tc.id,
            stdout: "",
            stderr: "",
            compileError: msg,
            runtimeMs: 0,
            exitCode: compiled.exitCode,
            timedOut: compiled.timedOut,
          })),
        };
      }
      execCmd = "java";
      execArgs = ["-jar", jarFile];
    } else if (language === "haskell") {
      const srcFile = path.join(workDir, "main.hs");
      const binFile = path.join(workDir, "main");
      fs.writeFileSync(srcFile, code, "utf8");
      const compiled = await runProcess(cmdName, ["-O", srcFile, "-o", binFile], {
        cwd: workDir,
        timeoutMs: COMPILE_TIMEOUT_MS,
      });
      compileMs = compiled.runtimeMs;
      if (compiled.timedOut || compiled.exitCode !== 0) {
        const msg =
          sanitizePaths(compiled.stderr || compiled.stdout, workDir) ||
          "Haskell compilation failed.";
        return {
          backend: "local",
          backendLabel: "Local ghc",
          compileMs,
          compileError: msg,
          runs: inputs.map((tc) => ({
            id: tc.id,
            stdout: "",
            stderr: "",
            compileError: msg,
            runtimeMs: 0,
            exitCode: compiled.exitCode,
            timedOut: compiled.timedOut,
          })),
        };
      }
      execCmd = binFile;
      execArgs = [];
    }

    const runs: SingleRunOutput[] = [];
    for (const tc of inputs) {
      const res = await runProcess(execCmd, execArgs, {
        cwd: workDir,
        stdin: tc.stdin,
        timeoutMs: RUN_TIMEOUT_MS,
      });
      const timeoutMsg = res.timedOut
        ? `Time Limit Exceeded (${(RUN_TIMEOUT_MS / 1000).toFixed(1)}s)`
        : "";
      const cleanErr = sanitizePaths(res.stderr, workDir);
      const errOut = [timeoutMsg, cleanErr].filter(Boolean).join("\n");

      runs.push({
        id: tc.id,
        stdout: res.stdout,
        stderr:
          errOut ||
          (res.exitCode && res.exitCode !== 0
            ? `Process exited with code ${res.exitCode}`
            : ""),
        compileError: "",
        runtimeMs: res.runtimeMs,
        exitCode: res.exitCode,
        timedOut: res.timedOut,
      });
    }

    return {
      backend: "local",
      backendLabel: `Local (${cmdName})`,
      compileMs,
      compileError: "",
      runs,
    };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

async function executeWithPiston(
  url: string,
  language: SupportedLanguage,
  code: string,
  inputs: ExecutionInputCase[]
): Promise<BatchExecutionResult> {
  const spec = LANGUAGE_BY_ID.get(language);
  if (!spec) throw new Error(`Unsupported language: ${language}`);

  const runs: SingleRunOutput[] = [];
  for (const tc of inputs) {
    const started = Date.now();
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: spec.piston.language,
        version: spec.piston.version,
        files: [{ name: spec.piston.filename, content: code }],
        stdin: tc.stdin,
      }),
    });

    if (!res.ok) {
      throw new Error(`Piston API responded with status ${res.status}`);
    }

    const data = (await res.json()) as {
      compile?: { stderr?: string; stdout?: string; code?: number };
      run?: { stderr?: string; stdout?: string; code?: number };
    };

    runs.push({
      id: tc.id,
      stdout: data.run?.stdout || "",
      stderr: data.run?.stderr || "",
      compileError: data.compile?.stderr || "",
      runtimeMs: Date.now() - started,
      exitCode: data.run?.code ?? 0,
      timedOut: false,
    });
  }

  return {
    backend: "piston",
    backendLabel: "Piston Cloud",
    compileMs: 0,
    compileError: runs[0]?.compileError ?? "",
    runs,
  };
}

const PUBLIC_JUDGE0_URL = "https://ce.judge0.com";

function toBase64(text: string): string {
  return Buffer.from(text, "utf8").toString("base64");
}

function fromBase64(b64: string | null | undefined): string {
  if (!b64) return "";
  try {
    return Buffer.from(b64, "base64").toString("utf8");
  } catch {
    return b64;
  }
}

async function executeWithJudge0(
  baseUrl: string,
  language: SupportedLanguage,
  code: string,
  inputs: ExecutionInputCase[],
  backendLabel = "Judge0 Cloud"
): Promise<BatchExecutionResult> {
  const spec = LANGUAGE_BY_ID.get(language);
  if (!spec) throw new Error(`Unsupported language: ${language}`);

  // Judge0 CE runs Python 3.8.1: ensure future annotations for `list[int]` / `Node | None`
  const safeCode =
    language === "python" && !/^\s*from\s+__future__\s+import\b/m.test(code)
      ? `from __future__ import annotations\n${code}`
      : code;

  const apiKey = process.env.JUDGE0_API_KEY;
  const apiHost = process.env.JUDGE0_API_HOST;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) headers["X-RapidAPI-Key"] = apiKey;
  if (apiHost) headers["X-RapidAPI-Host"] = apiHost;

  const endpoint = `${baseUrl.replace(/\/$/, "")}/submissions?base64_encoded=true&wait=true`;
  const encodedCode = toBase64(safeCode);

  const runs: SingleRunOutput[] = await Promise.all(
    inputs.map(async (tc): Promise<SingleRunOutput> => {
      const started = Date.now();
      const bodyPayload = JSON.stringify({
        source_code: encodedCode,
        language_id: spec.judge0Id,
        stdin: toBase64(tc.stdin),
      });

      let res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: bodyPayload,
      });

      if (res.status >= 502 && res.status <= 504) {
        await new Promise((r) => setTimeout(r, 400));
        res = await fetch(endpoint, {
          method: "POST",
          headers,
          body: bodyPayload,
        });
      }

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(
          `Judge0 API responded with status ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ""}`
        );
      }

      const data = (await res.json()) as {
        stdout?: string | null;
        stderr?: string | null;
        compile_output?: string | null;
        message?: string | null;
        time?: string | null;
        status?: { id?: number; description?: string };
      };

      const statusId = data.status?.id ?? 3;
      const timedOut = statusId === 5;
      const compileError = fromBase64(data.compile_output);
      const decodedStderr = fromBase64(data.stderr);
      const extraMsg = fromBase64(data.message);
      const stderr = timedOut
        ? `${decodedStderr ? decodedStderr + "\n" : ""}Time Limit Exceeded`
        : decodedStderr || (statusId >= 7 && extraMsg ? extraMsg : "");

      return {
        id: tc.id,
        stdout: fromBase64(data.stdout),
        stderr,
        compileError,
        runtimeMs: data.time
          ? Math.max(1, Math.round(Number(data.time) * 1000))
          : Date.now() - started,
        exitCode: statusId === 3 ? 0 : 1,
        timedOut,
      };
    })
  );

  return {
    backend: "judge0",
    backendLabel,
    compileMs: 0,
    compileError: runs[0]?.compileError ?? "",
    runs,
  };
}

export async function executeCodeBatch(params: {
  language: SupportedLanguage;
  code: string;
  inputs: ExecutionInputCase[];
  providerPreference?: "auto" | "piston" | "judge0";
}): Promise<BatchExecutionResult> {
  const { language, code, inputs, providerPreference = "auto" } = params;
  const pistonUrl = process.env.PISTON_API_URL?.trim();
  const judge0Url = process.env.JUDGE0_API_URL?.trim();

  if (providerPreference === "judge0") {
    return executeWithJudge0(
      judge0Url || PUBLIC_JUDGE0_URL,
      language,
      code,
      inputs,
      judge0Url ? "Judge0 Cloud" : "Judge0 CE Free Cloud"
    );
  }
  if (providerPreference === "piston" && pistonUrl) {
    return executeWithPiston(pistonUrl, language, code, inputs);
  }

  const localCmds = await detectLocalCommands();
  const localMatch = localCmds[language];
  if (localMatch) {
    return executeLocally(language, localMatch.cmd, code, inputs);
  }

  if (judge0Url) {
    return executeWithJudge0(judge0Url, language, code, inputs, "Judge0 Cloud");
  }
  if (pistonUrl) {
    return executeWithPiston(pistonUrl, language, code, inputs);
  }

  // Automatic zero-config free cloud runner on serverless hosts (Vercel Hobby, etc.)
  return executeWithJudge0(
    PUBLIC_JUDGE0_URL,
    language,
    code,
    inputs,
    "Judge0 CE Cloud"
  );
}

export { normalizeOutput, outputsMatch } from "./compare";
