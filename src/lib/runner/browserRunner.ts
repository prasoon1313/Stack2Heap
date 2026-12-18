export interface BrowserExecResult {
  stdout: string;
  stderr: string;
  compileError: string;
  runtimeMs: number;
  timedOut: boolean;
}

/**
 * Lightweight browser-only fallback sanitizer when offline without the /api/execute server.
 */
function stripBasicTsAnnotations(src: string): string {
  const needsFsShim = /\bimport\b[\s\S]*?\bfrom\s+["'](?:node:)?fs["']/.test(src);
  const stripped = src
    .replace(/^\s*import\s+[^;]+;\s*$/gm, "")
    .replace(/^\s*declare\s+[^;]+;\s*$/gm, "")
    .replace(/\binterface\s+\w+\s*\{[^}]*\}/g, "")
    .replace(/\btype\s+\w+\s*=\s*[^;]+;/g, "")
    .replace(/(\w+)\s*:\s*(?:number|string|boolean|any|unknown|void|never|object|Record<[^>]+>|Array<[^>]+>|\w+(?:\[\])+)(?=\s*[,)=;])/g, "$1")
    .replace(/\)\s*:\s*(?:number|string|boolean|any|unknown|void|never|\w+(?:\[\])+)\s*(?=\{|=>)/g, ") ")
    .replace(/\s+as\s+\w+(?:\[\])?/g, "");
  return needsFsShim ? `const fs = require("fs");\n${stripped}` : stripped;
}

/**
 * Normalizes JS/TS execution output and handles Node-style CommonJS `require("fs").readFileSync(0)`
 * inside an isolated browser Web Worker with a hard timeout against infinite loops.
 */
export async function runJsOrTsInBrowserWorker(
  language: "javascript" | "typescript",
  sourceCode: string,
  stdin: string,
  timeoutMs = 3000
): Promise<BrowserExecResult> {
  const jsCode =
    language === "typescript" ? stripBasicTsAnnotations(sourceCode) : sourceCode;

  // Strip CommonJS `import ... from "fs"` if any remained
  const workerScript = `
    self.onmessage = function(ev) {
      const { code, stdin } = ev.data;
      const out = [];
      const errOut = [];
      const formatArg = (v) => {
        if (typeof v === "string") return v;
        try { return JSON.stringify(v); } catch { return String(v); }
      };
      const console = {
        log: (...args) => out.push(args.map(formatArg).join(" ")),
        info: (...args) => out.push(args.map(formatArg).join(" ")),
        warn: (...args) => errOut.push(args.map(formatArg).join(" ")),
        error: (...args) => errOut.push(args.map(formatArg).join(" ")),
      };
      const require = (mod) => {
        if (mod === "fs" || mod === "node:fs") {
          return {
            readFileSync: (fd) => {
              if (fd === 0 || fd === "/dev/stdin") return String(stdin ?? "");
              throw new Error("Filesystem reads outside stdin are disabled in sandbox.");
            },
          };
        }
        throw new Error("Module '" + mod + "' is not available in browser sandbox.");
      };
      const module = { exports: {} };
      const exports = module.exports;
      const process = {
        stdin: { fd: 0 },
        argv: ["node", "main.js"],
        exit: () => {},
      };
      const t0 = performance.now();
      try {
        const fn = new Function("console", "require", "module", "exports", "process", code);
        fn(console, require, module, exports, process);
        self.postMessage({
          stdout: out.join("\\n"),
          stderr: errOut.join("\\n"),
          runtimeMs: Math.max(1, Math.round(performance.now() - t0)),
        });
      } catch (e) {
        self.postMessage({
          stdout: out.join("\\n"),
          stderr: (e && e.stack ? e.stack : String(e)),
          runtimeMs: Math.max(1, Math.round(performance.now() - t0)),
        });
      }
    };
  `;

  return new Promise<BrowserExecResult>((resolve) => {
    const blob = new Blob([workerScript], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    const started = performance.now();
    let settled = false;

    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        stdout: "",
        stderr: `Time Limit Exceeded (${(timeoutMs / 1000).toFixed(1)}s)`,
        compileError: "",
        runtimeMs: timeoutMs,
        timedOut: true,
      });
    }, timeoutMs);

    worker.onmessage = (ev) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      const payload = ev.data as {
        stdout?: string;
        stderr?: string;
        runtimeMs?: number;
      };
      resolve({
        stdout: payload.stdout ?? "",
        stderr: payload.stderr ?? "",
        compileError: "",
        runtimeMs:
          payload.runtimeMs ?? Math.max(1, Math.round(performance.now() - started)),
        timedOut: false,
      });
    };

    worker.onerror = (err) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve({
        stdout: "",
        stderr: err.message || "Browser worker runtime error.",
        compileError: "",
        runtimeMs: Math.max(1, Math.round(performance.now() - started)),
        timedOut: false,
      });
    };

    worker.postMessage({ code: jsCode, stdin });
  });
}

