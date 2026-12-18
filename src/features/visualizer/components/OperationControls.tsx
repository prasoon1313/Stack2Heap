"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import type {
  InteractiveVisualizerDefinition,
  OperationPayload,
} from "../engine/interactiveTypes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface OperationControlsProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  definition: InteractiveVisualizerDefinition<any>;
  activeMode?: string;
  activePreset?: string;
  onSelectMode: (mode: string) => void;
  onSelectPreset: (presetId: string) => void;
  onRunOperation: (opId: string, payload: OperationPayload) => void;
  onResetState: () => void;
}

export function OperationControls({
  definition,
  activeMode,
  activePreset,
  onSelectMode,
  onSelectPreset,
  onRunOperation,
  onResetState,
}: OperationControlsProps) {
  const [valueInput, setValueInput] = React.useState("");
  const [secondInput, setSecondInput] = React.useState("");
  const [indexInput, setIndexInput] = React.useState("0");

  const needsValue = definition.operations.some((op) => op.needsValue);
  const needsSecond = definition.operations.some((op) => op.needsSecondValue);
  const needsIndex = definition.operations.some((op) => op.needsIndex);

  const firstValPlaceholder =
    definition.operations.find((o) => o.valuePlaceholder)?.valuePlaceholder ??
    "Value";
  const secondPlaceholder =
    definition.operations.find((o) => o.secondPlaceholder)?.secondPlaceholder ??
    "Second";

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/80 p-4">
      {/* Mode / Preset Row */}
      {(definition.modes || definition.presets) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
          {definition.modes && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">
                Mode:
              </span>
              {definition.modes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMode(m.id)}
                  className={cn(
                    "rounded-xl px-3 py-1 text-xs font-medium transition-colors",
                    activeMode === m.id
                      ? "bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/40"
                      : "border border-border bg-background/60 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}

          {definition.presets && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">
                Program Preset:
              </span>
              {definition.presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPreset(p.id)}
                  className={cn(
                    "rounded-xl px-3 py-1 text-xs font-medium transition-colors",
                    activePreset === p.id
                      ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40"
                      : "border border-border bg-background/60 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Inputs + Operation Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {needsValue && (
          <Input
            value={valueInput}
            onChange={(e) => setValueInput(e.target.value)}
            placeholder={firstValPlaceholder}
            aria-label={firstValPlaceholder}
            className="h-8 w-36 font-mono text-xs"
          />
        )}

        {needsSecond && (
          <Input
            value={secondInput}
            onChange={(e) => setSecondInput(e.target.value)}
            placeholder={secondPlaceholder}
            aria-label={secondPlaceholder}
            className="h-8 w-36 font-mono text-xs"
          />
        )}

        {needsIndex && (
          <Input
            type="number"
            value={indexInput}
            onChange={(e) => setIndexInput(e.target.value)}
            placeholder="Idx"
            aria-label="Target index"
            className="h-8 w-20 font-mono text-xs"
          />
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {definition.operations.map((op) => (
            <Button
              key={op.id}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                onRunOperation(op.id, {
                  value: valueInput || undefined,
                  secondValue: secondInput || undefined,
                  index: Number.isFinite(Number(indexInput))
                    ? Number(indexInput)
                    : 0,
                })
              }
            >
              {op.label}
            </Button>
          ))}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetState}
            title="Reset structure to initial state"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Structure
          </Button>
        </div>
      </div>
    </div>
  );
}
