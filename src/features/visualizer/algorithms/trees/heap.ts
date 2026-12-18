import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { ElementState, RawStep, TreeDataState } from "../../engine/types";
import { type BinaryNode, layoutBinaryTree } from "./treeLayout";

interface HeapCtx {
  arr: number[];
  mode: "min" | "max";
}

function heapArrayToTree(
  arr: number[],
  idx = 0
): BinaryNode | null {
  if (idx >= arr.length) return null;
  return {
    id: `hp-${idx}`,
    val: arr[idx],
    left: heapArrayToTree(arr, 2 * idx + 1),
    right: heapArrayToTree(arr, 2 * idx + 2),
  };
}

function makeHeapState(
  arr: number[],
  overrides: Record<number, ElementState> = {}
): TreeDataState {
  const nodeStates: Record<string, ElementState> = {};
  for (const [k, v] of Object.entries(overrides)) {
    nodeStates[`hp-${k}`] = v;
  }
  return layoutBinaryTree(
    heapArrayToTree(arr),
    "heap",
    nodeStates,
    false,
    arr.map(String)
  );
}

export const heapDefinition: InteractiveVisualizerDefinition<HeapCtx> = {
  slug: "heap",
  title: "Min / Max Heap (Priority Queue)",
  phase: "C",
  category: "Trees",
  description:
    "Complete binary tree stored in an array—enabling O(log n) sift-up Insert, O(log n) Extract Root, and O(1) Peek.",
  pseudocode: [
    "insert(x): append x; siftUp while parent violates heap order",
    "extractRoot(): swap arr[0] and arr[last]; pop; siftDown(0)",
    "peek(): return arr[0]",
  ],
  timeComplexity: {
    best: "O(1) peek",
    average: "O(log n) push/pop",
    worst: "O(log n)",
  },
  spaceComplexity: "O(n)",
  whenToUse: [
    "Priority queues, Dijkstra's shortest path, and Top-K streaming problems.",
  ],
  relatedLesson: { slug: "arrays-in-memory", title: "Arrays in Contiguous Memory" },
  relatedProblems: [
    { slug: "kth-largest-element", title: "K-th Largest Value" },
    { slug: "top-k-frequent-ids", title: "Top K Frequent Values" },
  ],
  legendStates: ["default", "allocated", "comparing", "swapping", "found"],
  modes: [
    { id: "min", label: "Min Heap" },
    { id: "max", label: "Max Heap" },
  ],
  operations: [
    { id: "insert", label: "Insert", needsValue: true, valuePlaceholder: "Number" },
    { id: "extract", label: "Extract Root" },
    { id: "peek", label: "Peek Root" },
  ],
  createInitialContext: () => ({ arr: [10, 22, 18, 40, 35, 29], mode: "min" }),
  executeOperation: (ctx, opId, payload) => {
    const nextMode =
      payload.mode === "max" || payload.mode === "min" ? payload.mode : ctx.mode;
    const arr = [...ctx.arr];
    const steps: RawStep<TreeDataState>[] = [];
    const better = (a: number, b: number) => (nextMode === "min" ? a < b : a > b);

    const heapifyAll = () => {
      for (let i = Math.floor(arr.length / 2) - 1; i >= 0; i--) {
        let idx = i;
        while (2 * idx + 1 < arr.length) {
          const l = 2 * idx + 1;
          const r = l + 1;
          let best = idx;
          if (better(arr[l], arr[best])) best = l;
          if (r < arr.length && better(arr[r], arr[best])) best = r;
          if (best === idx) break;
          [arr[idx], arr[best]] = [arr[best], arr[idx]];
          idx = best;
        }
      }
    };

    if (opId === "mode-change") {
      heapifyAll();
      steps.push({
        dataState: makeHeapState(arr),
        highlightedPseudocodeLine: 1,
        explanation: `Re-heapified into a ${nextMode === "min" ? "Min" : "Max"} Heap.`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: arr.length },
      });
      return { nextContext: { arr, mode: nextMode }, steps };
    }

    if (opId === "init") {
      steps.push({
        dataState: makeHeapState(arr),
        highlightedPseudocodeLine: 1,
        explanation: `${nextMode === "min" ? "Min" : "Max"} Heap with array backing [${arr.join(", ")}].`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
      });
      return { nextContext: { arr, mode: nextMode }, steps };
    }

    if (opId === "peek") {
      steps.push({
        dataState: makeHeapState(arr, arr.length ? { 0: "found" } : {}),
        highlightedPseudocodeLine: 3,
        explanation: arr.length
          ? `${nextMode === "min" ? "Minimum" : "Maximum"} root is ${arr[0]} (O(1)).`
          : "Heap is empty.",
        complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
      });
      return { nextContext: { arr, mode: nextMode }, steps };
    }

    if (opId === "insert") {
      if (arr.length >= 15) {
        steps.push({
          dataState: makeHeapState(arr),
          highlightedPseudocodeLine: 1,
          explanation: "Heap capped at 15 nodes for clear tree layout.",
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: { arr, mode: nextMode }, steps };
      }
      const raw = Number(payload.value);
      const val = Number.isFinite(raw) ? raw : 7;
      arr.push(val);
      let idx = arr.length - 1;
      let swaps = 0;
      let comps = 0;

      steps.push({
        dataState: makeHeapState(arr, { [idx]: "allocated" }),
        highlightedPseudocodeLine: 1,
        explanation: `Appended ${val} at index ${idx}. Now sift up if needed.`,
        complexityCounters: { comparisons: comps, swaps, operations: 1 },
      });

      while (idx > 0) {
        const parent = Math.floor((idx - 1) / 2);
        comps++;
        if (better(arr[idx], arr[parent])) {
          [arr[idx], arr[parent]] = [arr[parent], arr[idx]];
          swaps++;
          steps.push({
            dataState: makeHeapState(arr, { [idx]: "swapping", [parent]: "swapping" }),
            highlightedPseudocodeLine: 1,
            explanation: `Sift up: swapped ${arr[parent]} with parent ${arr[idx]}.`,
            complexityCounters: { comparisons: comps, swaps, operations: comps + swaps },
          });
          idx = parent;
        } else {
          break;
        }
      }

      steps.push({
        dataState: makeHeapState(arr, { [idx]: "found" }),
        highlightedPseudocodeLine: 1,
        explanation: `Heap property restored with ${val} settled at index ${idx}.`,
        complexityCounters: { comparisons: comps, swaps, operations: comps + swaps },
      });
      return { nextContext: { arr, mode: nextMode }, steps };
    }

    if (opId === "extract") {
      if (arr.length === 0) {
        steps.push({
          dataState: makeHeapState(arr),
          highlightedPseudocodeLine: 2,
          explanation: "Heap is empty.",
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: { arr, mode: nextMode }, steps };
      }
      const rootVal = arr[0];
      const last = arr.pop()!;
      let swaps = 0;
      let comps = 0;

      if (arr.length > 0) {
        arr[0] = last;
        steps.push({
          dataState: makeHeapState(arr, { 0: "swapping" }),
          highlightedPseudocodeLine: 2,
          explanation: `Removed root ${rootVal}; moved last element ${last} to root and sifting down.`,
          complexityCounters: { comparisons: 0, swaps: 1, operations: 1 },
        });

        let idx = 0;
        while (2 * idx + 1 < arr.length) {
          const l = 2 * idx + 1;
          const r = l + 1;
          let best = idx;
          comps++;
          if (better(arr[l], arr[best])) best = l;
          if (r < arr.length) {
            comps++;
            if (better(arr[r], arr[best])) best = r;
          }
          if (best === idx) break;
          [arr[idx], arr[best]] = [arr[best], arr[idx]];
          swaps++;
          steps.push({
            dataState: makeHeapState(arr, { [idx]: "swapping", [best]: "swapping" }),
            highlightedPseudocodeLine: 2,
            explanation: `Sift down: swapped ${arr[best]} and ${arr[idx]}.`,
            complexityCounters: { comparisons: comps, swaps, operations: comps + swaps },
          });
          idx = best;
        }
      }

      steps.push({
        dataState: makeHeapState(arr),
        highlightedPseudocodeLine: 2,
        explanation: `Extracted ${rootVal}. Heap property restored.`,
        complexityCounters: { comparisons: comps, swaps, operations: comps + swaps },
      });
    }

    return { nextContext: { arr, mode: nextMode }, steps };
  },
};
