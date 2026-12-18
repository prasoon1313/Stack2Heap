import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { LinearDataState, LinearNode, RawStep } from "../../engine/types";

interface LinkedListCtx {
  values: number[];
  mode: "singly" | "doubly";
}

function makeListState(
  values: number[],
  mode: "singly" | "doubly",
  highlightIdx?: number,
  state: LinearNode["state"] = "default"
): LinearDataState {
  const nodes: LinearNode[] = values.map((v, idx) => ({
    id: `ll-${idx}-${v}`,
    value: v,
    state: idx === highlightIdx ? state : "default",
    nextId: idx < values.length - 1 ? `ll-${idx + 1}-${values[idx + 1]}` : null,
    prevId:
      mode === "doubly" && idx > 0 ? `ll-${idx - 1}-${values[idx - 1]}` : null,
  }));

  return {
    kind: "linear",
    structure: mode === "doubly" ? "doubly-list" : "singly-list",
    nodes,
    headId: nodes[0]?.id ?? null,
    tailId: nodes[nodes.length - 1]?.id ?? null,
  };
}

export const linkedListDefinition: InteractiveVisualizerDefinition<LinkedListCtx> =
  {
    slug: "linked-list",
    title: "Linked List (Singly & Doubly)",
    phase: "B",
    category: "Linear Structures",
    description:
      "Heap-allocated nodes linked via next (and optional prev) pointers—O(1) head/tail insertion with O(n) traversal search.",
    pseudocode: [
      "insertHead(v): node.next = head; head = node",
      "insertTail(v): tail.next = node; tail = node",
      "delete(v): walk prev->curr; if curr.val == v: prev.next = curr.next",
      "search(v): cur = head; while cur: if cur.val == v return cur",
    ],
    timeComplexity: {
      best: "O(1) head/tail insert",
      average: "O(n) search/delete",
      worst: "O(n)",
    },
    spaceComplexity: "O(n)",
    whenToUse: [
      "O(1) splice/insert/delete when you already hold a node pointer (e.g., LRU Cache with Doubly Linked List).",
      "Dynamic collections where contiguous reallocation would be costly.",
    ],
    relatedLesson: { slug: "linked-list-basics", title: "Linked List Basics" },
    relatedProblems: [
      { slug: "reverse-linked-list", title: "Reverse Linked Sequence" },
      { slug: "linked-list-cycle", title: "Linked List Cycle Check" },
    ],
    legendStates: ["default", "allocated", "comparing", "found", "freed"],
    modes: [
      { id: "singly", label: "Singly Linked" },
      { id: "doubly", label: "Doubly Linked" },
    ],
    operations: [
      { id: "insert-head", label: "Insert Head", needsValue: true, valuePlaceholder: "Val" },
      { id: "insert-tail", label: "Insert Tail", needsValue: true, valuePlaceholder: "Val" },
      { id: "delete", label: "Delete Val", needsValue: true, valuePlaceholder: "Val" },
      { id: "search", label: "Search", needsValue: true, valuePlaceholder: "Val" },
    ],
    createInitialContext: () => ({ values: [12, 24, 36, 48], mode: "singly" }),
    executeOperation: (ctx, opId, payload) => {
      const mode =
        payload.mode === "doubly" || payload.mode === "singly"
          ? payload.mode
          : ctx.mode;
      const values = [...ctx.values];
      const steps: RawStep<LinearDataState>[] = [];

      if (opId === "init" || opId === "mode-change") {
        steps.push({
          dataState: makeListState(values, mode),
          highlightedPseudocodeLine: 1,
          explanation: `${mode === "doubly" ? "Doubly" : "Singly"} Linked List with ${values.length} nodes.`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: { values, mode }, steps };
      }

      const rawVal = Number(payload.value);
      const val = Number.isFinite(rawVal) ? rawVal : 60;

      if (opId === "insert-head") {
        if (values.length >= 8) {
          steps.push({
            dataState: makeListState(values, mode),
            highlightedPseudocodeLine: 1,
            explanation: "Capped at 8 nodes for clear pointer arrows.",
            complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
          });
          return { nextContext: { values, mode }, steps };
        }
        values.unshift(val);
        steps.push({
          dataState: makeListState(values, mode, 0, "allocated"),
          highlightedPseudocodeLine: 1,
          explanation: `Allocated node(${val}), linked node.next -> previous head, updated head in O(1).`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
        });
        return { nextContext: { values, mode }, steps };
      }

      if (opId === "insert-tail" || opId === "insert") {
        if (values.length >= 8) {
          steps.push({
            dataState: makeListState(values, mode),
            highlightedPseudocodeLine: 2,
            explanation: "Capped at 8 nodes for clear pointer arrows.",
            complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
          });
          return { nextContext: { values, mode }, steps };
        }
        values.push(val);
        steps.push({
          dataState: makeListState(values, mode, values.length - 1, "allocated"),
          highlightedPseudocodeLine: 2,
          explanation: `Linked tail.next -> new node(${val}) and advanced tail pointer.`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
        });
        return { nextContext: { values, mode }, steps };
      }

      if (opId === "search" || opId === "delete") {
        let comps = 0;
        const line = opId === "search" ? 4 : 3;
        for (let i = 0; i < values.length; i++) {
          comps++;
          const match = values[i] === val;
          steps.push({
            dataState: makeListState(
              values,
              mode,
              i,
              match ? (opId === "delete" ? "freed" : "found") : "comparing"
            ),
            highlightedPseudocodeLine: line,
            explanation: match
              ? opId === "delete"
                ? `Found node(${val}) at hop ${i}; rewiring predecessor pointer to bypass it.`
                : `Found ${val} after ${i} pointer hop${i === 1 ? "" : "s"}!`
              : `Hop ${i}: node(${values[i]}) != ${val}, following next pointer.`,
            complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
          });
          if (match) {
            if (opId === "delete") {
              values.splice(i, 1);
              steps.push({
                dataState: makeListState(values, mode),
                highlightedPseudocodeLine: 3,
                explanation: `Deleted node(${val}) and freed its memory.`,
                complexityCounters: {
                  comparisons: comps,
                  swaps: 0,
                  operations: comps + 1,
                },
              });
            }
            return { nextContext: { values, mode }, steps };
          }
        }
        steps.push({
          dataState: makeListState(values, mode),
          highlightedPseudocodeLine: line,
          explanation: `Reached NULL without finding ${val}.`,
          complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
        });
      }

      return { nextContext: { values, mode }, steps };
    },
  };
