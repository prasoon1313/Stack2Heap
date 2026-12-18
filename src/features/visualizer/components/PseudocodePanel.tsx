"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface PseudocodePanelProps {
  lines: string[];
  highlightedLine: number | number[];
  title?: string;
}

export function PseudocodePanel({
  lines,
  highlightedLine,
  title = "Pseudocode Trace",
}: PseudocodePanelProps) {
  const activeSet = React.useMemo(() => {
    const arr = Array.isArray(highlightedLine)
      ? highlightedLine
      : [highlightedLine];
    return new Set(arr);
  }, [highlightedLine]);

  const activeLineRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    activeLineRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [highlightedLine]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border/80 bg-muted/40 px-4 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </h2>
        <span className="font-mono text-[11px] text-cyan-500">
          Line{" "}
          {Array.isArray(highlightedLine)
            ? highlightedLine.join(", ")
            : highlightedLine}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 font-mono text-xs leading-relaxed">
        {lines.map((line, idx) => {
          const lineNum = idx + 1;
          const isActive = activeSet.has(lineNum);
          return (
            <div
              key={`${lineNum}-${line}`}
              ref={isActive ? activeLineRef : undefined}
              className={cn(
                "flex items-start gap-3 rounded-lg px-2.5 py-1.5 transition-colors",
                isActive
                  ? "bg-violet-500/20 text-foreground ring-1 ring-violet-500/40"
                  : "text-muted-foreground"
              )}
            >
              <span className="w-5 shrink-0 select-none text-right text-[11px] opacity-60">
                {lineNum}
              </span>
              <pre className="whitespace-pre-wrap break-words font-mono">
                {line}
              </pre>
            </div>
          );
        })}
      </div>
    </div>
  );
}
