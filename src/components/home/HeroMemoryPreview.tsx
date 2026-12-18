"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface MemoryPreviewStep {
  line: number;
  caption: string;
  hasX: boolean;
  xVal: string;
  hasPtr: boolean;
  ptrVal: string;
  hasHeap: boolean;
  heapVal: string;
  freed: boolean;
}

const CODE_LINES = [
  "int x = 42;",
  "int *ptr = malloc(sizeof(int));",
  "*ptr = x * 2;",
  "free(ptr);",
];

const PREVIEW_STEPS: MemoryPreviewStep[] = [
  {
    line: 0,
    caption: "Allocates integer x = 42 inside main()'s Stack frame at 0x7ff0.",
    hasX: true,
    xVal: "42",
    hasPtr: false,
    ptrVal: "?",
    hasHeap: false,
    heapVal: "?",
    freed: false,
  },
  {
    line: 1,
    caption: "malloc reserves 4 bytes on the Heap (0x20a0) and stores its address in ptr.",
    hasX: true,
    xVal: "42",
    hasPtr: true,
    ptrVal: "0x20a0",
    hasHeap: true,
    heapVal: "uninit",
    freed: false,
  },
  {
    line: 2,
    caption: "Dereferencing *ptr follows the arrow to Heap 0x20a0 and writes 84.",
    hasX: true,
    xVal: "42",
    hasPtr: true,
    ptrVal: "0x20a0",
    hasHeap: true,
    heapVal: "84",
    freed: false,
  },
  {
    line: 3,
    caption: "free(ptr) returns Heap block 0x20a0 to the allocator; ptr becomes dangling.",
    hasX: true,
    xVal: "42",
    hasPtr: true,
    ptrVal: "0x20a0",
    hasHeap: true,
    heapVal: "freed",
    freed: true,
  },
];

