"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Pause,
  Play,
  RotateCcw,
  StepBack,
  StepForward,
} from "lucide-react";
import {
  getArrayAlgorithm,
  getInteractiveVisualizer,
} from "@/features/visualizer/algorithms/registry";
import { collectSteps } from "@/features/visualizer/engine/runner";
import type {
  ArrayDataState,
  GraphDataState,
  HashTableDataState,
  LinearDataState,
  MemoryDataState,
  TreeDataState,
} from "@/features/visualizer/engine/types";
import { ArraySvg } from "@/features/visualizer/components/ArraySvg";
import { LinearSvg } from "@/features/visualizer/components/LinearSvg";
import { HashTableSvg } from "@/features/visualizer/components/HashTableSvg";
import { TreeSvg } from "@/features/visualizer/components/TreeSvg";
import { GraphSvg } from "@/features/visualizer/components/GraphSvg";
import { MemorySvg } from "@/features/visualizer/components/MemorySvg";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/**
 * Self-contained inline visualizer embed for MDX lessons (<Visualizer algo="bubble-sort" />).
 */
export function MdxVisualizer({ algo }: { algo: string }) {
  const arrayAlgo = getArrayAlgorithm(algo);
  const interactiveAlgo = getInteractiveVisualizer(algo);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);

  const steps = React.useMemo(() => {
    if (arrayAlgo) {
      return collectSteps(arrayAlgo.generate(arrayAlgo.defaultInput.slice(0, 6)));
    }
    if (interactiveAlgo) {
      const init = interactiveAlgo.createInitialContext();
      const res = interactiveAlgo.executeOperation(init, "init", {});
      function* gen() {
        for (const s of res.steps) yield s;
      }
      return collectSteps(gen());
    }
    return [];
  }, [arrayAlgo, interactiveAlgo]);

  React.useEffect(() => {
    if (!playing || steps.length <= 1) return;
    const id = setTimeout(() => {
      setStepIndex((prev) => {
        if (prev >= steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 600);
    return () => clearTimeout(id);
  }, [playing, stepIndex, steps.length]);

  const title = arrayAlgo?.title ?? interactiveAlgo?.title;
  if (!title || steps.length === 0) {
    return (
      <div className="my-6 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
        Visualizer <code className="font-mono">{algo}</code> not found.
      </div>
    );
  }

  const currentStep = steps[stepIndex];
  const ds = currentStep.dataState;

  return (
    <div className="my-6 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2">
          <Badge variant="cyan">Live Embed</Badge>
          <span className="text-sm font-semibold">{title}</span>
        </div>
        <Link
          href={`/visualizers/${algo}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-violet-400 hover:underline"
        >
          Open Full Playground
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="p-4">
        {ds.kind === "array" && <ArraySvg dataState={ds as ArrayDataState} />}
        {ds.kind === "linear" && <LinearSvg dataState={ds as LinearDataState} />}
        {ds.kind === "hash-table" && <HashTableSvg dataState={ds as HashTableDataState} />}
        {ds.kind === "tree" && <TreeSvg dataState={ds as TreeDataState} />}
        {ds.kind === "graph" && <GraphSvg dataState={ds as GraphDataState} />}
        {ds.kind === "memory" && <MemorySvg dataState={ds as MemoryDataState} />}

        <p className="mt-3 rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground">
          {currentStep.explanation}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => {
                setPlaying(false);
                setStepIndex(0);
              }}
              aria-label="Reset embedded visualizer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => {
                setPlaying(false);
                setStepIndex((i) => Math.max(0, i - 1));
              }}
              disabled={stepIndex === 0}
              aria-label="Step back"
            >
              <StepBack className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (stepIndex >= steps.length - 1) setStepIndex(0);
                setPlaying((p) => !p);
              }}
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Play
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => {
                setPlaying(false);
                setStepIndex((i) => Math.min(steps.length - 1, i + 1));
              }}
              disabled={stepIndex >= steps.length - 1}
              aria-label="Step forward"
            >
              <StepForward className="h-3.5 w-3.5" />
            </Button>
          </div>

          <span className="font-mono text-xs text-muted-foreground">
            Step {stepIndex + 1} / {steps.length} •{" "}
            {currentStep.complexityCounters.comparisons} comps •{" "}
            {currentStep.complexityCounters.swaps} swaps
          </span>
        </div>
      </div>
    </div>
  );
}
