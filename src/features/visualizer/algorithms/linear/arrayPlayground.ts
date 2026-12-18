import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { LinearDataState, LinearNode, RawStep } from "../../engine/types";

interface ArrayCtx {
  values: number[];
}

function makeArrayState(
  values: number[],
  highlightIdx?: number,
  state: LinearNode["state"] = "default"
): LinearDataState {
  return {
    kind: "linear",
    structure: "array",
    nodes: values.map((v, idx) => ({
      id: `arr-${idx}-${v}`,
      value: v,
      state: idx === highlightIdx ? state : "default",
    })),
  };
}

export const arrayPlaygroundDefinition: InteractiveVisualizerDefinition<ArrayCtx> =
  {
    slug: "array",
    title: "Array Playground",
    phase: "B",
    category: "Linear Structures",
    description:
      "Contiguous memory slots supporting O(1) indexed Peek, O(n) middle Insert/Delete shifting, and linear Search.",
    pseudocode: [
      "// Array Operations",
      "peek(i): return arr[i] // O(1)",
      "insert(i, val): shift [i..n-1] right; arr[i] = val",
      "delete(i): shift [i+1..n-1] left; n--",
      "search(val): scan i = 0..n-1 until arr[i] == val",
    ],
    timeComplexity: {
      best: "O(1) peek/append",
      average: "O(n) insert/search",
      worst: "O(n)",
    },
    spaceComplexity: "O(n)",
    whenToUse: [
      "When you need O(1) random access by index and cache-friendly sequential scans.",
      "Avoid frequent insertions or deletions at index 0 on large arrays.",
    ],
    relatedLesson: {
      slug: "arrays-in-memory",
      title: "Arrays in Contiguous Memory",
    },
    relatedProblems: [{ slug: "pair-sum-indices", title: "Pair Sum Indices" }],
    legendStates: ["default", "comparing", "swapping", "found"],
    operations: [
      { id: "insert", label: "Insert", needsValue: true, valuePlaceholder: "Value (e.g. 55)", needsIndex: true, indexPlaceholder: "Idx" },
      { id: "delete", label: "Delete", needsIndex: true, indexPlaceholder: "Idx" },
      { id: "search", label: "Search", needsValue: true, valuePlaceholder: "Value" },
      { id: "peek", label: "Peek", needsIndex: true, indexPlaceholder: "Idx" },
    ],
    createInitialContext: () => ({ values: [14, 28, 42, 67, 85] }),
    executeOperation: (ctx, opId, payload) => {
      const arr = [...ctx.values];
      const steps: RawStep<LinearDataState>[] = [];
      let ops = 0;

      if (opId === "init") {
        steps.push({
          dataState: makeArrayState(arr),
          highlightedPseudocodeLine: 1,
          explanation: `Initialized contiguous array of ${arr.length} integers.`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: { values: arr }, steps };
      }

      if (opId === "peek") {
        const idx = Math.max(0, Math.min(arr.length - 1, payload.index ?? 0));
        ops++;
        steps.push({
          dataState: makeArrayState(arr, idx, "found"),
          highlightedPseudocodeLine: 2,
          explanation:
            arr.length === 0
              ? "Array is empty."
              : `O(1) direct address read: arr[${idx}] = ${arr[idx]}.`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
        });
        return { nextContext: { values: arr }, steps };
      }

      if (opId === "search") {
        const target = Number(payload.value ?? 42);
        let comps = 0;
        for (let i = 0; i < arr.length; i++) {
          comps++;
          ops++;
          const found = arr[i] === target;
          steps.push({
            dataState: makeArrayState(arr, i, found ? "found" : "comparing"),
            highlightedPseudocodeLine: 5,
            explanation: found
              ? `Found ${target} at index ${i}!`
              : `Compare arr[${i}] (${arr[i]}) != ${target}.`,
            complexityCounters: { comparisons: comps, swaps: 0, operations: ops },
          });
          if (found) return { nextContext: { values: arr }, steps };
        }
        steps.push({
          dataState: makeArrayState(arr),
          highlightedPseudocodeLine: 5,
          explanation: `Value ${target} not found in array.`,
          complexityCounters: { comparisons: comps, swaps: 0, operations: ops },
        });
        return { nextContext: { values: arr }, steps };
      }

      if (opId === "insert") {
        const val = Number(payload.value ?? 99);
        const pos = Math.max(0, Math.min(arr.length, payload.index ?? arr.length));
        if (arr.length >= 12) {
          steps.push({
            dataState: makeArrayState(arr),
            highlightedPseudocodeLine: 3,
            explanation: "Array capacity capped at 12 slots for clear visualization.",
            complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
          });
          return { nextContext: { values: arr }, steps };
        }
        arr.push(0);
        for (let i = arr.length - 1; i > pos; i--) {
          arr[i] = arr[i - 1];
          ops++;
          steps.push({
            dataState: makeArrayState(arr, i, "swapping"),
            highlightedPseudocodeLine: 3,
            explanation: `Shift element ${arr[i]} right to index ${i} to open slot ${pos}.`,
            complexityCounters: { comparisons: 0, swaps: 1, operations: ops },
          });
        }
        arr[pos] = Number.isFinite(val) ? val : 99;
        ops++;
        steps.push({
          dataState: makeArrayState(arr, pos, "found"),
          highlightedPseudocodeLine: 3,
          explanation: `Inserted ${arr[pos]} at index ${pos}.`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
        });
        return { nextContext: { values: arr }, steps };
      }

      if (opId === "delete") {
        if (arr.length === 0) {
          steps.push({
            dataState: makeArrayState(arr),
            highlightedPseudocodeLine: 4,
            explanation: "Array is already empty.",
            complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
          });
          return { nextContext: { values: arr }, steps };
        }
        const pos = Math.max(0, Math.min(arr.length - 1, payload.index ?? 0));
        const removed = arr[pos];
        for (let i = pos; i < arr.length - 1; i++) {
          arr[i] = arr[i + 1];
          ops++;
          steps.push({
            dataState: makeArrayState(arr, i, "swapping"),
            highlightedPseudocodeLine: 4,
            explanation: `Shift ${arr[i]} left from index ${i + 1} to ${i}.`,
            complexityCounters: { comparisons: 0, swaps: 1, operations: ops },
          });
        }
        arr.pop();
        steps.push({
          dataState: makeArrayState(arr),
          highlightedPseudocodeLine: 4,
          explanation: `Deleted ${removed} from index ${pos}.`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
        });
        return { nextContext: { values: arr }, steps };
      }

      return { nextContext: { values: arr }, steps };
    },
  };
