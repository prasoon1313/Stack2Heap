"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Code2 } from "lucide-react";
import type { ArrayDataState } from "../engine/types";
import { getArrayAlgorithm } from "../algorithms/registry";
import { collectSteps } from "../engine/runner";
import { useVisualizerStore } from "../engine/store";
import { useVisualizerPlayback } from "../engine/usePlayback";
import { useProgressStore } from "@/lib/stores/progressStore";
import { useSettingsStore } from "@/lib/stores/settingsStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArraySvg } from "./ArraySvg";
import { ExplanationPanel } from "./ExplanationPanel";
import { InputControls } from "./InputControls";
import { PseudocodePanel } from "./PseudocodePanel";
import { StateLegend } from "./StateLegend";
import { VisualizerPlayer } from "./VisualizerPlayer";

interface VisualizerWorkspaceProps {
  slug: string;
  embedded?: boolean;
}

export function VisualizerWorkspace({
  slug,
  embedded = false,
}: VisualizerWorkspaceProps) {
  const algorithm = getArrayAlgorithm(slug);
  const [values, setValues] = React.useState<number[]>(
    algorithm?.defaultInput ?? [42, 18, 75, 29, 64]
  );
  const simpleMode = useSettingsStore((s) => s.settings.simpleMode);
  const defaultSpeed = useSettingsStore((s) => s.settings.defaultSpeed);
  const [showDetails, setShowDetails] = React.useState(false);

  const steps = useVisualizerStore((s) => s.steps);
  const currentIndex = useVisualizerStore((s) => s.currentIndex);
  const loadSteps = useVisualizerStore((s) => s.loadSteps);
  const setSpeed = useVisualizerStore((s) => s.setSpeed);

  const markVisualizerExplored = useProgressStore(
    (s) => s.markVisualizerExplored
  );
  const recordVisit = useProgressStore((s) => s.recordVisit);

  useVisualizerPlayback();

  React.useEffect(() => {
    setSpeed(defaultSpeed);
  }, [defaultSpeed, setSpeed]);

  React.useEffect(() => {
    if (!algorithm) return;
    const generated = collectSteps(algorithm.generate(values));
    loadSteps(generated, true);
  }, [algorithm, values, loadSteps]);

  React.useEffect(() => {
    if (!algorithm) return;
    markVisualizerExplored(algorithm.slug);
    recordVisit({
      kind: "visualizer",
      slug: algorithm.slug,
      title: algorithm.title,
      href: `/visualizers/${algorithm.slug}`,
    });
  }, [algorithm, markVisualizerExplored, recordVisit]);

  if (!algorithm) return null;

  const currentStep = steps[currentIndex];
  const dataState =
    (currentStep?.dataState as ArrayDataState | undefined) ?? {
      kind: "array",
      items: values.map((v, idx) => ({
        id: `init-${idx}`,
        value: v,
        state: "default",
      })),
    };

  const detailsVisible = !simpleMode || showDetails;

  return (
    <div
      className={
        embedded
          ? "space-y-5"
          : "mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
      }
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">Phase {algorithm.phase}</Badge>
            <Badge variant="cyan">{algorithm.category}</Badge>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{algorithm.title}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {algorithm.description}
          </p>
        </div>

        <StateLegend states={["default", "comparing", "swapping", "sorted"]} />
      </div>

      {/* Input Controls */}
      <InputControls values={values} onApplyValues={setValues} />

      {/* 3-Panel Layout: (a) Main SVG Canvas, (b) Pseudocode, (c) Explanation + Counters */}
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        {/* Left Column: Main SVG Canvas + Player */}
        <div className="flex flex-col gap-4">
          <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-border bg-card p-4 shadow-sm">
            <ArraySvg dataState={dataState} />
          </div>

          <VisualizerPlayer />
        </div>

        {/* Right Column: Pseudocode + Explanation + Live Counters */}
        <div className="flex flex-col gap-4">
          <div className="min-h-[290px] flex-1">
            <PseudocodePanel
              lines={algorithm.pseudocode}
              highlightedLine={currentStep?.highlightedPseudocodeLine ?? 1}
            />
          </div>

          <ExplanationPanel
            explanation={currentStep?.explanation ?? ""}
            counters={
              currentStep?.complexityCounters ?? {
                comparisons: 0,
                swaps: 0,
                operations: 0,
              }
            }
            stepIndex={currentIndex}
            totalSteps={steps.length}
          />
        </div>
      </div>

      {/* Complexity Table, When to Use, and Related Links */}
      {simpleMode && !embedded && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowDetails((prev) => !prev)}
          >
            {showDetails
              ? "Hide Complexity & Study Notes"
              : "Show Complexity, When to Use & Related Practice"}
          </Button>
        </div>
      )}

      {detailsVisible && !embedded && (
        <div className="grid gap-5 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Time & Space Complexity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between border-b border-border/60 py-1.5">
                <span className="text-muted-foreground">Best Case</span>
                <span className="font-mono font-semibold text-emerald-400">
                  {algorithm.timeComplexity.best}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/60 py-1.5">
                <span className="text-muted-foreground">Average Case</span>
                <span className="font-mono font-semibold text-amber-400">
                  {algorithm.timeComplexity.average}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/60 py-1.5">
                <span className="text-muted-foreground">Worst Case</span>
                <span className="font-mono font-semibold text-rose-400">
                  {algorithm.timeComplexity.worst}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-muted-foreground">Auxiliary Space</span>
                <span className="font-mono font-semibold text-cyan-400">
                  {algorithm.spaceComplexity}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">When to Use It</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {algorithm.whenToUse.map((note) => (
                  <li key={note} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Keep Learning</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              {algorithm.relatedLesson && (
                <Link
                  href={`/lessons/${algorithm.relatedLesson.slug}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 transition-colors hover:border-violet-500/40"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <BookOpen className="h-4 w-4 text-emerald-400" />
                    {algorithm.relatedLesson.title}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              )}
              {algorithm.relatedProblems?.map((prob) => (
                <Link
                  key={prob.slug}
                  href={`/problems/${prob.slug}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 transition-colors hover:border-cyan-500/40"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <Code2 className="h-4 w-4 text-cyan-400" />
                    {prob.title}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
