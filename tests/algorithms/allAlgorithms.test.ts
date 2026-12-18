import { describe, expect, it } from "vitest";
import {
  ARRAY_ALGORITHMS,
  INTERACTIVE_VISUALIZERS,
} from "@/features/visualizer/algorithms/registry";
import { collectSteps } from "@/features/visualizer/engine/runner";
import type {
  GraphDataState,
  MemoryDataState,
  TreeDataState,
} from "@/features/visualizer/engine/types";

describe("Phase A: All Sorting Algorithm Generators", () => {
  const testInputs = [
    [42, 18, 75, 29, 64, 12, 53, 37],
    [5, 4, 3, 2, 1],
    [1, 2, 3, 4],
    [10, -3, 10, 0, 7],
    [99],
  ];

  for (const [slug, algo] of Object.entries(ARRAY_ALGORITHMS)) {
    it(`${slug} correctly sorts all test inputs and marks final state sorted`, () => {
      for (const input of testInputs) {
        const expected = [...input].sort((a, b) => a - b);
        const steps = collectSteps(algo.generate(input));
        expect(steps.length).toBeGreaterThan(0);

        const last = steps[steps.length - 1];
        expect(last.dataState.items.map((x) => x.value)).toEqual(expected);
        expect(last.dataState.items.every((x) => x.state === "sorted")).toBe(true);
      }
    });
  }
});

describe("Phase B-E: Interactive Visualizers", () => {
  it("BST inorder traversal yields sorted sequence", () => {
    const bst = INTERACTIVE_VISUALIZERS["bst"];
    const ctx = bst.createInitialContext();
    const { steps } = bst.executeOperation(ctx, "inorder", {});
    const last = steps[steps.length - 1].dataState as TreeDataState;
    expect(last.traversalOutput).toEqual(["20", "30", "40", "50", "60", "70", "80"]);
  });

  it("AVL tree remains balanced after skewed insertions", () => {
    const avl = INTERACTIVE_VISUALIZERS["avl"];
    let ctx = avl.createInitialContext();
    for (const v of [5, 3, 1]) {
      ctx = avl.executeOperation(ctx, "insert", { value: String(v) }).nextContext;
    }
    const { steps } = avl.executeOperation(ctx, "inorder", {});
    const last = steps[steps.length - 1].dataState as TreeDataState;
    expect(last.nodes.every((n) => Math.abs(n.balanceFactor ?? 0) <= 1)).toBe(true);
  });

  it("Dijkstra computes shortest weighted distances from A", () => {
    const dijkstra = INTERACTIVE_VISUALIZERS["dijkstra"];
    const ctx = dijkstra.createInitialContext();
    const { steps } = dijkstra.executeOperation(ctx, "run", { value: "A" });
    const last = steps[steps.length - 1].dataState as GraphDataState;
    const distByNode = Object.fromEntries(last.nodes.map((n) => [n.id, n.distance]));
    expect(distByNode["A"]).toBe(0);
    expect(distByNode["C"]).toBe(2);
    expect(distByNode["B"]).toBe(3);
    expect(distByNode["E"]).toBe(10);
    expect(distByNode["F"]).toBe(13);
  });

  it("Topological sort produces valid DAG ordering", () => {
    const topo = INTERACTIVE_VISUALIZERS["topological-sort"];
    const ctx = topo.createInitialContext();
    const { steps } = topo.executeOperation(ctx, "run", {});
    const last = steps[steps.length - 1].dataState as GraphDataState;
    expect(last.auxiliary?.items.length).toBe(6);
    expect(last.auxiliary?.items[5]).toBe("F");
  });

  it("Memory visualizer traces recursion stack frame unwinding", () => {
    const mem = INTERACTIVE_VISUALIZERS["memory-visualizer"];
    const ctx = mem.createInitialContext();
    const { steps } = mem.executeOperation(ctx, "preset", {
      presetId: "recursion-factorial",
    });
    expect(steps.length).toBeGreaterThan(4);
    const finalMem = steps[steps.length - 1].dataState as MemoryDataState;
    expect(finalMem.stackFrames).toHaveLength(1);
    expect(finalMem.stdout).toContain("ans = 6");
  });
});
