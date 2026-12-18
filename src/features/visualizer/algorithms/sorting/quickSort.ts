import type {
  ArrayAlgorithmDefinition,
  ArrayDataState,
  ElementState,
  RawStep,
} from "../../engine/types";
import { createArrayItems, mapArrayItems } from "./helpers";

const PSEUDOCODE = [
  "procedure quickSort(arr, lo, hi):",
  "  if lo >= hi: return",
  "  pivot = arr[hi]; i = lo",
  "  for j = lo to hi - 1:",
  "    if arr[j] <= pivot:",
  "      swap(arr[i], arr[j]); i++",
  "  swap(arr[i], arr[hi]) // place pivot",
  "  quickSort(arr, lo, i - 1)",
  "  quickSort(arr, i + 1, hi)",
];

export function* quickSortGenerator(
  input: number[]
): Generator<RawStep<ArrayDataState>, void, unknown> {
  const items = createArrayItems(input);
  const n = items.length;
  const fixed = new Set<number>();
  let comparisons = 0;
  let swaps = 0;
  let operations = 0;

  yield {
    dataState: { kind: "array", items: mapArrayItems(items) },
    highlightedPseudocodeLine: 1,
    explanation: `Starting Quick Sort (Lomuto partition) on ${n} elements.`,
    complexityCounters: { comparisons, swaps, operations },
  };

  function* partition(
    lo: number,
    hi: number
  ): Generator<RawStep<ArrayDataState>, number, unknown> {
    const pivotVal = items[hi].value;
    let i = lo;

    yield {
      dataState: {
        kind: "array",
        items: mapArrayItems(items, { [hi]: "pivot" }, fixed),
        pointers: { lo, pivot: hi },
      },
      highlightedPseudocodeLine: 3,
      explanation: `Partition [${lo}..${hi}] around pivot arr[${hi}] = ${pivotVal}.`,
      activeIndices: [hi],
      complexityCounters: { comparisons, swaps, operations },
    };

    for (let j = lo; j < hi; j++) {
      comparisons++;
      operations++;

      const ov: Record<number, ElementState> = {
        [hi]: "pivot",
        [j]: "comparing",
      };
      if (i < hi) ov[i] = ov[i] === "comparing" ? "comparing" : "visited";

      yield {
        dataState: {
          kind: "array",
          items: mapArrayItems(items, ov, fixed),
          pointers: { i, j, pivot: hi },
        },
        highlightedPseudocodeLine: 5,
        explanation: `Compare arr[${j}] (${items[j].value}) <= pivot (${pivotVal}).`,
        activeIndices: [j, hi],
        complexityCounters: { comparisons, swaps, operations },
      };

      if (items[j].value <= pivotVal) {
        if (i !== j) {
          const tmp = items[i];
          items[i] = items[j];
          items[j] = tmp;
          swaps++;
          operations++;

          yield {
            dataState: {
              kind: "array",
              items: mapArrayItems(
                items,
                { [i]: "swapping", [j]: "swapping", [hi]: "pivot" },
                fixed
              ),
              pointers: { i, j, pivot: hi },
            },
            highlightedPseudocodeLine: 6,
            explanation: `Swapped arr[${i}] and arr[${j}] to move ${items[i].value} into the <= pivot partition.`,
            activeIndices: [i, j],
            complexityCounters: { comparisons, swaps, operations },
          };
        }
        i++;
      }
    }

    if (i !== hi) {
      const tmp = items[i];
      items[i] = items[hi];
      items[hi] = tmp;
      swaps++;
      operations++;
    }
    fixed.add(i);

    yield {
      dataState: {
        kind: "array",
        items: mapArrayItems(items, {}, fixed),
        pointers: { pivot: i },
      },
      highlightedPseudocodeLine: 7,
      explanation: `Pivot ${items[i].value} placed at final sorted index ${i}.`,
      activeIndices: [i],
      complexityCounters: { comparisons, swaps, operations },
    };

    return i;
  }

  function* sort(lo: number, hi: number): Generator<RawStep<ArrayDataState>> {
    if (lo > hi) return;
    if (lo === hi) {
      fixed.add(lo);
      return;
    }
    const p = yield* partition(lo, hi);
    yield* sort(lo, p - 1);
    yield* sort(p + 1, hi);
  }

  if (n > 0) {
    yield* sort(0, n - 1);
  }

  const allSorted = new Set(Array.from({ length: n }, (_, idx) => idx));
  yield {
    dataState: { kind: "array", items: mapArrayItems(items, {}, allSorted) },
    highlightedPseudocodeLine: 1,
    explanation: `Quick Sort complete! Final array: [${items.map((x) => x.value).join(", ")}].`,
    complexityCounters: { comparisons, swaps, operations },
    phaseTag: "done",
  };
}

export const quickSortDefinition: ArrayAlgorithmDefinition = {
  slug: "quick-sort",
  title: "Quick Sort",
  phase: "A",
  category: "Sorting",
  description:
    "Chooses a pivot and partitions smaller values to its left and larger values to its right, sorting in place with strong cache locality.",
  pseudocode: PSEUDOCODE,
  timeComplexity: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n²)",
  },
  spaceComplexity: "O(log n) stack",
  whenToUse: [
    "General-purpose in-memory array sorting when average speed and cache locality matter.",
    "Pair with randomized/median-of-three pivot selection in production to avoid O(n²) on sorted inputs.",
  ],
  relatedLesson: { slug: "arrays-in-memory", title: "Arrays in Contiguous Memory" },
  relatedProblems: [{ slug: "kth-largest-element", title: "K-th Largest Value" }],
  defaultInput: [45, 19, 73, 28, 61, 14, 88, 39],
  generate: quickSortGenerator,
};
