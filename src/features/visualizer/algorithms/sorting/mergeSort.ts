import type {
  ArrayAlgorithmDefinition,
  ArrayDataState,
  ArrayItem,
  ElementState,
  RawStep,
} from "../../engine/types";
import { createArrayItems, mapArrayItems } from "./helpers";

const PSEUDOCODE = [
  "procedure mergeSort(arr, lo, hi):",
  "  if lo >= hi: return",
  "  mid = floor((lo + hi) / 2)",
  "  mergeSort(arr, lo, mid)",
  "  mergeSort(arr, mid + 1, hi)",
  "  merge(arr, lo, mid, hi)",
  "  // pick smaller head from left/right halves",
];

export function* mergeSortGenerator(
  input: number[]
): Generator<RawStep<ArrayDataState>, void, unknown> {
  const items = createArrayItems(input);
  const n = items.length;
  let comparisons = 0;
  let swaps = 0;
  let operations = 0;

  yield {
    dataState: { kind: "array", items: mapArrayItems(items) },
    highlightedPseudocodeLine: 1,
    explanation: `Starting Merge Sort on ${n} elements using divide-and-conquer.`,
    complexityCounters: { comparisons, swaps, operations },
  };

  function* merge(lo: number, mid: number, hi: number): Generator<RawStep<ArrayDataState>> {
    const left = items.slice(lo, mid + 1);
    const right = items.slice(mid + 1, hi + 1);

    let i = 0;
    let j = 0;
    let k = lo;

    while (i < left.length && j < right.length) {
      comparisons++;
      operations++;

      const overrides: Record<number, ElementState> = {};
      for (let idx = lo; idx <= hi; idx++) overrides[idx] = "visited";
      overrides[lo + i] = "comparing";
      overrides[mid + 1 + j] = "comparing";

      yield {
        dataState: {
          kind: "array",
          items: mapArrayItems(items, overrides),
          pointers: { lo, mid, hi },
        },
        highlightedPseudocodeLine: [6, 7],
        explanation: `Merging [${lo}..${mid}] and [${mid + 1}..${hi}]: compare ${left[i].value} and ${right[j].value}.`,
        complexityCounters: { comparisons, swaps, operations },
      };

      if (left[i].value <= right[j].value) {
        items[k] = left[i];
        i++;
      } else {
        items[k] = right[j];
        j++;
        swaps++;
      }
      operations++;

      const writeOverrides: Record<number, ElementState> = {};
      for (let idx = lo; idx <= k; idx++) writeOverrides[idx] = "sorted";
      writeOverrides[k] = "swapping";

      yield {
        dataState: {
          kind: "array",
          items: mapArrayItems(items, writeOverrides),
          pointers: { write: k },
        },
        highlightedPseudocodeLine: 6,
        explanation: `Place ${items[k].value} at merged index ${k}.`,
        activeIndices: [k],
        complexityCounters: { comparisons, swaps, operations },
      };

      k++;
    }

    const drain = (rest: ArrayItem[], startIdx: number) => {
      const steps: RawStep<ArrayDataState>[] = [];
      for (let idx = startIdx; idx < rest.length; idx++) {
        items[k] = rest[idx];
        operations++;
        const ov: Record<number, ElementState> = {};
        for (let m = lo; m <= k; m++) ov[m] = "sorted";
        steps.push({
          dataState: {
            kind: "array",
            items: mapArrayItems(items, ov),
            pointers: { write: k },
          },
          highlightedPseudocodeLine: 6,
          explanation: `Copy remaining value ${items[k].value} into index ${k}.`,
          activeIndices: [k],
          complexityCounters: { comparisons, swaps, operations },
        });
        k++;
      }
      return steps;
    };

    for (const s of drain(left, i)) yield s;
    for (const s of drain(right, j)) yield s;
  }

  function* sort(lo: number, hi: number): Generator<RawStep<ArrayDataState>> {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);

    const splitOv: Record<number, ElementState> = {};
    for (let idx = lo; idx <= hi; idx++) splitOv[idx] = "visited";

    yield {
      dataState: {
        kind: "array",
        items: mapArrayItems(items, splitOv),
        pointers: { lo, mid, hi },
      },
      highlightedPseudocodeLine: [3, 4, 5],
      explanation: `Split range [${lo}..${hi}] at mid = ${mid} into [${lo}..${mid}] and [${mid + 1}..${hi}].`,
      complexityCounters: { comparisons, swaps, operations },
    };

    yield* sort(lo, mid);
    yield* sort(mid + 1, hi);
    yield* merge(lo, mid, hi);
  }

  if (n > 1) {
    yield* sort(0, n - 1);
  }

  const allSorted = new Set(Array.from({ length: n }, (_, idx) => idx));
  yield {
    dataState: { kind: "array", items: mapArrayItems(items, {}, allSorted) },
    highlightedPseudocodeLine: 1,
    explanation: `Merge Sort complete! Final array: [${items.map((x) => x.value).join(", ")}].`,
    complexityCounters: { comparisons, swaps, operations },
    phaseTag: "done",
  };
}

export const mergeSortDefinition: ArrayAlgorithmDefinition = {
  slug: "merge-sort",
  title: "Merge Sort",
  phase: "A",
  category: "Sorting",
  description:
    "Recursively splits the array in half and merges sorted subarrays in guaranteed O(n log n) time regardless of input order.",
  pseudocode: PSEUDOCODE,
  timeComplexity: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n log n)",
  },
  spaceComplexity: "O(n)",
  whenToUse: [
    "When guaranteed worst-case O(n log n) and stability (preserving equal-key order) are required.",
    "Sorting linked lists or external disk/chunked datasets.",
  ],
  relatedLesson: { slug: "big-o-notation", title: "Big-O & Asymptotic Complexity" },
  relatedProblems: [{ slug: "classic-binary-search", title: "Sorted Index Finder" }],
  defaultInput: [64, 25, 82, 14, 47, 33, 91, 19],
  generate: mergeSortGenerator,
};
