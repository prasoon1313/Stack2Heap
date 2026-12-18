import type {
  ArrayAlgorithmDefinition,
  ArrayDataState,
  ArrayItem,
  ElementState,
  RawStep,
} from "../../engine/types";

const PSEUDOCODE = [
  "procedure bubbleSort(arr):",
  "  n = length(arr)",
  "  for i = 0 to n - 2:",
  "    swapped = false",
  "    for j = 0 to n - i - 2:",
  "      if arr[j] > arr[j + 1]:",
  "        swap(arr[j], arr[j + 1])",
  "        swapped = true",
  "    if not swapped: break",
  "  return arr",
];

function cloneItems(
  items: ArrayItem[],
  overrides: Record<number, ElementState> = {},
  sortedFrom?: number
): ArrayItem[] {
  return items.map((item, idx) => {
    let state: ElementState = "default";
    if (sortedFrom !== undefined && idx >= sortedFrom) {
      state = "sorted";
    }
    if (overrides[idx]) {
      state = overrides[idx];
    }
    return { ...item, state };
  });
}

/**
 * Deterministic generator for Bubble Sort with early-exit optimization.
 */
export function* bubbleSortGenerator(
  input: number[]
): Generator<RawStep<ArrayDataState>, void, unknown> {
  const items: ArrayItem[] = input.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    state: "default",
  }));

  const n = items.length;
  let comparisons = 0;
  let swaps = 0;
  let operations = 0;

  yield {
    dataState: { kind: "array", items: cloneItems(items) },
    highlightedPseudocodeLine: 1,
    explanation: `Starting Bubble Sort on ${n} element${n === 1 ? "" : "s"}. Larger values bubble toward the end on each pass.`,
    complexityCounters: { comparisons, swaps, operations },
  };

  if (n <= 1) {
    yield {
      dataState: {
        kind: "array",
        items: cloneItems(items, {}, 0),
      },
      highlightedPseudocodeLine: 10,
      explanation: "Array has fewer than 2 elements, so it is already sorted.",
      complexityCounters: { comparisons, swaps, operations },
      phaseTag: "done",
    };
    return;
  }

  let sortedFrom = n;

  for (let i = 0; i < n - 1; i++) {
    let swapped = false;

    yield {
      dataState: {
        kind: "array",
        items: cloneItems(items, {}, sortedFrom),
        pointers: { i },
      },
      highlightedPseudocodeLine: [3, 4],
      explanation: `Pass ${i + 1}: scanning unsorted prefix indices 0..${n - i - 1}.`,
      complexityCounters: { comparisons, swaps, operations },
    };

    for (let j = 0; j < n - i - 1; j++) {
      comparisons++;
      operations++;

      yield {
        dataState: {
          kind: "array",
          items: cloneItems(
            items,
            { [j]: "comparing", [j + 1]: "comparing" },
            sortedFrom
          ),
          pointers: { j, "j+1": j + 1 },
        },
        highlightedPseudocodeLine: 6,
        explanation: `Compare arr[${j}] (${items[j].value}) and arr[${j + 1}] (${items[j + 1].value}).`,
        activeIndices: [j, j + 1],
        complexityCounters: { comparisons, swaps, operations },
      };

      if (items[j].value > items[j + 1].value) {
        const tmp = items[j];
        items[j] = items[j + 1];
        items[j + 1] = tmp;
        swapped = true;
        swaps++;
        operations++;

        yield {
          dataState: {
            kind: "array",
            items: cloneItems(
              items,
              { [j]: "swapping", [j + 1]: "swapping" },
              sortedFrom
            ),
            pointers: { j, "j+1": j + 1 },
          },
          highlightedPseudocodeLine: [7, 8],
          explanation: `${items[j + 1].value} > ${items[j].value} — swapped them so the larger value moves right.`,
          activeIndices: [j, j + 1],
          complexityCounters: { comparisons, swaps, operations },
        };
      }
    }

    sortedFrom = n - i - 1;

    if (!swapped) {
      yield {
        dataState: {
          kind: "array",
          items: cloneItems(items, {}, 0),
        },
        highlightedPseudocodeLine: 9,
        explanation: `No swaps occurred during pass ${i + 1} — early exit! Every remaining element is already in order.`,
        complexityCounters: { comparisons, swaps, operations },
        phaseTag: `pass-${i + 1}`,
      };
      break;
    }

    yield {
      dataState: {
        kind: "array",
        items: cloneItems(items, {}, sortedFrom),
      },
      highlightedPseudocodeLine: 3,
      explanation: `End of pass ${i + 1}: ${items[sortedFrom].value} is locked in its final sorted position at index ${sortedFrom}.`,
      complexityCounters: { comparisons, swaps, operations },
      phaseTag: `pass-${i + 1}`,
    };
  }

  yield {
    dataState: {
      kind: "array",
      items: cloneItems(items, {}, 0),
    },
    highlightedPseudocodeLine: 10,
    explanation: `Bubble Sort complete! Final array: [${items.map((x) => x.value).join(", ")}].`,
    complexityCounters: { comparisons, swaps, operations },
    phaseTag: "done",
  };
}

export const bubbleSortDefinition: ArrayAlgorithmDefinition = {
  slug: "bubble-sort",
  title: "Bubble Sort",
  phase: "A",
  category: "Sorting",
  description:
    "Repeatedly compares adjacent elements and swaps them if they are out of order, bubbling the largest remaining value to the end on every pass.",
  pseudocode: PSEUDOCODE,
  timeComplexity: {
    best: "O(n)",
    average: "O(n²)",
    worst: "O(n²)",
  },
  spaceComplexity: "O(1)",
  whenToUse: [
    "Teaching comparison-based sorting and invariant reasoning.",
    "Tiny or nearly-sorted arrays where the early-exit flag finishes in one linear pass.",
    "Avoid for large unsorted datasets; prefer Merge Sort, Quick Sort, or Heap Sort.",
  ],
  relatedLesson: {
    slug: "big-o-notation",
    title: "Big-O & Asymptotic Complexity",
  },
  relatedProblems: [
    { slug: "sort-colors", title: "Three-Way Array Partition" },
  ],
  defaultInput: [42, 18, 75, 29, 64, 12, 53, 37],
  generate: bubbleSortGenerator,
};