export function HeroMemoryPreview() {
  const [stepIndex, setStepIndex] = React.useState(0);
  const [playing, setPlaying] = React.useState(true);

  React.useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % PREVIEW_STEPS.length);
    }, 2400);
    return () => clearInterval(id);
  }, [playing]);

  const step = PREVIEW_STEPS[stepIndex];

  return (
    <div className="gradient-border relative overflow-hidden rounded-2xl border border-border bg-card/90 p-5 shadow-xl shadow-violet-950/15">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="ml-2 font-mono text-xs text-muted-foreground">
            memory_trace.c — Live RAM View
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause preview" : "Play preview"}
            className="rounded-lg border border-border bg-muted/60 p-1.5 text-muted-foreground hover:text-foreground"
          >
            {playing ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIndex(0);
            }}
            aria-label="Reset preview"
            className="rounded-lg border border-border bg-muted/60 p-1.5 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Code + RAM Split */}
      <div className="grid gap-4 md:grid-cols-[1.05fr_1.2fr]">
        {/* Code Trace */}
        <div className="rounded-xl border border-border bg-background/70 p-3 font-mono text-xs">
          {CODE_LINES.map((line, idx) => {
            const active = idx === step.line;
            return (
              <button
                key={line}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex(idx);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                  active
                    ? "bg-violet-500/20 text-foreground ring-1 ring-violet-500/40"
                    : "text-muted-foreground hover:bg-muted/50"
                )}
              >
                <span className="w-4 text-[10px] opacity-60">{idx + 1}</span>
                <span className="truncate">{line}</span>
              </button>
            );
          })}
        </div>

        {/* SVG Memory Diagram */}
        <div className="rounded-xl border border-border bg-background/70 p-3">
          <svg
            viewBox="0 0 320 175"
            className="h-44 w-full"
            role="img"
            aria-label="Stack and Heap memory allocation diagram"
          >
            <defs>
              <marker
                id="hero-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
              </marker>
            </defs>

            {/* Stack Column */}
            <rect
              x="8"
              y="8"
              width="130"
              height="158"
              rx="10"
              className="fill-slate-900/40 stroke-violet-500/40 dark:fill-slate-900/70"
              strokeWidth="1.2"
            />
            <text
              x="20"
              y="26"
              className="fill-violet-400 text-[10px] font-semibold"
              fontFamily="var(--font-jetbrains-mono)"
            >
              STACK (main)
            </text>

            {/* x variable */}
            {step.hasX && (
              <motion.g
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <rect
                  x="18"
                  y="38"
                  width="110"
                  height="46"
                  rx="8"
                  className="fill-violet-500/15 stroke-violet-400/70"
                  strokeWidth="1.2"
                />
                <text
                  x="26"
                  y="54"
                  className="fill-slate-400 text-[9px]"
                  fontFamily="var(--font-jetbrains-mono)"
                >
                  int x • 0x7ff0
                </text>
                <text
                  x="26"
                  y="73"
                  className="fill-foreground text-[13px] font-bold"
                  fontFamily="var(--font-jetbrains-mono)"
                >
                  {step.xVal}
                </text>
              </motion.g>
            )}

            {/* ptr variable */}
            {step.hasPtr && (
              <motion.g
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <rect
                  x="18"
                  y="94"
                  width="110"
                  height="48"
                  rx="8"
                  className={cn(
                    "stroke-cyan-400/70",
                    step.freed ? "fill-amber-500/15" : "fill-cyan-500/15"
                  )}
                  strokeWidth="1.2"
                />
                <text
                  x="26"
                  y="110"
                  className="fill-slate-400 text-[9px]"
                  fontFamily="var(--font-jetbrains-mono)"
                >
                  int* ptr • 0x7fe8
                </text>
                <text
                  x="26"
                  y="130"
                  className="fill-cyan-400 text-[12px] font-bold"
                  fontFamily="var(--font-jetbrains-mono)"
                >
                  {step.ptrVal}
                </text>
              </motion.g>
            )}

            {/* Heap Column */}
            <rect
              x="182"
              y="8"
              width="130"
              height="158"
              rx="10"
              className="fill-slate-900/40 stroke-cyan-500/40 dark:fill-slate-900/70"
              strokeWidth="1.2"
            />
            <text
              x="194"
              y="26"
              className="fill-cyan-400 text-[10px] font-semibold"
              fontFamily="var(--font-jetbrains-mono)"
            >
              HEAP (malloc)
            </text>

            {/* Heap block */}
            {step.hasHeap && (
              <motion.g
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <rect
                  x="192"
                  y="74"
                  width="110"
                  height="56"
                  rx="8"
                  strokeDasharray={step.freed ? "4 3" : undefined}
                  className={cn(
                    step.freed
                      ? "fill-rose-500/10 stroke-rose-400/70"
                      : "fill-emerald-500/15 stroke-emerald-400/70"
                  )}
                  strokeWidth="1.4"
                />
                <text
                  x="200"
                  y="92"
                  className="fill-slate-400 text-[9px]"
                  fontFamily="var(--font-jetbrains-mono)"
                >
                  4B block • 0x20a0
                </text>
                <text
                  x="200"
                  y="116"
                  className={cn(
                    "text-[13px] font-bold",
                    step.freed ? "fill-rose-400" : "fill-emerald-400"
                  )}
                  fontFamily="var(--font-jetbrains-mono)"
                >
                  {step.heapVal}
                </text>
              </motion.g>
            )}

            {/* Pointer Arrow */}
            {step.hasPtr && step.hasHeap && !step.freed && (
              <motion.path
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45 }}
                d="M 128 118 C 155 118, 160 102, 189 102"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2"
                markerEnd="url(#hero-arrow)"
              />
            )}
          </svg>
        </div>
      </div>

      {/* Step Explanation Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs">
        <p className="text-foreground">{step.caption}</p>
        <Link
          href="/visualizers/memory-visualizer"
          className="inline-flex items-center gap-1 font-medium text-cyan-500 hover:underline"
        >
          Try full Memory Lab
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
