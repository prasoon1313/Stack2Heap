import type {
  ArrayAlgorithmDefinition,
  ArrayDataState,
  RawStep,
} from "../../engine/types";
import { createArrayItems, mapArrayItems } from "./helpers";

const PSEUDOCODE = [
  "procedure insertionSort(arr):",
  "  for i = 1 to length(arr) - 1:",
  "    key = arr[i]",
  "    j = i - 1",
  "    while j >= 0 and arr[j] > key:",
  "      arr[j + 1] = arr[j]",
  "      j = j - 1",
  "    arr[j + 1] = key",
  "  return arr",
];

export function* insertionSortGenerator(
  input: number[]
): Generator<RawStep<ArrayDataState>, void, unknown> {
  const items = createArrayItems(input);
  const n = items.length;
  let comparisons = 0;
  let swaps = 0;
  let operations = 0;

  const prefixSorted = (upto: number) =>
    new Set(Array.from({ length: Math.max(0, upto) }, (_, idx) => idx));

  yield {
    dataState: {
      kind: "array",
      items: mapArrayItems(items, {}, prefixSorted(n > 0 ? 1 : 0)),
    },
    highlightedPseudocodeLine: 1,
    explanation: `Starting Insertion Sort on ${n} elements. Index 0 begins as a 1-element sorted prefix.`,
    complexityCounters: { comparisons, swaps, operations },
  };

  for (let i = 1; i < n; i++) {
    const keyItem = items[i];
    let j = i - 1;

    yield {
      dataState: {
        kind: "array",
        items: mapArrayItems(items, { [i]: "pivot" }, prefixSorted(i)),
        pointers: { i, j },
      },
      highlightedPseudocodeLine: [2, 3, 4],
      explanation: `Pick key = ${keyItem.value} at index ${i} and insert it into the sorted prefix [0..${i - 1}].`,
      activeIndices: [i],
      complexityCounters: { comparisons, swaps, operations },
    };

    while (j >= 0) {
      comparisons++;
      operations++;

      yield {
        dataState: {
          kind: "array",
          items: mapArrayItems(
            items,
            { [j]: "comparing", [j + 1]: "pivot" },
            prefixSorted(i)
          ),
          pointers: { j, "j+1": j + 1 },
        },
        highlightedPseudocodeLine: 5,
        explanation: `Compare arr[${j}] (${items[j].value}) against key (${keyItem.value}).`,
        activeIndices: [j, j + 1],
        complexityCounters: { comparisons, swaps, operations },
      };

      if (items[j].value > keyItem.value) {
        items[j + 1] = items[j];
        items[j] = keyItem;
        swaps++;
        operations++;

        yield {
          dataState: {
            kind: "array",
            items: mapArrayItems(
              items,
              { [j]: "swapping", [j + 1]: "swapping" },
              prefixSorted(i)
            ),
            pointers: { j, "j+1": j + 1 },
          },
          highlightedPseudocodeLine: [6, 7],
          explanation: `Shift ${items[j + 1].value} right to index ${j + 1} so key ${keyItem.value} moves left to index ${j}.`,
          activeIndices: [j, j + 1],
          complexityCounters: { comparisons, swaps, operations },
        };
        j--;
      } else {
        break;
      }
    }

    yield {
      dataState: {
        kind: "array",
        items: mapArrayItems(items, {}, prefixSorted(i + 1)),
      },
      highlightedPseudocodeLine: 8,
      explanation: `Prefix [0..${i}] is now sorted with ${keyItem.value} placed at index ${j + 1}.`,
      complexityCounters: { comparisons, swaps, operations },
      phaseTag: `pass-${i}`,
    };
  }

  yield {
    dataState: { kind: "array", items: mapArrayItems(items, {}, prefixSorted(n)) },
    highlightedPseudocodeLine: 9,
    explanation: `Insertion Sort complete! Final array: [${items.map((x) => x.value).join(", ")}].`,
    complexityCounters: { comparisons, swaps, operations },
    phaseTag: "done",
  };
}

export const insertionSortDefinition: ArrayAlgorithmDefinition = {
  slug: "insertion-sort",
  title: "Insertion Sort",
  phase: "A",
  category: "Sorting",
  description:
    "Grows a sorted prefix one item at a time by shifting larger elements right—extremely fast on nearly-sorted or small arrays.",
  pseudocode: PSEUDOCODE,
  timeComplexity: { best: "O(n)", average: "O(n²)", worst: "O(n²)" },
  spaceComplexity: "O(1)",
  whenToUse: [
    "Nearly-sorted streams or online data arriving one element at a time.",
    "Small subarrays (e.g., as the base case inside hybrid Timsort/Introsort).",
  ],
  relatedLesson: { slug: "arrays-in-memory", title: "Arrays in Contiguous Memory" },
  relatedProblems: [{ slug: "sorted-pair-target", title: "Sorted Pair Target" }],
  defaultInput: [38, 17, 62, 24, 9, 49, 71, 31],
  generate: insertionSortGenerator,
};
