"use client";

import * as React from "react";
import { Pause, Play, RotateCcw, StepBack, StepForward, Trophy } from "lucide-react";
import { collectSteps } from "../engine/runner";
import type { ArrayDataState } from "../engine/types";
import { ARRAY_ALGORITHMS } from "../algorithms/registry";
import { ArraySvg } from "./ArraySvg";
import { InputControls } from "./InputControls";
import { StateLegend } from "./StateLegend";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const SORT_SLUGS = [
  "bubble-sort",
  "selection-sort",
  "insertion-sort",
  "merge-sort",
  "quick-sort",
  "heap-sort",
] as const;

export function CompareRaceWorkspace() {
  const [leftSlug, setLeftSlug] = React.useState<string>("bubble-sort");
  const [rightSlug, setRightSlug] = React.useState<string>("quick-sort");
  const [values, setValues] = React.useState<number[]>([
    54, 19, 82, 28, 67, 13, 45, 71, 33, 11,
  ]);
  const [tick, setTick] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [speed, setSpeed] = React.useState(1);

  const leftAlgo = ARRAY_ALGORITHMS[leftSlug];
  const rightAlgo = ARRAY_ALGORITHMS[rightSlug];

  const leftSteps = React.useMemo(
    () => (leftAlgo ? collectSteps(leftAlgo.generate(values)) : []),
    [leftAlgo, values]
  );
  const rightSteps = React.useMemo(
    () => (rightAlgo ? collectSteps(rightAlgo.generate(values)) : []),
    [rightAlgo, values]
  );

  const maxTicks = Math.max(leftSteps.length, rightSteps.length, 1) - 1;

  const handleValuesChange = (nextValues: number[]) => {
    setPlaying(false);
    setTick(0);
    setValues(nextValues);
  };

  const handleLeftChange = (slug: string) => {
    setPlaying(false);
    setTick(0);
    setLeftSlug(slug);
  };

  const handleRightChange = (slug: string) => {
    setPlaying(false);
    setTick(0);
    setRightSlug(slug);
  };

  React.useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      setTick((t) => {
        const next = Math.min(maxTicks, t + 1);
        if (next >= maxTicks) {
          setPlaying(false);
        }
        return next;
      });
    }, Math.max(70, Math.round(550 / speed)));
    return () => clearTimeout(timer);
  }, [playing, tick, maxTicks, speed]);

  const leftIdx = Math.min(tick, Math.max(0, leftSteps.length - 1));
  const rightIdx = Math.min(tick, Math.max(0, rightSteps.length - 1));
  const leftStep = leftSteps[leftIdx];
  const rightStep = rightSteps[rightIdx];

  const leftDone = leftSteps.length > 0 && tick >= leftSteps.length - 1;
  const rightDone = rightSteps.length > 0 && tick >= rightSteps.length - 1;

  const winner =
    leftSteps.length < rightSteps.length
      ? leftAlgo?.title
      : rightSteps.length < leftSteps.length
      ? rightAlgo?.title
      : "Tie";

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="default" className="mb-2">
            Phase A • Race Mode
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">
            Compare Sorting Algorithms Side-by-Side
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Run two algorithms simultaneously on the exact same input array and
            watch step counts, comparisons, and swaps diverge.
          </p>
        </div>
        <StateLegend states={["default", "comparing", "swapping", "pivot", "sorted"]} />
      </div>

      <InputControls values={values} onApplyValues={handleValuesChange} />

      {/* Synchronized Transport Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => {
              setPlaying(false);
              setTick(0);
            }}
            aria-label="Reset race"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => {
              setPlaying(false);
              setTick((t) => Math.max(0, t - 1));
            }}
            disabled={tick === 0}
            aria-label="Step back"
          >
            <StepBack className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            onClick={() => {
              if (tick >= maxTicks) setTick(0);
              setPlaying((p) => !p);
            }}
            className="min-w-[105px]"
          >
            {playing ? (
              <>
                <Pause className="h-4 w-4" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Race
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => {
              setPlaying(false);
              setTick((t) => Math.min(maxTicks, t + 1));
            }}
            disabled={tick >= maxTicks}
            aria-label="Step forward"
          >
            <StepForward className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-mono text-muted-foreground">
            Tick {tick + 1} / {maxTicks + 1}
          </span>
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="Race speed"
            className="rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs"
          >
            {[0.5, 1, 2, 4].map((s) => (
              <option key={s} value={s}>
                {s}x speed
              </option>
            ))}
          </select>
          {(leftDone || rightDone) && (
            <Badge variant="success">
              <Trophy className="h-3 w-3" />
              Fewer Steps: {winner}
            </Badge>
          )}
        </div>
      </div>

      {/* Dual Arena */}
      <div className="grid gap-5 lg:grid-cols-2">
        {[
          {
            slug: leftSlug,
            setSlug: handleLeftChange,
            algo: leftAlgo,
            step: leftStep,
            idx: leftIdx,
            total: leftSteps.length,
            done: leftDone,
            label: "Contender A",
          },
          {
            slug: rightSlug,
            setSlug: handleRightChange,
            algo: rightAlgo,
            step: rightStep,
            idx: rightIdx,
            total: rightSteps.length,
            done: rightDone,
            label: "Contender B",
          },
        ].map((side) => (
          <div
            key={side.label}
            className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                value={side.slug}
                onChange={(e) => side.setSlug(e.target.value)}
                aria-label={`Select algorithm for ${side.label}`}
                className="rounded-xl border border-border bg-background px-3 py-1.5 text-sm font-semibold"
              >
                {SORT_SLUGS.filter((s) => ARRAY_ALGORITHMS[s]).map((s) => (
                  <option key={s} value={s}>
                    {ARRAY_ALGORITHMS[s].title}
                  </option>
                ))}
              </select>

              <Badge variant={side.done ? "success" : "secondary"}>
                {side.done
                  ? `Finished (${side.total} steps)`
                  : `Step ${side.idx + 1}/${side.total}`}
              </Badge>
            </div>

            <div className="rounded-xl border border-border/70 bg-background/50 p-3">
              {side.step && (
                <ArraySvg dataState={side.step.dataState as ArrayDataState} />
              )}
            </div>

            <p className="min-h-[2.5rem] text-xs text-muted-foreground">
              {side.step?.explanation}
            </p>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-muted/40 px-3 py-2">
                <div className="text-[10px] text-muted-foreground">Comparisons</div>
                <div className="font-mono font-bold text-sky-400">
                  {side.step?.complexityCounters.comparisons ?? 0}
                </div>
              </div>
              <div className="rounded-xl bg-muted/40 px-3 py-2">
                <div className="text-[10px] text-muted-foreground">Swaps</div>
                <div className="font-mono font-bold text-amber-400">
                  {side.step?.complexityCounters.swaps ?? 0}
                </div>
              </div>
              <div className="rounded-xl bg-muted/40 px-3 py-2">
                <div className="text-[10px] text-muted-foreground">Total Steps</div>
                <div className="font-mono font-bold text-violet-400">
                  {side.total}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
