"use client";

import Link from "next/link";
import { ArrowRight, Check, PlayCircle } from "lucide-react";
import type { Problem } from "@/features/problems/types";
import { useProgressStore } from "@/lib/stores/progressStore";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function ProblemCard({ problem }: { problem: Problem }) {
  const solvedMap = useProgressStore((s) => s.solvedProblems);
  const toggleProblemSolved = useProgressStore((s) => s.toggleProblemSolved);
  const solved = Boolean(solvedMap[problem.id]);

  const diffVariant =
    problem.difficulty === "Easy"
      ? "success"
      : problem.difficulty === "Medium"
      ? "warning"
      : "danger";

  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-3 rounded-2xl border bg-card p-4 transition-all hover:border-violet-500/40 sm:flex-row sm:items-center",
        solved ? "border-emerald-500/35 bg-emerald-500/[0.03]" : "border-border"
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={solved}
          aria-label={`Mark ${problem.title} as ${solved ? "unsolved" : "solved"}`}
          onClick={() => toggleProblemSolved(problem.id)}
          className={cn(
            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
            solved
              ? "border-emerald-500 bg-emerald-500 text-white"
              : "border-border bg-background hover:border-violet-400"
          )}
        >
          {solved && <Check className="h-3.5 w-3.5" />}
        </button>

        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/problems/${problem.slug}`}
              className="text-sm font-semibold text-foreground hover:text-cyan-400"
            >
              {problem.title}
            </Link>
            <Badge variant={diffVariant}>{problem.difficulty}</Badge>
            <Badge variant="secondary">{problem.pattern}</Badge>
          </div>
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {problem.description}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 pl-8 sm:pl-0">
        {problem.relatedVisualizer && (
          <Link
            href={`/visualizers/${problem.relatedVisualizer}`}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/40 px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            title="View related visualizer"
          >
            <PlayCircle className="h-3.5 w-3.5 text-cyan-400" />
            Visualize
          </Link>
        )}
        <Link
          href={`/problems/${problem.slug}`}
          className="inline-flex items-center gap-1 rounded-xl bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-400 hover:bg-violet-500/25"
        >
          Solve
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
