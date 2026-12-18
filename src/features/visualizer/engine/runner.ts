import type { RawStep, Step, VisualizerDataState } from "./types";

export const DEFAULT_MAX_STEPS = 5000;

/**
 * Materializes a deterministic algorithm generator into an indexed Step array
 * so the shared player supports O(1) Step Back, scrubbing, and side-by-side racing.
 */
export function collectSteps<T extends VisualizerDataState>(
  generator: Generator<RawStep<T>, void, unknown>,
  maxSteps = DEFAULT_MAX_STEPS
): Step<T>[] {
  const steps: Step<T>[] = [];
  for (const raw of generator) {
    steps.push({
      ...raw,
      index: steps.length,
    });
    if (steps.length >= maxSteps) {
      break;
    }
  }
  return steps;
}

export type ArrayInputMode = "random" | "sorted" | "reversed" | "custom";

/**
 * Generates preset integer arrays of a given size for sorting visualizers.
 */
export function generateArrayPreset(
  mode: Exclude<ArrayInputMode, "custom">,
  size: number
): number[] {
  const clamped = Math.max(3, Math.min(24, size));
  if (mode === "sorted") {
    return Array.from({ length: clamped }, (_, i) => (i + 1) * 7 + 5);
  }
  if (mode === "reversed") {
    return Array.from(
      { length: clamped },
      (_, i) => (clamped - i) * 7 + 5
    );
  }
  // Random distinct-ish values in [10, 99]
  return Array.from({ length: clamped }, () => Math.floor(Math.random() * 88) + 12);
}

/**
 * Parses comma-separated numbers into a bounded integer array.
 */
export function parseCustomArrayInput(raw: string): {
  values: number[];
  error?: string;
} {
  const parts = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length < 2) {
    return { values: [], error: "Enter at least 2 comma-separated numbers." };
  }
  if (parts.length > 24) {
    return { values: [], error: "Maximum 24 elements supported for clear viewing." };
  }

  const values: number[] = [];
  for (const part of parts) {
    const num = Number(part);
    if (!Number.isFinite(num) || !Number.isInteger(num)) {
      return { values: [], error: `"${part}" is not a valid integer.` };
    }
    if (num < -999 || num > 999) {
      return { values: [], error: "Values must be between -999 and 999." };
    }
    values.push(num);
  }

  return { values };
}
