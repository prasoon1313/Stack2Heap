import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { LinearDataState, RawStep } from "../../engine/types";

interface QueueCtx {
  items: number[];
}

function makeQueueState(
  items: number[],
  highlightIdx?: number,
  state: "default" | "allocated" | "freed" | "found" | "comparing" = "default"
): LinearDataState {
  return {
    kind: "linear",
    structure: "queue",
    nodes: items.map((v, idx) => ({
      id: `q-${idx}-${v}`,
      value: v,
      state: idx === highlightIdx ? state : "default",
    })),
    headId: items.length ? `q-0-${items[0]}` : null,
    tailId: items.length ? `q-${items.length - 1}-${items[items.length - 1]}` : null,
  };
}

export const queueDefinition: InteractiveVisualizerDefinition<QueueCtx> = {
  slug: "queue",
  title: "Queue (FIFO)",
  phase: "B",
  category: "Linear Structures",
  description:
    "First-In, First-Out structure where Enqueue appends at the rear and Dequeue removes from the front.",
  pseudocode: [
    "enqueue(x): rear++; queue[rear] = x",
    "dequeue(): val = queue[front]; front++; return val",
    "peek(): return queue[front]",
    "search(x): scan front to rear",
  ],
  timeComplexity: { best: "O(1)", average: "O(1) enqueue/dequeue", worst: "O(n) search" },
  spaceComplexity: "O(n)",
  whenToUse: [
    "Breadth-First Search (BFS) level-by-level exploration.",
    "Task scheduling, message buffers, and producer-consumer pipelines.",
  ],
  relatedLesson: { slug: "linked-list-basics", title: "Linked List Basics" },
  relatedProblems: [{ slug: "count-grid-islands", title: "Count Grid Islands" }],
  legendStates: ["default", "allocated", "comparing", "found", "freed"],
  operations: [
    { id: "enqueue", label: "Enqueue", needsValue: true, valuePlaceholder: "Value" },
    { id: "dequeue", label: "Dequeue" },
    { id: "peek", label: "Peek Front" },
    { id: "search", label: "Search", needsValue: true, valuePlaceholder: "Value" },
  ],
  createInitialContext: () => ({ items: [10, 25, 40, 55] }),
  executeOperation: (ctx, opId, payload) => {
    const items = [...ctx.items];
    const steps: RawStep<LinearDataState>[] = [];

    if (opId === "init") {
      steps.push({
        dataState: makeQueueState(items),
        highlightedPseudocodeLine: 1,
        explanation: `Queue initialized with front = ${items[0]} and rear = ${items[items.length - 1]}.`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
      });
      return { nextContext: { items }, steps };
    }

    if (opId === "enqueue" || opId === "insert") {
      const val = Number(payload.value ?? Math.floor(Math.random() * 89 + 10));
      if (items.length >= 10) {
        steps.push({
          dataState: makeQueueState(items),
          highlightedPseudocodeLine: 1,
          explanation: "Queue capacity capped at 10 items in visual frame.",
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: { items }, steps };
      }
      items.push(Number.isFinite(val) ? val : 70);
      steps.push({
        dataState: makeQueueState(items, items.length - 1, "allocated"),
        highlightedPseudocodeLine: 1,
        explanation: `Enqueued ${items[items.length - 1]} at the rear in O(1).`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
      });
      return { nextContext: { items }, steps };
    }

    if (opId === "dequeue" || opId === "delete") {
      if (items.length === 0) {
        steps.push({
          dataState: makeQueueState(items),
          highlightedPseudocodeLine: 2,
          explanation: "Queue is empty; nothing to dequeue.",
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: { items }, steps };
      }
      const front = items[0];
      steps.push({
        dataState: makeQueueState(items, 0, "freed"),
        highlightedPseudocodeLine: 2,
        explanation: `Dequeuing front value ${front}.`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
      });
      items.shift();
      steps.push({
        dataState: makeQueueState(items),
        highlightedPseudocodeLine: 2,
        explanation: `Removed ${front}. ${items.length ? `New front is ${items[0]}.` : "Queue is empty."}`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
      });
      return { nextContext: { items }, steps };
    }

    if (opId === "peek") {
      steps.push({
        dataState: makeQueueState(items, 0, "found"),
        highlightedPseudocodeLine: 3,
        explanation: items.length
          ? `Front of queue is ${items[0]}.`
          : "Queue is empty.",
        complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
      });
      return { nextContext: { items }, steps };
    }

    if (opId === "search") {
      const target = Number(payload.value ?? 40);
      let comps = 0;
      for (let i = 0; i < items.length; i++) {
        comps++;
        const match = items[i] === target;
        steps.push({
          dataState: makeQueueState(items, i, match ? "found" : "comparing"),
          highlightedPseudocodeLine: 4,
          explanation: match
            ? `Found ${target} at offset ${i} from front!`
            : `Inspecting ${items[i]} != ${target}.`,
          complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
        });
        if (match) return { nextContext: { items }, steps };
      }
      steps.push({
        dataState: makeQueueState(items),
        highlightedPseudocodeLine: 4,
        explanation: `${target} was not found in the queue.`,
        complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
      });
    }

    return { nextContext: { items }, steps };
  },
};
