import type { InteractiveVisualizerDefinition } from "../engine/interactiveTypes";
import type { ArrayAlgorithmDefinition } from "../engine/types";
import { bubbleSortDefinition } from "./sorting/bubbleSort";
import { selectionSortDefinition } from "./sorting/selectionSort";
import { insertionSortDefinition } from "./sorting/insertionSort";
import { mergeSortDefinition } from "./sorting/mergeSort";
import { quickSortDefinition } from "./sorting/quickSort";
import { heapSortDefinition } from "./sorting/heapSort";
import { arrayPlaygroundDefinition } from "./linear/arrayPlayground";
import { stackDefinition } from "./linear/stack";
import { queueDefinition } from "./linear/queue";
import { linkedListDefinition } from "./linear/linkedList";
import { hashTableDefinition } from "./linear/hashTable";
import { bstDefinition } from "./trees/bst";
import { avlDefinition } from "./trees/avl";
import { heapDefinition } from "./trees/heap";
import { trieDefinition } from "./trees/trie";
import { bfsDefinition } from "./graphs/bfs";
import { dfsDefinition } from "./graphs/dfs";
import { dijkstraDefinition } from "./graphs/dijkstra";
import { topologicalSortDefinition } from "./graphs/topologicalSort";
import { unionFindDefinition } from "./graphs/unionFind";
import { memoryVisualizerDefinition } from "./memory/memoryVisualizer";

export const ARRAY_ALGORITHMS: Record<string, ArrayAlgorithmDefinition> = {
  "bubble-sort": bubbleSortDefinition,
  "selection-sort": selectionSortDefinition,
  "insertion-sort": insertionSortDefinition,
  "merge-sort": mergeSortDefinition,
  "quick-sort": quickSortDefinition,
  "heap-sort": heapSortDefinition,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const INTERACTIVE_VISUALIZERS: Record<string, InteractiveVisualizerDefinition<any>> = {
  array: arrayPlaygroundDefinition,
  stack: stackDefinition,
  queue: queueDefinition,
  "linked-list": linkedListDefinition,
  "hash-table": hashTableDefinition,
  bst: bstDefinition,
  avl: avlDefinition,
  heap: heapDefinition,
  trie: trieDefinition,
  bfs: bfsDefinition,
  dfs: dfsDefinition,
  dijkstra: dijkstraDefinition,
  "topological-sort": topologicalSortDefinition,
  "union-find": unionFindDefinition,
  "memory-visualizer": memoryVisualizerDefinition,
};

export function getArrayAlgorithm(slug: string): ArrayAlgorithmDefinition | null {
  return ARRAY_ALGORITHMS[slug] ?? null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getInteractiveVisualizer(slug: string): InteractiveVisualizerDefinition<any> | null {
  return INTERACTIVE_VISUALIZERS[slug] ?? null;
}

export interface VisualizerCatalogCard {
  slug: string;
  title: string;
  phase: "Phase A" | "Phase B" | "Phase C" | "Phase D" | "Phase E";
  category: string;
  description: string;
  href: string;
}

export const ALL_VISUALIZER_CARDS: VisualizerCatalogCard[] = [
  ...Object.values(ARRAY_ALGORITHMS).map((a) => ({
    slug: a.slug,
    title: a.title,
    phase: "Phase A" as const,
    category: a.category,
    description: a.description,
    href: `/visualizers/${a.slug}`,
  })),
  ...Object.values(INTERACTIVE_VISUALIZERS).map((v) => ({
    slug: v.slug,
    title: v.title,
    phase: `Phase ${v.phase}` as VisualizerCatalogCard["phase"],
    category: v.category,
    description: v.description,
    href: `/visualizers/${v.slug}`,
  })),
];
