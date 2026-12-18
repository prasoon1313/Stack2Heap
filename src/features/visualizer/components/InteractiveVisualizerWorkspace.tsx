"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Code2 } from "lucide-react";
import { getInteractiveVisualizer } from "../algorithms/registry";
import type { OperationPayload } from "../engine/interactiveTypes";
import { collectSteps } from "../engine/runner";
import { useVisualizerStore } from "../engine/store";
import { useVisualizerPlayback } from "../engine/usePlayback";
import type {
  GraphDataState,
  HashTableDataState,
  LinearDataState,
  MemoryDataState,
  TreeDataState,
} from "../engine/types";
import type { GraphCtx } from "../algorithms/graphs/graphShared";
import { useProgressStore } from "@/lib/stores/progressStore";
import { useSettingsStore } from "@/lib/stores/settingsStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExplanationPanel } from "./ExplanationPanel";
import { GraphSvg } from "./GraphSvg";
import { HashTableSvg } from "./HashTableSvg";
import { LinearSvg } from "./LinearSvg";
import { MemorySvg } from "./MemorySvg";
import { OperationControls } from "./OperationControls";
import { PseudocodePanel } from "./PseudocodePanel";
import { StateLegend } from "./StateLegend";
import { TreeSvg } from "./TreeSvg";
import { VisualizerPlayer } from "./VisualizerPlayer";

