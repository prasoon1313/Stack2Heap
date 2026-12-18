import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { LinearDataState, RawStep } from "../../engine/types";

interface StackCtx {
  items: number[];
}

function makeStackState(
  items: number[],
  highlightTop?: "comparing" | "found" | "allocated" | "freed"
): LinearDataState {
  return {
    kind: "linear",
    structure: "stack",
    nodes: items.map((v, idx) => ({
      id: `stk-${idx}-${v}`,
      value: v,
      state: idx === items.length - 1 && highlightTop ? highlightTop : "default",
    })),
    tailId: items.length ? `stk-${items.length - 1}-${items[items.length - 1]}` : null,
  };
}

export const stackDefinition: InteractiveVisualizerDefinition<StackCtx> = {
  slug: "stack",
  title: "Stack (LIFO)",
  phase: "B",
  category: "Linear Structures",
  description:
    "Last-In, First-Out container where Push, Pop, and Peek all operate in O(1) at the top pointer.",
  pseudocode: [
    "push(x): top++; stack[top] = x",
    "pop(): val = stack[top]; top--; return val",
    "peek(): return stack[top]",
    "search(x): scan top down to 0",
  ],
  timeComplexity: { best: "O(1)", average: "O(1) push/pop/peek", worst: "O(n) search" },
  spaceComplexity: "O(n)",
  whenToUse: [
    "Function call frames, undo history, expression parsing, and DFS traversal.",
    "Monotonic stack patterns for next-greater/warmer element queries.",
  ],
  relatedLesson: { slug: "pointers-and-memory", title: "Pointers, Addresses & Stack vs Heap" },
  relatedProblems: [
    { slug: "balanced-brackets", title: "Balanced Brackets" },
    { slug: "next-warmer-day", title: "Next Warmer Day" },
  ],
  legendStates: ["default", "allocated", "comparing", "found", "freed"],
  operations: [
    { id: "push", label: "Push", needsValue: true, valuePlaceholder: "Value" },
    { id: "pop", label: "Pop" },
    { id: "peek", label: "Peek Top" },
    { id: "search", label: "Search", needsValue: true, valuePlaceholder: "Value" },
  ],
  createInitialContext: () => ({ items: [12, 27, 45] }),
  executeOperation: (ctx, opId, payload) => {
    const items = [...ctx.items];
    const steps: RawStep<LinearDataState>[] = [];

    if (opId === "init") {
      steps.push({
        dataState: makeStackState(items),
        highlightedPseudocodeLine: 1,
        explanation: `Stack initialized with ${items.length} elements (top = ${items[items.length - 1]}).`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
      });
      return { nextContext: { items }, steps };
    }

    if (opId === "push" || opId === "insert") {
      const val = Number(payload.value ?? Math.floor(Math.random() * 89 + 10));
      if (items.length >= 10) {
        steps.push({
          dataState: makeStackState(items),
          highlightedPseudocodeLine: 1,
          explanation: "Stack overflow guard: max 10 items in visual frame.",
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: { items }, steps };
      }
      items.push(Number.isFinite(val) ? val : 64);
      steps.push({
        dataState: makeStackState(items, "allocated"),
        highlightedPseudocodeLine: 1,
        explanation: `Pushed ${items[items.length - 1]} onto the top of the stack in O(1).`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
      });
      return { nextContext: { items }, steps };
    }

    if (opId === "pop" || opId === "delete") {
      if (items.length === 0) {
        steps.push({
          dataState: makeStackState(items),
          highlightedPseudocodeLine: 2,
          explanation: "Stack underflow: stack is empty.",
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: { items }, steps };
      }
      const popped = items[items.length - 1];
      steps.push({
        dataState: makeStackState(items, "freed"),
        highlightedPseudocodeLine: 2,
        explanation: `Popping top value ${popped} from index ${items.length - 1}.`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
      });
      items.pop();
      steps.push({
        dataState: makeStackState(items),
        highlightedPseudocodeLine: 2,
        explanation: `Popped ${popped}. ${items.length ? `New top is ${items[items.length - 1]}.` : "Stack is now empty."}`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
      });
      return { nextContext: { items }, steps };
    }

    if (opId === "peek") {
      steps.push({
        dataState: makeStackState(items, "found"),
        highlightedPseudocodeLine: 3,
        explanation: items.length
          ? `Top element is ${items[items.length - 1]} (O(1) read without removing).`
          : "Stack is empty.",
        complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
      });
      return { nextContext: { items }, steps };
    }

    if (opId === "search") {
      const target = Number(payload.value ?? 27);
      let comps = 0;
      for (let i = items.length - 1; i >= 0; i--) {
        comps++;
        const match = items[i] === target;
        steps.push({
          dataState: {
            kind: "linear",
            structure: "stack",
            nodes: items.map((v, idx) => ({
              id: `stk-${idx}-${v}`,
              value: v,
              state: idx === i ? (match ? "found" : "comparing") : "default",
            })),
          },
          highlightedPseudocodeLine: 4,
          explanation: match
            ? `Found ${target} at depth ${items.length - 1 - i} from top!`
            : `Checked ${items[i]} != ${target}, moving down.`,
          complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
        });
        if (match) return { nextContext: { items }, steps };
      }
      steps.push({
        dataState: makeStackState(items),
        highlightedPseudocodeLine: 4,
        explanation: `${target} is not in the stack.`,
        complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
      });
    }

    return { nextContext: { items }, steps };
  },
};
