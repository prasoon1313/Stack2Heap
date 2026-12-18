import { NextResponse } from "next/server";
import { z } from "zod";
import { getProblemBySlug } from "@/features/problems/loader";
import { SupportedLanguageSchema } from "@/features/problems/languages";
import { outputsMatch, normalizeOutput } from "@/lib/runner/compare";
import { prepareProblemExecutionCode } from "@/lib/runner/codeHarness";
import {
  executeCodeBatch,
  getRuntimeCapabilities,
} from "@/lib/runner/executeEngine";

const ExecuteRequestSchema = z.object({
  problemSlug: z.string().optional(),
  language: SupportedLanguageSchema,
  code: z.string().min(1).max(60000),
  mode: z.enum(["run", "submit", "custom"]),
  customInput: z.string().max(100000).optional(),
  expectedOutput: z.string().max(50000).optional(),
  providerPreference: z.enum(["auto", "local", "piston", "judge0"]).optional(),
  provider: z.enum(["auto", "local", "piston", "judge0"]).optional(),
  customProblem: z
    .object({
      testCases: z.array(
        z.object({
          id: z.string(),
          input: z.string(),
          expectedOutput: z.string(),
          isSample: z.boolean(),
        })
      ),
    })
    .optional(),
});

export async function GET() {
  const capabilities = await getRuntimeCapabilities();
  return NextResponse.json({
    ...capabilities,
    providers: {
      local: capabilities.runtimes.some((r) => r.localAvailable),
      browserJs: true,
      piston: capabilities.pistonConfigured,
      judge0: capabilities.judge0Configured,
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ExecuteRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid execution payload." },
        { status: 400 }
      );
    }

    const {
      problemSlug,
      language,
      code,
      mode,
      customInput = "",
      expectedOutput,
      providerPreference,
      provider,
      customProblem,
    } = parsed.data;

    const rawPref = providerPreference ?? provider ?? "auto";
    const normalizedPref: "auto" | "piston" | "judge0" =
      rawPref === "local" ? "auto" : rawPref;

    if (mode === "custom") {
      const problemForCustom = problemSlug
        ? getProblemBySlug(problemSlug) ?? undefined
        : undefined;
      const runnableCustomCode = prepareProblemExecutionCode({
        problem: problemForCustom,
        language,
        code,
      });

      const batch = await executeCodeBatch({
        language,
        code: runnableCustomCode,
        inputs: [{ id: "custom", stdin: customInput }],
        providerPreference: normalizedPref,
      });

      const run = batch.runs[0];
      const actual = normalizeOutput(run?.stdout ?? "");
      const hasExpected =
        typeof expectedOutput === "string" && expectedOutput.trim().length > 0;
      const matched =
        hasExpected && !batch.compileError && !run?.stderr && !run?.timedOut
          ? outputsMatch(run?.stdout ?? "", expectedOutput!)
          : null;

      const status = batch.compileError
        ? "CE"
        : run?.timedOut
        ? "TLE"
        : run?.exitCode !== 0 && run?.exitCode !== null
        ? "RE"
        : "OK";

      return NextResponse.json({
        mode: "custom",
        backend: batch.backendLabel,
        backendLabel: batch.backendLabel,
        status,
        compileMs: batch.compileMs,
        compileError: batch.compileError || "",
        stdout: run?.stdout ?? "",
        stderr: run?.stderr ?? "",
        runtimeMs: run?.runtimeMs ?? 0,
        exitCode: run?.exitCode ?? 0,
        timedOut: Boolean(run?.timedOut),
        actualOutput: actual,
        matched,
      });
    }

    if (!problemSlug) {
      return NextResponse.json(
        { error: "Problem slug is required for run/submit mode." },
        { status: 400 }
      );
    }

    const problem = getProblemBySlug(problemSlug);
    const testCases = problem?.testCases ?? customProblem?.testCases;

    if (!testCases || testCases.length === 0) {
      return NextResponse.json(
        { error: "Problem test cases not found." },
        { status: 404 }
      );
    }

    const selectedTests =
      mode === "run" ? testCases.filter((t) => t.isSample) : testCases;
    const casesToRun = selectedTests.length > 0 ? selectedTests : testCases;

    const runnableCode = prepareProblemExecutionCode({
      problem: problem ?? undefined,
      language,
      code,
    });

    const batch = await executeCodeBatch({
      language,
      code: runnableCode,
      inputs: casesToRun.map((tc) => ({ id: tc.id, stdin: tc.input })),
      providerPreference: normalizedPref,
    });

    const results = casesToRun.map((tc, idx) => {
      const exec = batch.runs[idx];
      const compileErr = batch.compileError || exec?.compileError || "";
      const runtimeErr =
        exec?.stderr ||
        (exec?.timedOut ? `Time Limit Exceeded (${exec.runtimeMs} ms)` : "");
      const actual = normalizeOutput(exec?.stdout ?? "");
      const expected = normalizeOutput(tc.expectedOutput);
      const passed =
        !compileErr &&
        !runtimeErr &&
        !exec?.timedOut &&
        outputsMatch(exec?.stdout ?? "", tc.expectedOutput);

      return {
        id: tc.id,
        isSample: tc.isSample,
        input: tc.isSample ? tc.input : "Hidden test case",
        expectedOutput: tc.isSample
          ? expected
          : passed
          ? "Matched"
          : "Mismatch",
        actualOutput: compileErr
          ? compileErr
          : runtimeErr
          ? runtimeErr
          : actual,
        stderr: exec?.stderr ?? "",
        passed,
        runtimeMs: exec?.runtimeMs ?? 0,
        timedOut: Boolean(exec?.timedOut),
        error: compileErr || runtimeErr || null,
      };
    });

    const allPassed = results.length > 0 && results.every((r) => r.passed);
    const anyTimeout = results.some((r) => r.timedOut);
    const anyError = results.some((r) => Boolean(r.error));
    const status = batch.compileError
      ? "CE"
      : allPassed
      ? "AC"
      : anyTimeout
      ? "TLE"
      : anyError
      ? "RE"
      : "WA";

    return NextResponse.json({
      mode,
      backend: batch.backendLabel,
      backendLabel: batch.backendLabel,
      status,
      compileMs: batch.compileMs,
      compileError: batch.compileError || "",
      allPassed,
      results,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error executing code.";
    const isUnavailable = /not installed locally|No runtime is available/i.test(
      message
    );
    return NextResponse.json(
      { error: message, runtimeUnavailable: isUnavailable },
      { status: isUnavailable ? 422 : 500 }
    );
  }
}
