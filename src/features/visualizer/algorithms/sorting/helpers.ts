import type { ArrayItem, ElementState } from "../../engine/types";

/**
 * Clones array items while applying per-index state overrides and optional sorted indices.
 */
export function mapArrayItems(
  items: ArrayItem[],
  overrides: Record<number, ElementState> = {},
  sortedIndices?: Set<number>
): ArrayItem[] {
  return items.map((item, idx) => {
    let state: ElementState = sortedIndices?.has(idx) ? "sorted" : "default";
    if (overrides[idx]) {
      state = overrides[idx];
    }
    return { ...item, state };
  });
}

/**
 * Initializes ArrayItem objects with stable IDs for smooth Framer Motion layout swaps.
 */
export function createArrayItems(input: number[]): ArrayItem[] {
  return input.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    state: "default",
  }));
}
