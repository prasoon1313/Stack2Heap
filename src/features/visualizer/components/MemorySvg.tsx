"use client";

import { motion } from "framer-motion";
import type {
  HeapBlockView,
  MemoryDataState,
  MemoryVariable,
  StackFrameView,
} from "../engine/types";
import { ELEMENT_STATE_STYLES } from "./stateTheme";
import { cn } from "@/lib/utils";

interface FrameLayout {
  frame: StackFrameView;
  startY: number;
  height: number;
  vars: { v: MemoryVariable; vy: number; varH: number }[];
}

interface HeapLayout {
  block: HeapBlockView;
  by: number;
  bh: number;
}

function computeMemoryLayout(
  stackFrames: StackFrameView[],
  heapBlocks: HeapBlockView[]
) {
  const stackPositions = new Map<string, { x: number; y: number }>();
  const heapPositions = new Map<string, { x: number; y: number }>();

  const frameLayouts: FrameLayout[] = [];
  let stackCursorY = 50;
  for (const frame of stackFrames) {
    const startY = stackCursorY;
    const headerH = 26;
    const varH = 38;
    const padBottom = 10;
    const vars = frame.variables.map((v, idx) => {
      const vy = startY + headerH + idx * (varH + 6);
      stackPositions.set(`${frame.id}:${v.name}`, {
        x: 288,
        y: vy + varH / 2,
      });
      return { v, vy, varH };
    });
    const height = Math.max(54, headerH + vars.length * (varH + 6) + padBottom);
    frameLayouts.push({ frame, startY, height, vars });
    stackCursorY += height + 12;
  }

  const heapLayouts: HeapLayout[] = [];
  let heapCursorY = 50;
  for (const block of heapBlocks) {
    const by = heapCursorY;
    const bh = 60;
    heapPositions.set(block.id, { x: 432, y: by + bh / 2 });
    heapLayouts.push({ block, by, bh });
    heapCursorY += bh + 14;
  }

  return {
    stackPositions,
    heapPositions,
    frameLayouts,
    heapLayouts,
    svgHeight: Math.max(290, stackCursorY + 18, heapCursorY + 18),
  };
}

/**
 * Renders C Stack Frames on the left, Heap Allocations on the right,
 * and curved SVG pointer arrows linking Stack pointers to Heap addresses.
 */
