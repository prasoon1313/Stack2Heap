"use client";

import { motion } from "framer-motion";
import type { LinearDataState } from "../engine/types";
import { ELEMENT_STATE_STYLES } from "./stateTheme";
import { cn } from "@/lib/utils";

export function LinearSvg({ dataState }: { dataState: LinearDataState }) {
  const { structure, nodes } = dataState;

  if (structure === "stack") {
    const height = 280;
    const width = 420;
    const boxW = 160;
    const boxH = 34;
    const gap = 8;

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-full max-h-[300px] w-full select-none"
        role="img"
        aria-label="Stack LIFO visualization"
      >
        {/* Container walls */}
        <path
          d="M 120 22 L 120 258 L 300 258 L 300 22"
          fill="none"
          className="stroke-border"
          strokeWidth="2"
        />
        <text
          x="210"
          y="273"
          textAnchor="middle"
          fontFamily="var(--font-jetbrains-mono)"
          className="fill-muted-foreground text-[10px]"
        >
          STACK BASE (LIFO)
        </text>

        {nodes.map((node, idx) => {
          const y = 246 - (idx + 1) * (boxH + gap) + gap;
          const style = ELEMENT_STATE_STYLES[node.state];
          const isTop = idx === nodes.length - 1;
          return (
            <motion.g
              key={node.id}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <rect
                x="130"
                y={y}
                width={boxW}
                height={boxH}
                rx={8}
                strokeWidth={1.8}
                className={cn(style.fillClass, style.strokeClass)}
              />
              <text
                x="210"
                y={y + 21}
                textAnchor="middle"
                fontFamily="var(--font-jetbrains-mono)"
                className="fill-foreground text-xs font-bold"
              >
                {node.value}
              </text>
              {isTop && (
                <text
                  x="312"
                  y={y + 21}
                  fontFamily="var(--font-jetbrains-mono)"
                  className="fill-cyan-400 text-[11px] font-bold"
                >
                  ← TOP
                </text>
              )}
            </motion.g>
          );
        })}
      </svg>
    );
  }

  // Horizontal layout for Array, Queue, Singly Linked List, Doubly Linked List
  const width = Math.max(640, nodes.length * 98 + 80);
  const height = 220;
  const isLinked = structure === "singly-list" || structure === "doubly-list";
  const boxW = isLinked ? 68 : 60;
  const boxH = 48;
  const gap = isLinked ? 34 : 10;
  const startX = 40;
  const y = 84;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-full max-h-[280px] w-full select-none"
      role="img"
      aria-label={`${structure} visualization`}
    >
      <defs>
        <marker
          id="lin-arrow"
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

      {nodes.length === 0 && (
        <text
          x={width / 2}
          y={height / 2}
          textAnchor="middle"
          fontFamily="var(--font-jetbrains-mono)"
          className="fill-muted-foreground text-xs"
        >
          Empty {structure}
        </text>
      )}

      {nodes.map((node, idx) => {
        const x = startX + idx * (boxW + gap);
        const style = ELEMENT_STATE_STYLES[node.state];

        return (
          <motion.g
            key={node.id}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <rect
              x={x}
              y={y}
              width={boxW}
              height={boxH}
              rx={8}
              strokeWidth={1.8}
              className={cn(style.fillClass, style.strokeClass)}
            />

            {isLinked && (
              <line
                x1={x + boxW - 18}
                y1={y}
                x2={x + boxW - 18}
                y2={y + boxH}
                className="stroke-border"
                strokeWidth="1.2"
              />
            )}

            <text
              x={isLinked ? x + (boxW - 18) / 2 : x + boxW / 2}
              y={y + 29}
              textAnchor="middle"
              fontFamily="var(--font-jetbrains-mono)"
              className="fill-foreground text-xs font-bold"
            >
              {node.value}
            </text>

            {/* Index or Node Label */}
            <text
              x={x + boxW / 2}
              y={y + boxH + 18}
              textAnchor="middle"
              fontFamily="var(--font-jetbrains-mono)"
              className="fill-muted-foreground text-[10px]"
            >
              {structure === "array" ? `[${idx}]` : `#${idx}`}
            </text>

            {/* Head / Front / Tail / Rear labels */}
            {idx === 0 && (structure === "queue" || isLinked) && (
              <text
                x={x + boxW / 2}
                y={y - 12}
                textAnchor="middle"
                fontFamily="var(--font-jetbrains-mono)"
                className="fill-violet-400 text-[10px] font-bold"
              >
                {structure === "queue" ? "FRONT" : "HEAD"}
              </text>
            )}
            {idx === nodes.length - 1 && (structure === "queue" || isLinked) && (
              <text
                x={x + boxW / 2}
                y={y - (idx === 0 ? 24 : 12)}
                textAnchor="middle"
                fontFamily="var(--font-jetbrains-mono)"
                className="fill-cyan-400 text-[10px] font-bold"
              >
                {structure === "queue" ? "REAR" : "TAIL"}
              </text>
            )}

            {/* Next pointer arrow */}
            {isLinked && idx < nodes.length - 1 && (
              <line
                x1={x + boxW - 4}
                y1={y + boxH / 2 - (structure === "doubly-list" ? 6 : 0)}
                x2={x + boxW + gap - 3}
                y2={y + boxH / 2 - (structure === "doubly-list" ? 6 : 0)}
                stroke="#22d3ee"
                strokeWidth="1.8"
                markerEnd="url(#lin-arrow)"
              />
            )}

            {/* Prev pointer arrow for doubly linked */}
            {structure === "doubly-list" && idx > 0 && (
              <line
                x1={x}
                y1={y + boxH / 2 + 8}
                x2={x - gap + 3}
                y2={y + boxH / 2 + 8}
                stroke="#a78bfa"
                strokeWidth="1.6"
                markerEnd="url(#lin-arrow)"
              />
            )}
          </motion.g>
        );
      })}

      {/* NULL sentinel at end of linked list */}
      {isLinked && nodes.length > 0 && (
        <text
          x={startX + nodes.length * (boxW + gap) + 6}
          y={y + 28}
          fontFamily="var(--font-jetbrains-mono)"
          className="fill-muted-foreground text-xs"
        >
          NULL
        </text>
      )}
    </svg>
  );
}
