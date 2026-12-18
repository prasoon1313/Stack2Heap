"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, PlayCircle } from "lucide-react";
import {
  LEARNING_TRACKS,
  type LearningTrack,
  type TrackCategory,
} from "@/lib/catalog";
import { useProgressStore } from "@/lib/stores/progressStore";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const CATEGORIES: ("All Tracks" | TrackCategory)[] = [
  "All Tracks",
  "Memory & Foundations",
  "Algorithms",
  "Data Structures",
  "Interview Prep",
];

function TrackDiagram({ type }: { type: LearningTrack["diagramType"] }) {
  switch (type) {
    case "memory":
      return (
        <svg viewBox="0 0 180 56" className="h-14 w-full" aria-hidden="true">
          <rect x="4" y="6" width="64" height="44" rx="6" className="fill-violet-500/15 stroke-violet-400/50" />
          <text x="12" y="23" className="fill-violet-300 text-[8px]" fontFamily="monospace">STACK *p</text>
          <text x="12" y="38" className="fill-slate-400 text-[8px]" fontFamily="monospace">0x20a0</text>
          <path d="M 68 28 L 106 28" className="stroke-cyan-400" strokeWidth="1.6" strokeDasharray="3 2" />
          <polygon points="106,24 113,28 106,32" className="fill-cyan-400" />
          <rect x="114" y="10" width="62" height="36" rx="6" className="fill-cyan-500/15 stroke-cyan-400/50" />
          <text x="122" y="25" className="fill-cyan-300 text-[8px]" fontFamily="monospace">HEAP</text>
          <text x="122" y="38" className="fill-emerald-400 text-[9px] font-bold" fontFamily="monospace">42</text>
        </svg>
      );
    case "sorting":
      return (
        <svg viewBox="0 0 180 56" className="h-14 w-full" aria-hidden="true">
          {[18, 38, 24, 46, 30, 14].map((h, idx) => (
            <rect
              key={idx}
              x={16 + idx * 25}
              y={50 - h}
              width="16"
              height={h}
              rx="3"
              className={
                idx === 1 || idx === 3
                  ? "fill-cyan-400/80"
                  : idx >= 4
                  ? "fill-emerald-400/75"
                  : "fill-violet-400/75"
              }
            />
          ))}
        </svg>
      );
    case "linear":
      return (
        <svg viewBox="0 0 180 56" className="h-14 w-full" aria-hidden="true">
          {[10, 68, 126].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="16" width="42" height="24" rx="5" className="fill-violet-500/15 stroke-violet-400/60" />
              <line x1={x + 28} y1="16" x2={x + 28} y2="40" className="stroke-violet-400/40" />
              <text x={x + 9} y="32" className="fill-foreground text-[10px]" fontFamily="monospace">
                {(idx + 1) * 10}
              </text>
              {idx < 2 && (
                <path d={`M ${x + 42} 28 L ${x + 56} 28`} className="stroke-cyan-400" strokeWidth="1.6" />
              )}
            </g>
          ))}
        </svg>
      );
    case "trees":
      return (
        <svg viewBox="0 0 180 56" className="h-14 w-full" aria-hidden="true">
          <line x1="90" y1="12" x2="55" y2="38" className="stroke-border" strokeWidth="1.5" />
          <line x1="90" y1="12" x2="125" y2="38" className="stroke-cyan-400/70" strokeWidth="1.5" />
          <circle cx="90" cy="12" r="9" className="fill-violet-500/25 stroke-violet-400" />
          <circle cx="55" cy="40" r="9" className="fill-muted stroke-border" />
          <circle cx="125" cy="40" r="9" className="fill-cyan-500/25 stroke-cyan-400" />
          <text x="86" y="15" className="fill-foreground text-[8px]" fontFamily="monospace">8</text>
          <text x="51" y="43" className="fill-foreground text-[8px]" fontFamily="monospace">3</text>
          <text x="120" y="43" className="fill-foreground text-[8px]" fontFamily="monospace">12</text>
        </svg>
      );
    case "graphs":
      return (
        <svg viewBox="0 0 180 56" className="h-14 w-full" aria-hidden="true">
          <line x1="35" y1="28" x2="88" y2="14" className="stroke-amber-400/70" strokeWidth="1.6" />
          <line x1="35" y1="28" x2="88" y2="42" className="stroke-border" strokeWidth="1.4" />
          <line x1="88" y1="14" x2="144" y2="28" className="stroke-cyan-400/70" strokeWidth="1.6" />
          <line x1="88" y1="42" x2="144" y2="28" className="stroke-border" strokeWidth="1.4" />
          <circle cx="35" cy="28" r="8" className="fill-amber-500/25 stroke-amber-400" />
          <circle cx="88" cy="14" r="8" className="fill-cyan-500/25 stroke-cyan-400" />
          <circle cx="88" cy="42" r="8" className="fill-muted stroke-border" />
          <circle cx="144" cy="28" r="8" className="fill-emerald-500/25 stroke-emerald-400" />
        </svg>
      );
    case "roadmap":
      return (
        <svg viewBox="0 0 180 56" className="h-14 w-full" aria-hidden="true">
          <path d="M 32 28 L 76 14 M 32 28 L 76 42 M 76 14 L 136 28 M 76 42 L 136 28" className="stroke-violet-400/60" strokeWidth="1.5" />
          <rect x="12" y="20" width="40" height="16" rx="4" className="fill-violet-500/20 stroke-violet-400" />
          <rect x="66" y="6" width="44" height="16" rx="4" className="fill-cyan-500/20 stroke-cyan-400" />
          <rect x="66" y="34" width="44" height="16" rx="4" className="fill-muted stroke-border" />
          <rect x="124" y="20" width="44" height="16" rx="4" className="fill-emerald-500/20 stroke-emerald-400" />
        </svg>
      );
  }
}