export function InteractiveVisualizerWorkspace({
  slug,
  embedded = false,
}: {
  slug: string;
  embedded?: boolean;
}) {
  const definition = getInteractiveVisualizer(slug);
  const simpleMode = useSettingsStore((s) => s.settings.simpleMode);
  const defaultSpeed = useSettingsStore((s) => s.settings.defaultSpeed);
  const [showDetails, setShowDetails] = React.useState(false);

  const [ctx, setCtx] = React.useState<unknown>(() => {
    if (!definition) return null;
    const initCtx = definition.createInitialContext();
    return definition.executeOperation(initCtx, "init", {
      mode: definition.modes?.[0]?.id,
      presetId: definition.presets?.[0]?.id,
    }).nextContext;
  });
  const [activeMode, setActiveMode] = React.useState<string | undefined>(
    definition?.modes?.[0]?.id
  );
  const [activePreset, setActivePreset] = React.useState<string | undefined>(
    definition?.presets?.[0]?.id
  );

  const steps = useVisualizerStore((s) => s.steps);
  const currentIndex = useVisualizerStore((s) => s.currentIndex);
  const loadSteps = useVisualizerStore((s) => s.loadSteps);
  const setSpeed = useVisualizerStore((s) => s.setSpeed);
  const play = useVisualizerStore((s) => s.play);

  const markVisualizerExplored = useProgressStore(
    (s) => s.markVisualizerExplored
  );
  const recordVisit = useProgressStore((s) => s.recordVisit);

  useVisualizerPlayback();

  React.useEffect(() => {
    setSpeed(defaultSpeed);
  }, [defaultSpeed, setSpeed]);

  const runOp = React.useCallback(
    (opId: string, payload: OperationPayload, autoPlay = false) => {
      if (!definition) return;
      const result = definition.executeOperation(ctx, opId, {
        ...payload,
        mode: payload.mode ?? activeMode,
        presetId: payload.presetId ?? activePreset,
      });
      setCtx(result.nextContext);

      function* gen() {
        for (const s of result.steps) yield s;
      }
      const materialized = collectSteps(gen());
      loadSteps(materialized, true);
      if (autoPlay && materialized.length > 1) {
        setTimeout(() => play(), 40);
      }
    },
    [definition, ctx, activeMode, activePreset, loadSteps, play]
  );

  React.useEffect(() => {
    if (!definition) return;
    const initCtx = definition.createInitialContext();
    const res = definition.executeOperation(initCtx, "init", {
      mode: definition.modes?.[0]?.id,
      presetId: definition.presets?.[0]?.id,
    });
    function* gen() {
      for (const s of res.steps) yield s;
    }
    loadSteps(collectSteps(gen()), true);
  }, [definition, loadSteps]);

  React.useEffect(() => {
    if (!definition) return;
    markVisualizerExplored(definition.slug);
    recordVisit({
      kind: "visualizer",
      slug: definition.slug,
      title: definition.title,
      href: `/visualizers/${definition.slug}`,
    });
  }, [definition, markVisualizerExplored, recordVisit]);

  if (!definition) return null;

  const currentStep = steps[currentIndex];
  const dataState = currentStep?.dataState;

  const handleMoveGraphNode = (nodeId: string, x: number, y: number) => {
    setCtx((prev: unknown) => {
      if (!prev || typeof prev !== "object" || !("nodes" in prev)) return prev;
      const g = prev as GraphCtx;
      const updated: GraphCtx = {
        ...g,
        nodes: g.nodes.map((n) => (n.id === nodeId ? { ...n, x, y } : n)),
      };
      // Update current rendered step nodes cleanly so drag is smooth at 60fps
      useVisualizerStore.setState((state) => ({
        steps: state.steps.map((s) =>
          s.dataState.kind === "graph"
            ? {
                ...s,
                dataState: {
                  ...s.dataState,
                  nodes: s.dataState.nodes.map((n) =>
                    n.id === nodeId ? { ...n, x, y } : n
                  ),
                },
              }
            : s
        ),
      }));
      return updated;
    });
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
            <Badge variant="default">Phase {definition.phase}</Badge>
            <Badge variant="cyan">{definition.category}</Badge>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            {definition.title}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {definition.description}
          </p>
        </div>

        <StateLegend states={definition.legendStates} />
      </div>

      {/* Operation Box Controls */}
      <OperationControls
        definition={definition}
        activeMode={activeMode}
        activePreset={activePreset}
        onSelectMode={(mode) => {
          setActiveMode(mode);
          runOp("mode-change", { mode });
        }}
        onSelectPreset={(presetId) => {
          setActivePreset(presetId);
          runOp("preset", { presetId }, true);
        }}
        onRunOperation={(opId, payload) => runOp(opId, payload, true)}
        onResetState={() => {
          const fresh = definition.createInitialContext();
          setCtx(fresh);
          const res = definition.executeOperation(fresh, "init", {
            mode: activeMode,
            presetId: activePreset,
          });
          setCtx(res.nextContext);
          function* gen() {
            for (const s of res.steps) yield s;
          }
          loadSteps(collectSteps(gen()), true);
        }}
      />

      {/* 3-Panel Layout */}
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-4">
          <div className="flex min-h-[340px] items-center justify-center rounded-2xl border border-border bg-card p-4 shadow-sm">
            {dataState?.kind === "linear" && (
              <LinearSvg dataState={dataState as LinearDataState} />
            )}
            {dataState?.kind === "hash-table" && (
              <HashTableSvg dataState={dataState as HashTableDataState} />
            )}
            {dataState?.kind === "tree" && (
              <TreeSvg dataState={dataState as TreeDataState} />
            )}
            {dataState?.kind === "graph" && (
              <GraphSvg
                dataState={dataState as GraphDataState}
                onMoveNode={
                  definition.slug === "union-find"
                    ? undefined
                    : handleMoveGraphNode
                }
              />
            )}
            {dataState?.kind === "memory" && (
              <MemorySvg dataState={dataState as MemoryDataState} />
            )}
          </div>

          <VisualizerPlayer />
        </div>

        <div className="flex flex-col gap-4">
          <div className="min-h-[290px] flex-1">
            <PseudocodePanel
              lines={definition.pseudocode}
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

      {/* Complexity, Notes, Related */}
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
                  {definition.timeComplexity.best}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/60 py-1.5">
                <span className="text-muted-foreground">Average Case</span>
                <span className="font-mono font-semibold text-amber-400">
                  {definition.timeComplexity.average}
                </span>
              </div>
              <div className="flex justify-between border-b border-border/60 py-1.5">
                <span className="text-muted-foreground">Worst Case</span>
                <span className="font-mono font-semibold text-rose-400">
                  {definition.timeComplexity.worst}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-muted-foreground">Space</span>
                <span className="font-mono font-semibold text-cyan-400">
                  {definition.spaceComplexity}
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
                {definition.whenToUse.map((note) => (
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
              {definition.relatedLesson && (
                <Link
                  href={`/lessons/${definition.relatedLesson.slug}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 transition-colors hover:border-violet-500/40"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <BookOpen className="h-4 w-4 text-emerald-400" />
                    {definition.relatedLesson.title}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              )}
              {definition.relatedProblems?.map((prob) => (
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
