"use client";

import { motion } from "framer-motion";
import type { TreeDataState } from "../engine/types";
import { ELEMENT_STATE_STYLES } from "./stateTheme";
import { cn } from "@/lib/utils";

export function TreeSvg({ dataState }: { dataState: TreeDataState }) {
  const { nodes, edges, traversalOutput } = dataState;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="flex w-full flex-col gap-3">
      <svg
        viewBox="0 0 720 310"
        className="h-full max-h-[320px] w-full select-none"
        role="img"
        aria-label={`${dataState.variant} tree visualization`}
      >
        {nodes.length === 0 && (
          <text
            x="360"
            y="155"
            textAnchor="middle"
            fontFamily="var(--font-jetbrains-mono)"
            className="fill-muted-foreground text-xs"
          >
            Empty Tree
          </text>
        )}

        {/* Edges */}
        {edges.map((edge) => {
          const from = nodeMap.get(edge.from);
          const to = nodeMap.get(edge.to);
          if (!from || !to) return null;
          const highlighted =
            edge.state === "comparing" || edge.state === "found";
          return (
            <line
              key={edge.id}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              strokeWidth={highlighted ? 2.6 : 1.6}
              className={
                highlighted ? "stroke-cyan-400" : "stroke-border"
              }
            />
          );
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const style = ELEMENT_STATE_STYLES[node.state];
          return (
            <motion.g
              key={node.id}
              animate={{ x: node.x, y: node.y }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
            >
              <circle
                r={19}
                strokeWidth={2}
                className={cn(style.fillClass, style.strokeClass)}
              />
              {node.isEndOfWord && (
                <circle
                  r={23}
                  fill="none"
                  strokeWidth={1.3}
                  className="stroke-emerald-400"
                />
              )}
              <text
                y={4}
                textAnchor="middle"
                fontFamily="var(--font-jetbrains-mono)"
                className="fill-foreground text-[11px] font-bold"
              >
                {node.label}
              </text>
              {node.balanceFactor !== undefined && (
                <text
                  x={22}
                  y={-12}
                  fontFamily="var(--font-jetbrains-mono)"
                  className={cn(
                    "text-[9px] font-semibold",
                    Math.abs(node.balanceFactor) > 1
                      ? "fill-rose-400"
                      : "fill-cyan-400"
                  )}
                >
                  bf:{node.balanceFactor}
                </text>
              )}
            </motion.g>
          );
        })}
      </svg>

      {traversalOutput && traversalOutput.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs">
          <span className="font-mono font-semibold text-muted-foreground">
            {dataState.variant === "heap" ? "Heap Array:" : "Traversal:"}
          </span>
          {traversalOutput.map((val, idx) => (
            <span
              key={`${idx}-${val}`}
              className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-xs text-cyan-300"
            >
              {val}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
