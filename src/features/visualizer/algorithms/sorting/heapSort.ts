import type {
  ArrayAlgorithmDefinition,
  ArrayDataState,
  RawStep,
} from "../../engine/types";
import { createArrayItems, mapArrayItems } from "./helpers";

const PSEUDOCODE = [
  "procedure heapSort(arr):",
  "  buildMaxHeap(arr) // heapify bottom-up",
  "  for end = n - 1 down to 1:",
  "    swap(arr[0], arr[end])",
  "    siftDown(arr, 0, end)",
  "procedure siftDown(arr, root, size):",
  "  while leftChild(root) < size:",
  "    pick larger child; if child > root: swap",
];

export function* heapSortGenerator(
  input: number[]
): Generator<RawStep<ArrayDataState>, void, unknown> {
  const items = createArrayItems(input);
  const n = items.length;
  const sorted = new Set<number>();
  let comparisons = 0;
  let swaps = 0;
  let operations = 0;

  yield {
    dataState: { kind: "array", items: mapArrayItems(items) },
    highlightedPseudocodeLine: 1,
    explanation: `Starting Heap Sort on ${n} elements: first build a max-heap in place.`,
    complexityCounters: { comparisons, swaps, operations },
  };

  function* siftDown(root: number, heapSize: number): Generator<RawStep<ArrayDataState>> {
    let idx = root;
    while (2 * idx + 1 < heapSize) {
      const left = 2 * idx + 1;
      const right = left + 1;
      let largest = idx;

      comparisons++;
      operations++;
      if (items[left].value > items[largest].value) {
        largest = left;
      }

      if (right < heapSize) {
        comparisons++;
        operations++;
        if (items[right].value > items[largest].value) {
          largest = right;
        }
      }

      yield {
        dataState: {
          kind: "array",
          items: mapArrayItems(
            items,
            {
              [idx]: "comparing",
              [left]: "comparing",
              ...(right < heapSize ? { [right]: "comparing" } : {}),
            },
            sorted
          ),
          pointers: { root: idx, largest },
        },
        highlightedPseudocodeLine: [7, 8],
        explanation: `Sift down index ${idx} (${items[idx].value}): largest among node and children is index ${largest} (${items[largest].value}).`,
        activeIndices: [idx, largest],
        complexityCounters: { comparisons, swaps, operations },
      };

      if (largest === idx) break;

      const tmp = items[idx];
      items[idx] = items[largest];
      items[largest] = tmp;
      swaps++;
      operations++;

      yield {
        dataState: {
          kind: "array",
          items: mapArrayItems(
            items,
            { [idx]: "swapping", [largest]: "swapping" },
            sorted
          ),
          pointers: { swapped: idx, next: largest },
        },
        highlightedPseudocodeLine: 8,
        explanation: `Swapped ${items[largest].value} and ${items[idx].value} to restore max-heap property.`,
        activeIndices: [idx, largest],
        complexityCounters: { comparisons, swaps, operations },
      };

      idx = largest;
    }
  }

  for (let start = Math.floor(n / 2) - 1; start >= 0; start--) {
    yield {
      dataState: {
        kind: "array",
        items: mapArrayItems(items, { [start]: "pivot" }, sorted),
        pointers: { start },
      },
      highlightedPseudocodeLine: 2,
      explanation: `Heapify subtree rooted at index ${start} (${items[start].value}).`,
      complexityCounters: { comparisons, swaps, operations },
    };
    yield* siftDown(start, n);
  }

  for (let end = n - 1; end > 0; end--) {
    const tmp = items[0];
    items[0] = items[end];
    items[end] = tmp;
    swaps++;
    operations++;
    sorted.add(end);

    yield {
      dataState: {
        kind: "array",
        items: mapArrayItems(
          items,
          { [0]: "swapping" },
          sorted
        ),
        pointers: { root: 0, locked: end },
      },
      highlightedPseudocodeLine: [3, 4],
      explanation: `Extracted max (${items[end].value}) to sorted index ${end}; now sift down new root.`,
      activeIndices: [0, end],
      complexityCounters: { comparisons, swaps, operations },
    };

    yield* siftDown(0, end);
  }

  for (let k = 0; k < n; k++) sorted.add(k);
  yield {
    dataState: { kind: "array", items: mapArrayItems(items, {}, sorted) },
    highlightedPseudocodeLine: 1,
    explanation: `Heap Sort complete! Final array: [${items.map((x) => x.value).join(", ")}].`,
    complexityCounters: { comparisons, swaps, operations },
    phaseTag: "done",
  };
}

export const heapSortDefinition: ArrayAlgorithmDefinition = {
  slug: "heap-sort",
  title: "Heap Sort",
  phase: "A",
  category: "Sorting",
  description:
    "Turns the array into a binary max-heap in place, then repeatedly swaps the maximum root to the sorted suffix and sifts down.",
  pseudocode: PSEUDOCODE,
  timeComplexity: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n log n)",
  },
  spaceComplexity: "O(1)",
  whenToUse: [
    "When strict O(n log n) worst-case time AND O(1) auxiliary space are both required.",
    "Embedded or memory-constrained environments where Merge Sort's O(n) buffer is too costly.",
  ],
  relatedLesson: { slug: "arrays-in-memory", title: "Arrays in Contiguous Memory" },
  relatedProblems: [{ slug: "kth-largest-element", title: "K-th Largest Value" }],
  defaultInput: [31, 68, 17, 52, 84, 24, 43, 11],
  generate: heapSortGenerator,
};
