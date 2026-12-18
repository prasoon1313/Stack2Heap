"use client";

import type { HashTableDataState } from "../engine/types";
import { ELEMENT_STATE_STYLES } from "./stateTheme";
import { cn } from "@/lib/utils";

export function HashTableSvg({ dataState }: { dataState: HashTableDataState }) {
  return (
    <div
      className="w-full space-y-2.5 overflow-x-auto p-2"
      role="img"
      aria-label={`Hash table using ${dataState.mode}`}
    >
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-mono uppercase tracking-wider">
          Mode:{" "}
          <strong className="text-cyan-400">
            {dataState.mode === "chaining"
              ? "Separate Chaining"
              : "Open Addressing (Linear Probing)"}
          </strong>
        </span>
        <span className="font-mono">{dataState.buckets.length} buckets</span>
      </div>

      {dataState.buckets.map((bucket) => (
        <div key={bucket.index} className="flex items-center gap-3">
          <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/50 font-mono text-xs font-bold text-foreground">
            [{bucket.index}]
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {bucket.entries.length === 0 ? (
              <span className="rounded-xl border border-dashed border-border/70 px-3 py-2 font-mono text-xs text-muted-foreground">
                empty
              </span>
            ) : (
              bucket.entries.map((entry, idx) => {
                const style = ELEMENT_STATE_STYLES[entry.state];
                return (
                  <div key={entry.id} className="flex items-center gap-2">
                    {idx > 0 && (
                      <span className="font-mono text-xs text-cyan-400">→</span>
                    )}
                    <div
                      className={cn(
                        "rounded-xl border px-3 py-1.5 font-mono text-xs",
                        style.badgeBgClass
                      )}
                    >
                      <span className="font-bold">{entry.key}</span>
                      <span className="mx-1 opacity-60">:</span>
                      <span>{entry.value}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
