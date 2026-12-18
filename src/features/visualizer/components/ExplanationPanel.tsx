"use client";

import type { ComplexityCounters } from "../engine/types";

interface ExplanationPanelProps {
  explanation: string;
  counters: ComplexityCounters;
  stepIndex: number;
  totalSteps: number;
}

export function ExplanationPanel({
  explanation,
  counters,
  stepIndex,
  totalSteps,
}: ExplanationPanelProps) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Step Explanation
          </h2>
          <span className="font-mono text-xs text-muted-foreground">
            Step{" "}
            <span className="font-semibold text-foreground">
              {totalSteps === 0 ? 0 : stepIndex + 1}
            </span>{" "}
            / {totalSteps}
          </span>
        </div>

        <p
          aria-live="polite"
          className="min-h-[3.25rem] text-sm leading-relaxed text-foreground"
        >
          {explanation || "Ready to begin visualization."}
        </p>
      </div>

      {/* Live Complexity Counters */}
      <div className="grid grid-cols-3 gap-2 border-t border-border/80 pt-3">
        <div className="rounded-xl bg-muted/50 px-3 py-2">
          <div className="text-[11px] text-muted-foreground">Comparisons</div>
          <div className="font-mono text-base font-bold text-sky-500 dark:text-sky-400">
            {counters.comparisons}
          </div>
        </div>
        <div className="rounded-xl bg-muted/50 px-3 py-2">
          <div className="text-[11px] text-muted-foreground">Swaps</div>
          <div className="font-mono text-base font-bold text-amber-500 dark:text-amber-400">
            {counters.swaps}
          </div>
        </div>
        <div className="rounded-xl bg-muted/50 px-3 py-2">
          <div className="text-[11px] text-muted-foreground">Operations</div>
          <div className="font-mono text-base font-bold text-violet-500 dark:text-violet-400">
            {counters.operations}
          </div>
        </div>
      </div>
    </div>
  );
}
