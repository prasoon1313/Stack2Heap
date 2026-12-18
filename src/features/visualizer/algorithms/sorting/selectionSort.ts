import type {
  ArrayAlgorithmDefinition,
  ArrayDataState,
  RawStep,
} from "../../engine/types";
import { createArrayItems, mapArrayItems } from "./helpers";

const PSEUDOCODE = [
  "procedure selectionSort(arr):",
  "  n = length(arr)",
  "  for i = 0 to n - 2:",
  "    minIdx = i",
  "    for j = i + 1 to n - 1:",
  "      if arr[j] < arr[minIdx]:",
  "        minIdx = j",
  "    if minIdx != i:",
  "      swap(arr[i], arr[minIdx])",
  "  return arr",
];

export function* selectionSortGenerator(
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
    explanation: `Starting Selection Sort on ${n} elements. Each pass picks the smallest remaining value.`,
    complexityCounters: { comparisons, swaps, operations },
  };

  for (let i = 0; i < n - 1; i++) {
    let minIdx = i;

    yield {
      dataState: {
        kind: "array",
        items: mapArrayItems(items, { [minIdx]: "pivot" }, sorted),
        pointers: { i, min: minIdx },
      },
      highlightedPseudocodeLine: [3, 4],
      explanation: `Pass ${i + 1}: assume index ${i} (${items[i].value}) is the minimum.`,
      complexityCounters: { comparisons, swaps, operations },
    };

    for (let j = i + 1; j < n; j++) {
      comparisons++;
      operations++;

      yield {
        dataState: {
          kind: "array",
          items: mapArrayItems(
            items,
            { [minIdx]: "pivot", [j]: "comparing" },
            sorted
          ),
          pointers: { min: minIdx, j },
        },
        highlightedPseudocodeLine: 6,
        explanation: `Compare candidate arr[${j}] (${items[j].value}) with current min arr[${minIdx}] (${items[minIdx].value}).`,
        activeIndices: [minIdx, j],
        complexityCounters: { comparisons, swaps, operations },
      };

      if (items[j].value < items[minIdx].value) {
        minIdx = j;
        yield {
          dataState: {
            kind: "array",
            items: mapArrayItems(items, { [minIdx]: "pivot" }, sorted),
            pointers: { i, min: minIdx },
          },
          highlightedPseudocodeLine: 7,
          explanation: `Found new minimum ${items[minIdx].value} at index ${minIdx}.`,
          activeIndices: [minIdx],
          complexityCounters: { comparisons, swaps, operations },
        };
      }
    }

    if (minIdx !== i) {
      const tmp = items[i];
      items[i] = items[minIdx];
      items[minIdx] = tmp;
      swaps++;
      operations++;

      yield {
        dataState: {
          kind: "array",
          items: mapArrayItems(
            items,
            { [i]: "swapping", [minIdx]: "swapping" },
            sorted
          ),
          pointers: { i, min: minIdx },
        },
        highlightedPseudocodeLine: 9,
        explanation: `Swapped index ${i} and index ${minIdx} to lock ${items[i].value} at the front of the unsorted suffix.`,
        activeIndices: [i, minIdx],
        complexityCounters: { comparisons, swaps, operations },
      };
    }

    sorted.add(i);
    yield {
      dataState: {
        kind: "array",
        items: mapArrayItems(items, {}, sorted),
      },
      highlightedPseudocodeLine: 3,
      explanation: `End of pass ${i + 1}: index ${i} (${items[i].value}) is now sorted.`,
      complexityCounters: { comparisons, swaps, operations },
      phaseTag: `pass-${i + 1}`,
    };
  }

  for (let k = 0; k < n; k++) sorted.add(k);
  yield {
    dataState: { kind: "array", items: mapArrayItems(items, {}, sorted) },
    highlightedPseudocodeLine: 10,
    explanation: `Selection Sort complete! Final array: [${items.map((x) => x.value).join(", ")}].`,
    complexityCounters: { comparisons, swaps, operations },
    phaseTag: "done",
  };
}

export const selectionSortDefinition: ArrayAlgorithmDefinition = {
  slug: "selection-sort",
  title: "Selection Sort",
  phase: "A",
  category: "Sorting",
  description:
    "Scans the unsorted suffix to find the minimum element and swaps it into the next sorted slot—minimizing total writes to at most n - 1 swaps.",
  pseudocode: PSEUDOCODE,
  timeComplexity: { best: "O(n²)", average: "O(n²)", worst: "O(n²)" },
  spaceComplexity: "O(1)",
  whenToUse: [
    "When memory writes/swaps are expensive (e.g., EEPROM/flash storage) since it performs at most n - 1 swaps.",
    "Small arrays where simplicity outweighs O(n log n) scaling.",
  ],
  relatedLesson: { slug: "big-o-notation", title: "Big-O & Asymptotic Complexity" },
  relatedProblems: [{ slug: "sorted-pair-target", title: "Sorted Pair Target" }],
  defaultInput: [54, 21, 79, 14, 63, 35, 8, 46],
  generate: selectionSortGenerator,
};
