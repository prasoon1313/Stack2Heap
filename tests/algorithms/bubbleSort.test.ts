import { describe, expect, it } from "vitest";
import { bubbleSortGenerator } from "@/features/visualizer/algorithms/sorting/bubbleSort";
import {
  collectSteps,
  parseCustomArrayInput,
} from "@/features/visualizer/engine/runner";

describe("bubbleSortGenerator", () => {
  it("sorts an unsorted array and marks all elements sorted on final step", () => {
    const input = [42, 18, 75, 29, 64, 12, 53, 37];
    const steps = collectSteps(bubbleSortGenerator(input));

    expect(steps.length).toBeGreaterThan(2);
    const last = steps[steps.length - 1];
    expect(last.dataState.items.map((x) => x.value)).toEqual([
      12, 18, 29, 37, 42, 53, 64, 75,
    ]);
    expect(last.dataState.items.every((x) => x.state === "sorted")).toBe(true);
    expect(last.complexityCounters.comparisons).toBeGreaterThan(0);
    expect(last.complexityCounters.swaps).toBeGreaterThan(0);
  });

  it("exits early in O(n) comparisons with 0 swaps on already-sorted arrays", () => {
    const steps = collectSteps(bubbleSortGenerator([1, 2, 3, 4, 5]));
    const last = steps[steps.length - 1];

    expect(last.dataState.items.map((x) => x.value)).toEqual([1, 2, 3, 4, 5]);
    expect(last.complexityCounters.swaps).toBe(0);
    expect(last.complexityCounters.comparisons).toBe(4);
  });

  it("handles reversed and single-element arrays", () => {
    const reversedLast = collectSteps(bubbleSortGenerator([5, 4, 3, 2, 1])).at(-1)!;
    expect(reversedLast.dataState.items.map((x) => x.value)).toEqual([
      1, 2, 3, 4, 5,
    ]);
    expect(reversedLast.complexityCounters.swaps).toBe(10);

    const singleLast = collectSteps(bubbleSortGenerator([99])).at(-1)!;
    expect(singleLast.dataState.items.map((x) => x.value)).toEqual([99]);
  });
});

describe("parseCustomArrayInput", () => {
  it("parses valid comma-separated integers and rejects invalid input", () => {
    expect(parseCustomArrayInput("10, 3, -5, 20")).toEqual({
      values: [10, 3, -5, 20],
    });
    expect(parseCustomArrayInput("10").error).toBeDefined();
    expect(parseCustomArrayInput("10, abc, 2").error).toBeDefined();
  });
});