export function TrackCatalog() {
  const [selectedCategory, setSelectedCategory] = React.useState<
    "All Tracks" | TrackCategory
  >("All Tracks");

  const completedLessons = useProgressStore((s) => s.completedLessons);
  const exploredVisualizers = useProgressStore((s) => s.exploredVisualizers);
  const solvedCount = useProgressStore(
    (s) => Object.keys(s.solvedProblems).length
  );

  const visibleTracks = React.useMemo(() => {
    if (selectedCategory === "All Tracks") return LEARNING_TRACKS;
    return LEARNING_TRACKS.filter((t) => t.category === selectedCategory);
  }, [selectedCategory]);

  const getModuleDone = (mod: LearningTrack["modules"][number]) => {
    if (mod.kind === "lesson") return Boolean(completedLessons[mod.slug]);
    if (mod.kind === "visualizer") return exploredVisualizers.includes(mod.slug);
    return mod.slug === "problems" && solvedCount > 0;
  };

  return (
    <section className="space-y-6">
      {/* Category Pills (Log2Base2-inspired structured track filter) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Structured Visual Tracks
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Follow bite-sized visual modules from C memory and pointers to graphs and interview patterns.
          </p>
        </div>

        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Filter learning tracks"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "rounded-xl px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm"
                    : "border border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Track Cards */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleTracks.map((track) => {
          const completed = track.modules.filter(getModuleDone).length;
          return (
            <Card
              key={track.id}
              className="group flex flex-col justify-between overflow-hidden border-border/90 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-500/40 hover:shadow-lg hover:shadow-violet-950/10"
            >
              <div>
                {/* Visual Diagram Header */}
                <div className="border-b border-border/70 bg-muted/30 px-5 py-4">
                  <div className="mb-2 flex items-center justify-between">
                    <Badge variant="secondary">{track.category}</Badge>
                    <Badge variant="cyan">{track.badge}</Badge>
                  </div>
                  <TrackDiagram type={track.diagramType} />
                </div>

                <CardHeader className="pb-3">
                  <CardTitle>{track.title}</CardTitle>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {track.subtitle}
                  </p>
                </CardHeader>

                <CardContent className="space-y-4">
                  <ProgressBar
                    value={completed}
                    max={track.modules.length}
                    label={`${completed}/${track.modules.length} modules completed`}
                    showPercentage
                  />

                  {/* Bite-sized module links */}
                  <ul className="space-y-1.5">
                    {track.modules.map((mod) => {
                      const done = getModuleDone(mod);
                      return (
                        <li key={mod.href}>
                          <Link
                            href={mod.href}
                            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            <span className="flex items-center gap-2 truncate">
                              {done ? (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                              ) : (
                                <PlayCircle className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                              )}
                              <span className="truncate">{mod.label}</span>
                            </span>
                            <span className="font-mono text-[10px] uppercase opacity-70">
                              {mod.kind}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </div>

              <div className="border-t border-border/70 bg-muted/20 px-5 py-3">
                <Link
                  href={track.primaryHref}
                  className="inline-flex w-full items-center justify-between text-sm font-semibold text-violet-500 transition-colors group-hover:text-cyan-400 dark:text-violet-300"
                >
                  <span>{track.primaryCta}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
