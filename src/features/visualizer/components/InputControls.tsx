"use client";

import * as React from "react";
import { Shuffle, ArrowUpNarrowWide, ArrowDownWideNarrow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  generateArrayPreset,
  parseCustomArrayInput,
} from "../engine/runner";

interface InputControlsProps {
  values: number[];
  onApplyValues: (nextValues: number[]) => void;
}

export function InputControls({ values, onApplyValues }: InputControlsProps) {
  const [size, setSize] = React.useState(values.length || 8);
  const [customText, setCustomText] = React.useState(values.join(", "));
  const [error, setError] = React.useState<string | null>(null);

  const applyPreset = (mode: "random" | "sorted" | "reversed") => {
    setError(null);
    const next = generateArrayPreset(mode, size);
    setCustomText(next.join(", "));
    onApplyValues(next);
  };

  const handleSizeChange = (nextSize: number) => {
    setSize(nextSize);
    setError(null);
    const next = generateArrayPreset("random", nextSize);
    setCustomText(next.join(", "));
    onApplyValues(next);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseCustomArrayInput(customText);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setSize(parsed.values.length);
    onApplyValues(parsed.values);
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/70 p-4 lg:flex-row lg:items-center lg:justify-between">
      {/* Preset Buttons + Size Slider */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => applyPreset("random")}
        >
          <Shuffle className="h-3.5 w-3.5" />
          Random
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => applyPreset("sorted")}
        >
          <ArrowUpNarrowWide className="h-3.5 w-3.5" />
          Sorted
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => applyPreset("reversed")}
        >
          <ArrowDownWideNarrow className="h-3.5 w-3.5" />
          Reversed
        </Button>

        <div className="ml-1 flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-1">
          <label
            htmlFor="array-size-slider"
            className="text-xs font-medium text-muted-foreground"
          >
            Size: <span className="font-mono text-foreground">{size}</span>
          </label>
          <input
            id="array-size-slider"
            type="range"
            min={4}
            max={20}
            value={size}
            onChange={(e) => handleSizeChange(Number(e.target.value))}
            className="h-1.5 w-24 accent-violet-500 cursor-pointer"
          />
        </div>
      </div>

      {/* Custom Input */}
      <form
        onSubmit={handleCustomSubmit}
        className="flex flex-col gap-1 sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-2">
          <Input
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="e.g. 42, 18, 75, 29"
            aria-label="Custom comma-separated numbers"
            className="h-8 w-full font-mono text-xs sm:w-64"
          />
          <Button type="submit" size="sm" variant="outline">
            Apply
          </Button>
        </div>
        {error && (
          <p className="text-xs text-rose-400" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