/**
 * Runs Python 3 inside an isolated Pyodide WebAssembly Worker when server cloud runners
 * are unavailable or rate-limited on free hosting.
 */
export async function runPythonInPyodide(
  sourceCode: string,
  stdin: string,
  timeoutMs = 15000
): Promise<BrowserExecResult> {
  const workerScript = `
    importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.4/full/pyodide.js");
    let pyodideReady = null;
    async function getPy() {
      if (!pyodideReady) {
        pyodideReady = loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.4/full/" });
      }
      return pyodideReady;
    }
    self.onmessage = async (ev) => {
      const { code, stdin } = ev.data;
      try {
        const pyodide = await getPy();
        pyodide.globals.set("__s2h_user_code", code);
        pyodide.globals.set("__s2h_user_stdin", String(stdin ?? ""));
        const t0 = performance.now();
        const resultJson = await pyodide.runPythonAsync(\`
import sys, io, json, traceback
_old_in, _old_out, _old_err = sys.stdin, sys.stdout, sys.stderr
_out, _err = io.StringIO(), io.StringIO()
sys.stdin = io.StringIO(__s2h_user_stdin)
sys.stdout = _out
sys.stderr = _err
try:
    _ns = {"__name__": "__main__"}
    exec(compile(__s2h_user_code, "main.py", "exec"), _ns)
except SystemExit:
    pass
except Exception:
    traceback.print_exc(file=_err)
finally:
    sys.stdin, sys.stdout, sys.stderr = _old_in, _old_out, _old_err
json.dumps({"stdout": _out.getvalue(), "stderr": _err.getvalue()})
\`);
        const parsed = JSON.parse(resultJson);
        self.postMessage({
          stdout: parsed.stdout || "",
          stderr: parsed.stderr || "",
          runtimeMs: Math.max(1, Math.round(performance.now() - t0)),
        });
      } catch (e) {
        self.postMessage({
          stdout: "",
          stderr: e && e.message ? e.message : String(e),
          runtimeMs: 1,
        });
      }
    };
  `;

  return new Promise<BrowserExecResult>((resolve) => {
    const blob = new Blob([workerScript], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    const started = performance.now();
    let settled = false;

    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        stdout: "",
        stderr: `Python WebAssembly timed out after ${(timeoutMs / 1000).toFixed(1)}s`,
        compileError: "",
        runtimeMs: timeoutMs,
        timedOut: true,
      });
    }, timeoutMs);

    worker.onmessage = (ev) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      const payload = ev.data as {
        stdout?: string;
        stderr?: string;
        runtimeMs?: number;
      };
      resolve({
        stdout: payload.stdout ?? "",
        stderr: payload.stderr ?? "",
        compileError: "",
        runtimeMs:
          payload.runtimeMs ?? Math.max(1, Math.round(performance.now() - started)),
        timedOut: false,
      });
    };

    worker.onerror = (err) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve({
        stdout: "",
        stderr: err.message || "Python browser runner failed.",
        compileError: "",
        runtimeMs: Math.max(1, Math.round(performance.now() - started)),
        timedOut: false,
      });
    };

    worker.postMessage({ code: sourceCode, stdin });
  });
}
