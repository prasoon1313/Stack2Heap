"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, X } from "lucide-react";
import type { Problem, RoadmapNode } from "@/features/problems/types";
import { useProgressStore } from "@/lib/stores/progressStore";
import { ProgressBar } from "@/components/ui/progress";
import { ProblemCard } from "@/components/shared/ProblemCard";
import { cn } from "@/lib/utils";

interface RoadmapGraphProps {
  nodes: RoadmapNode[];
  problems: Problem[];
}

export function RoadmapGraph({ nodes, problems }: RoadmapGraphProps) {
  const solvedMap = useProgressStore((s) => s.solvedProblems);
  const [selectedNodeId, setSelectedNodeId] = React.useState<string>(
    nodes[0]?.id ?? "arrays-hashing"
  );

  const nodeById = React.useMemo(
    () => new Map(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  const totalSolved = problems.filter((p) => Boolean(solvedMap[p.id])).length;
  const selectedNode = nodeById.get(selectedNodeId) ?? null;
  const selectedProblems = React.useMemo(
    () => problems.filter((p) => p.topics.includes(selectedNodeId)),
    [problems, selectedNodeId]
  );

  return (
    <div className="space-y-6">
      {/* Overall Mastery Bar */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <ProgressBar
          value={totalSolved}
          max={problems.length}
          label={`Overall Roadmap Mastery (${totalSolved} / ${problems.length} problems solved)`}
          showPercentage
        />
      </div>

      {/* Interactive Graph + Topic Drawer Split */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Connected Node Canvas */}
        <div className="overflow-x-auto rounded-2xl border border-border bg-card p-4">
          <div className="relative mx-auto h-[1010px] w-[930px]">
            {/* SVG Edges */}
            <svg
              viewBox="0 0 930 1010"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {nodes.flatMap((node) =>
                node.prerequisites.map((prereqId) => {
                  const parent = nodeById.get(prereqId);
                  if (!parent) return null;
                  const x1 = parent.position.x;
                  const y1 = parent.position.y + 34;
                  const x2 = node.position.x;
                  const y2 = node.position.y - 4;
                  const midY = (y1 + y2) / 2;
                  const highlighted =
                    selectedNodeId === node.id || selectedNodeId === prereqId;

                  return (
                    <path
                      key={`${prereqId}-${node.id}`}
                      d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                      fill="none"
                      strokeWidth={highlighted ? 2.4 : 1.5}
                      className={
                        highlighted
                          ? "stroke-cyan-400 transition-colors"
                          : "stroke-border transition-colors"
                      }
                    />
                  );
                })
              )}
            </svg>

            {/* Clickable Topic Nodes */}
            {nodes.map((node) => {
              const topicProblems = problems.filter((p) =>
                p.topics.includes(node.id)
              );
              const solvedHere = topicProblems.filter((p) =>
                Boolean(solvedMap[p.id])
              ).length;
              const isSelected = selectedNodeId === node.id;
              const complete =
                topicProblems.length > 0 && solvedHere === topicProblems.length;

              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  style={{
                    left: `${node.position.x - 95}px`,
                    top: `${node.position.y}px`,
                  }}
                  className={cn(
                    "absolute flex w-[190px] flex-col gap-1.5 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer",
                    isSelected
                      ? "border-cyan-400 bg-violet-950/70 shadow-lg shadow-cyan-500/15 ring-2 ring-cyan-400/40 dark:bg-slate-900"
                      : complete
                      ? "border-emerald-500/50 bg-emerald-500/10 hover:border-emerald-400"
                      : "border-border bg-background/90 hover:border-violet-400"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-foreground">
                      {node.title}
                    </span>
                    {complete ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {solvedHere}/{topicProblems.length}
                      </span>
                    )}
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all"
                      style={{
                        width: `${
                          topicProblems.length
                            ? Math.round((solvedHere / topicProblems.length) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Topic Problem Panel */}
        {selectedNode && (
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-24 lg:self-start">
            <div className="flex items-start justify-between gap-2 border-b border-border pb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Selected Topic
                </div>
                <h2 className="mt-1 text-xl font-bold">{selectedNode.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {selectedNode.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNodeId("")}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted lg:hidden"
                aria-label="Clear selection"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {selectedProblems.map((prob) => (
                <ProblemCard key={prob.id} problem={prob} />
              ))}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Link
                href={`/topics/${selectedNode.id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:underline"
              >
                Open 2-Part Topic Guide (AI Notes + Visualizers)
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href={`/problems?topic=${selectedNode.id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 hover:text-cyan-400"
              >
                Filter full problem table by {selectedNode.title}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
