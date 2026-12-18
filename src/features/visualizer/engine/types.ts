export type ElementState =
  | "default"
  | "comparing"
  | "swapping"
  | "sorted"
  | "visited"
  | "found"
  | "pivot"
  | "allocated"
  | "freed";

export interface ComplexityCounters {
  comparisons: number;
  swaps: number;
  operations: number;
}

export interface ArrayItem {
  id: string;
  value: number;
  state: ElementState;
}

export interface ArrayDataState {
  kind: "array";
  items: ArrayItem[];
  pointers?: Record<string, number>;
}

export interface LinearNode {
  id: string;
  value: string | number;
  state: ElementState;
  nextId?: string | null;
  prevId?: string | null;
}

export interface LinearDataState {
  kind: "linear";
  structure: "array" | "stack" | "queue" | "singly-list" | "doubly-list";
  nodes: LinearNode[];
  headId?: string | null;
  tailId?: string | null;
}

export interface HashTableBucket {
  index: number;
  entries: {
    id: string;
    key: string;
    value: string;
    state: ElementState;
  }[];
}

export interface HashTableDataState {
  kind: "hash-table";
  mode: "chaining" | "open-addressing";
  buckets: HashTableBucket[];
}

export interface TreeNodeView {
  id: string;
  label: string;
  x: number;
  y: number;
  balanceFactor?: number;
  isEndOfWord?: boolean;
  state: ElementState;
}

export interface TreeEdgeView {
  id: string;
  from: string;
  to: string;
  label?: string;
  state: ElementState;
}

export interface TreeDataState {
  kind: "tree";
  variant: "bst" | "avl" | "heap" | "trie";
  nodes: TreeNodeView[];
  edges: TreeEdgeView[];
  traversalOutput?: string[];
}

export interface GraphNodeView {
  id: string;
  label: string;
  x: number;
  y: number;
  distance?: number | string;
  state: ElementState;
}

export interface GraphEdgeView {
  id: string;
  from: string;
  to: string;
  weight?: number;
  state: ElementState;
}

export interface GraphDataState {
  kind: "graph";
  directed: boolean;
  weighted: boolean;
  nodes: GraphNodeView[];
  edges: GraphEdgeView[];
  auxiliary?: {
    label: string;
    items: string[];
  };
}

export interface MemoryVariable {
  name: string;
  type: string;
  address: string;
  value: string;
  pointsToId?: string;
  state: ElementState;
}

export interface StackFrameView {
  id: string;
  fnName: string;
  variables: MemoryVariable[];
}

export interface HeapBlockView {
  id: string;
  address: string;
  sizeBytes: number;
  value: string;
  label?: string;
  freed: boolean;
  state: ElementState;
}

export interface MemoryDataState {
  kind: "memory";
  stackFrames: StackFrameView[];
  heapBlocks: HeapBlockView[];
  stdout: string[];
}

export type VisualizerDataState =
  | ArrayDataState
  | LinearDataState
  | HashTableDataState
  | TreeDataState
  | GraphDataState
  | MemoryDataState;

export interface Step<T extends VisualizerDataState = VisualizerDataState> {
  index: number;
  dataState: T;
  highlightedPseudocodeLine: number | number[];
  explanation: string;
  activeIndices?: number[];
  activeNodes?: string[];
  activeEdges?: string[];
  complexityCounters: ComplexityCounters;
  phaseTag?: string;
}

export type RawStep<T extends VisualizerDataState = VisualizerDataState> = Omit<
  Step<T>,
  "index"
>;

export type VisualizerPhase = "A" | "B" | "C" | "D" | "E";

export interface ArrayAlgorithmDefinition {
  slug: string;
  title: string;
  phase: VisualizerPhase;
  category: "Sorting";
  description: string;
  pseudocode: string[];
  timeComplexity: {
    best: string;
    average: string;
    worst: string;
  };
  spaceComplexity: string;
  whenToUse: string[];
  relatedLesson?: { slug: string; title: string };
  relatedProblems?: { slug: string; title: string }[];
  defaultInput: number[];
  generate: (input: number[]) => Generator<RawStep<ArrayDataState>, void, unknown>;
}
