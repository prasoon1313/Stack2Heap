"use client";

import * as React from "react";
import { motion } from "framer-motion";
import type { ArrayDataState } from "../engine/types";
import { ELEMENT_STATE_STYLES } from "./stateTheme";
import { cn } from "@/lib/utils";

interface ArraySvgProps {
  dataState: ArrayDataState;
}

/**
 * Animated SVG bar renderer for sorting and array algorithms.
 * Uses stable item IDs with Framer Motion layout transitions and accessible state markers.
 */
export function ArraySvg({ dataState }: ArraySvgProps) {
  const { items, pointers } = dataState;
  const count = Math.max(1, items.length);

  const width = 720;
  const height = 280;
  const padX = 28;
  const baselineY = 224;
  const maxBarHeight = 164;

  const minVal = Math.min(...items.map((i) => i.value), 0);
  const maxVal = Math.max(...items.map((i) => i.value), 1);
  const range = Math.max(1, maxVal - minVal);

  const usableWidth = width - padX * 2;
  const slotWidth = usableWidth / count;
  const barWidth = Math.max(14, Math.min(48, slotWidth * 0.72));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-full max-h-[320px] w-full select-none"
      role="img"
      aria-label={`Array visualization with ${items.length} elements`}
    >
      {/* Subtle baseline */}
      <line
        x1={padX - 8}
        y1={baselineY + 2}
        x2={width - padX + 8}
        y2={baselineY + 2}
        className="stroke-border"
        strokeWidth="1.5"
      />

      {items.map((item, idx) => {
        const normalized = (item.value - minVal) / range;
        const barHeight = Math.max(24, Math.round(normalized * maxBarHeight));
        const x = padX + idx * slotWidth + (slotWidth - barWidth) / 2;
        const y = baselineY - barHeight;
        const style = ELEMENT_STATE_STYLES[item.state];

        // Collect pointer labels targeting this index
        const activePtrs = pointers
          ? Object.entries(pointers)
              .filter(([, targetIdx]) => targetIdx === idx)
              .map(([name]) => name)
          : [];

        return (
          <motion.g
            key={item.id}
            animate={{ x, y: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
          >
            {/* Bar */}
            <motion.rect
              x={0}
              animate={{ y, height: barHeight }}
              transition={{ duration: 0.2 }}
              width={barWidth}
              rx={7}
              strokeWidth={item.state === "default" ? 1.5 : 2.2}
              className={cn(style.fillClass, style.strokeClass)}
            />

            {/* State marker badge above bar for non-default states */}
            {item.state !== "default" && (
              <text
                x={barWidth / 2}
                y={y - 7}
                textAnchor="middle"
                fontFamily="var(--font-jetbrains-mono)"
                className={cn("fill-current text-[10px] font-bold", style.textClass)}
              >
                {style.marker}
              </text>
            )}

            {/* Numeric value inside/above bar */}
            <text
              x={barWidth / 2}
              y={barHeight > 36 ? y + 18 : y - 18}
              textAnchor="middle"
              fontFamily="var(--font-jetbrains-mono)"
              className="fill-foreground text-[11px] font-semibold"
            >
              {item.value}
            </text>

            {/* Array index below baseline */}
            <text
              x={barWidth / 2}
              y={baselineY + 18}
              textAnchor="middle"
              fontFamily="var(--font-jetbrains-mono)"
              className="fill-muted-foreground text-[10px]"
            >
              [{idx}]
            </text>

            {/* Pointer badges (i, j, etc.) */}
            {activePtrs.length > 0 && (
              <text
                x={barWidth / 2}
                y={baselineY + 35}
                textAnchor="middle"
                fontFamily="var(--font-jetbrains-mono)"
                className="fill-cyan-500 text-[10px] font-bold"
              >
                {activePtrs.join(",")}
              </text>
            )}
          </motion.g>
        );
      })}
    </svg>
  );
}