export function MemorySvg({ dataState }: { dataState: MemoryDataState }) {
  const { stackFrames, heapBlocks, stdout } = dataState;
  const {
    stackPositions,
    heapPositions,
    frameLayouts,
    heapLayouts,
    svgHeight,
  } = computeMemoryLayout(stackFrames, heapBlocks);

  return (
    <div className="flex w-full flex-col gap-3">
      <svg
        viewBox={`0 0 720 ${svgHeight}`}
        className="h-full max-h-[380px] w-full select-none"
        role="img"
        aria-label="Stack and Heap memory layout diagram"
      >
        <defs>
          <marker
            id="mem-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
          </marker>
          <marker
            id="mem-arrow-freed"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185" />
          </marker>
        </defs>

        {/* Stack Container */}
        <rect
          x="14"
          y="10"
          width="292"
          height={svgHeight - 20}
          rx="14"
          className="fill-slate-900/20 stroke-violet-500/40 dark:fill-slate-950/50"
          strokeWidth="1.4"
        />
        <text
          x="28"
          y="32"
          fontFamily="var(--font-jetbrains-mono)"
          className="fill-violet-400 text-[11px] font-bold"
        >
          STACK (LIFO Frames)
        </text>

        {/* Heap Container */}
        <rect
          x="414"
          y="10"
          width="292"
          height={svgHeight - 20}
          rx="14"
          className="fill-slate-900/20 stroke-cyan-500/40 dark:fill-slate-950/50"
          strokeWidth="1.4"
        />
        <text
          x="428"
          y="32"
          fontFamily="var(--font-jetbrains-mono)"
          className="fill-cyan-400 text-[11px] font-bold"
        >
          HEAP (Dynamic malloc / free)
        </text>

        {/* Stack Frames & Variables */}
        {frameLayouts.map(({ frame, startY, height, vars }) => (
          <g key={frame.id}>
            <rect
              x="24"
              y={startY}
              width="272"
              height={height}
              rx="10"
              className="fill-card stroke-violet-500/35"
              strokeWidth="1.2"
            />
            <text
              x="34"
              y={startY + 18}
              fontFamily="var(--font-jetbrains-mono)"
              className="fill-violet-300 text-[11px] font-semibold"
            >
              {frame.fnName}
            </text>

            {vars.map(({ v, vy, varH }) => {
              const style = ELEMENT_STATE_STYLES[v.state];
              return (
                <motion.g
                  key={`${frame.id}-${v.name}`}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                >
                  <rect
                    x="32"
                    y={vy}
                    width="256"
                    height={varH}
                    rx="7"
                    strokeWidth={1.5}
                    className={cn(style.fillClass, style.strokeClass)}
                  />
                  <text
                    x="42"
                    y={vy + 15}
                    fontFamily="var(--font-jetbrains-mono)"
                    className="fill-muted-foreground text-[9px]"
                  >
                    {v.type} {v.name} • {v.address}
                  </text>
                  <text
                    x="42"
                    y={vy + 30}
                    fontFamily="var(--font-jetbrains-mono)"
                    className="fill-foreground text-[11px] font-bold"
                  >
                    {v.value}
                  </text>
                </motion.g>
              );
            })}
          </g>
        ))}

        {/* Heap Blocks */}
        {heapBlocks.length === 0 && (
          <text
            x="560"
            y="140"
            textAnchor="middle"
            fontFamily="var(--font-jetbrains-mono)"
            className="fill-muted-foreground text-xs"
          >
            No active heap blocks
          </text>
        )}

        {heapLayouts.map(({ block, by, bh }) => {
          const style = ELEMENT_STATE_STYLES[block.state];
          return (
            <motion.g
              key={block.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <rect
                x="432"
                y={by}
                width="256"
                height={bh}
                rx="10"
                strokeDasharray={block.freed ? "5 3" : undefined}
                strokeWidth={1.8}
                className={cn(style.fillClass, style.strokeClass)}
              />
              <text
                x="444"
                y={by + 19}
                fontFamily="var(--font-jetbrains-mono)"
                className="fill-muted-foreground text-[9px]"
              >
                {block.address} • {block.sizeBytes}B{" "}
                {block.label ? `(${block.label})` : ""}
              </text>
              <text
                x="444"
                y={by + 42}
                fontFamily="var(--font-jetbrains-mono)"
                className={cn(
                  "text-[12px] font-bold",
                  block.freed ? "fill-rose-400" : "fill-foreground"
                )}
              >
                {block.value}
              </text>
            </motion.g>
          );
        })}

        {/* Pointer Arrows from Stack Variables to Heap Blocks */}
        {stackFrames.flatMap((frame) =>
          frame.variables.map((v) => {
            if (!v.pointsToId) return null;
            const from = stackPositions.get(`${frame.id}:${v.name}`);
            const to = heapPositions.get(v.pointsToId);
            const targetBlock = heapBlocks.find((b) => b.id === v.pointsToId);
            if (!from || !to) return null;

            const isFreed = targetBlock?.freed;
            const midX = Math.round((from.x + to.x) / 2);

            return (
              <motion.path
                key={`arrow-${frame.id}-${v.name}-${v.pointsToId}`}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.35 }}
                d={`M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x - 4} ${to.y}`}
                fill="none"
                stroke={isFreed ? "#fb7185" : "#22d3ee"}
                strokeWidth="2"
                strokeDasharray={isFreed ? "4 3" : undefined}
                markerEnd={isFreed ? "url(#mem-arrow-freed)" : "url(#mem-arrow)"}
              />
            );
          })
        )}
      </svg>

      {stdout.length > 0 && (
        <div className="rounded-xl border border-border bg-slate-950/90 px-3.5 py-2.5 font-mono text-xs text-emerald-300">
          <span className="mr-2 text-slate-400">stdout:</span>
          {stdout.join("  |  ")}
        </div>
      )}
    </div>
  );
}
