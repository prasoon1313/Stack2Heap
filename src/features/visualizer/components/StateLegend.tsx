"use client";

import type { ElementState } from "../engine/types";
import { ELEMENT_STATE_STYLES } from "./stateTheme";
import { cn } from "@/lib/utils";

const DEFAULT_STATES: ElementState[] = [
  "default",
  "comparing",
  "swapping",
  "sorted",
  "visited",
  "found",
];

export function StateLegend({
  states = DEFAULT_STATES,
}: {
  states?: ElementState[];
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-2 text-xs"
      aria-label="Visualization state color legend"
    >
      <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        Legend:
      </span>
      {states.map((state) => {
        const style = ELEMENT_STATE_STYLES[state];
        return (
          <span
            key={state}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
              style.badgeBgClass
            )}
          >
            <span className="font-mono font-bold" aria-hidden="true">
              {style.marker}
            </span>
            <span>{style.label}</span>
          </span>
        );
      })}
    </div>
  );
}
