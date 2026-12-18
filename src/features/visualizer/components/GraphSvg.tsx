"use client";

import * as React from "react";
import type { GraphDataState } from "../engine/types";
import { ELEMENT_STATE_STYLES } from "./stateTheme";
import { cn } from "@/lib/utils";

interface GraphSvgProps {
  dataState: GraphDataState;
  onMoveNode?: (nodeId: string, x: number, y: number) => void;
}

/**
 * Interactive SVG Graph Canvas with pointer-draggable nodes, directed arrowheads,
 * and optional edge weights / node distance badges.
 */
export function GraphSvg({ dataState, onMoveNode }: GraphSvgProps) {
  const svgRef = React.useRef<SVGSVGElement | null>(null);
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const nodeMap = new Map(dataState.nodes.map((n) => [n.id, n]));

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || !onMoveNode || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(36, Math.min(684, ((e.clientX - rect.left) / rect.width) * 720));
    const y = Math.max(36, Math.min(284, ((e.clientY - rect.top) / rect.height) * 320));
    onMoveNode(draggingId, Math.round(x), Math.round(y));
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <svg
        ref={svgRef}
        viewBox="0 0 720 320"
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDraggingId(null)}
        onPointerLeave={() => setDraggingId(null)}
        className="h-full max-h-[340px] w-full touch-none select-none"
        role="img"
        aria-label="Interactive graph visualization"
      >
        <defs>
          <marker
            id="graph-arrow"
            viewBox="0 0 10 10"
            refX="18"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
          </marker>
        </defs>

        {/* Edges */}
        {dataState.edges.map((edge) => {
          const from = nodeMap.get(edge.from);
          const to = nodeMap.get(edge.to);
          if (!from || !to) return null;
          const highlighted =
            edge.state === "comparing" || edge.state === "found";
          const mx = Math.round((from.x + to.x) / 2);
          const my = Math.round((from.y + to.y) / 2);

          return (
            <g key={edge.id}>
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                strokeWidth={highlighted ? 2.6 : 1.7}
                markerEnd={dataState.directed ? "url(#graph-arrow)" : undefined}
                className={
                  highlighted ? "stroke-cyan-400" : "stroke-border"
                }
              />
              {edge.weight !== undefined && (
                <g transform={`translate(${mx}, ${my})`}>
                  <rect
                    x={-11}
                    y={-9}
                    width={22}
                    height={18}
                    rx={5}
                    className="fill-card stroke-border"
                  />
                  <text
                    y={4}
                    textAnchor="middle"
                    fontFamily="var(--font-jetbrains-mono)"
                    className="fill-amber-400 text-[10px] font-bold"
                  >
                    {edge.weight}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Draggable Nodes */}
        {dataState.nodes.map((node) => {
          const style = ELEMENT_STATE_STYLES[node.state];
          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              onPointerDown={() => onMoveNode && setDraggingId(node.id)}
              className={onMoveNode ? "cursor-grab active:cursor-grabbing" : undefined}
            >
              <circle
                r={21}
                strokeWidth={2}
                className={cn(style.fillClass, style.strokeClass)}
              />
              <text
                y={4}
                textAnchor="middle"
                fontFamily="var(--font-jetbrains-mono)"
                className="fill-foreground text-xs font-bold"
              >
                {node.label}
              </text>
              {node.distance !== undefined && (
                <text
                  y={-26}
                  textAnchor="middle"
                  fontFamily="var(--font-jetbrains-mono)"
                  className="fill-cyan-400 text-[10px] font-semibold"
                >
                  {node.distance}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {dataState.auxiliary && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs">
          <span className="font-mono font-semibold text-muted-foreground">
            {dataState.auxiliary.label}:
          </span>
          {dataState.auxiliary.items.length === 0 ? (
            <span className="font-mono text-muted-foreground">empty</span>
          ) : (
            dataState.auxiliary.items.map((item, idx) => (
              <span
                key={`${idx}-${item}`}
                className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-xs text-violet-300"
              >
                {item}
              </span>
            ))
          )}
        </div>
      )}
    </div>
  );
}
