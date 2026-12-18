import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { ElementState, GraphDataState, RawStep } from "../../engine/types";
import {
  applyGraphEditOp,
  buildGraphState,
  createSampleUndirectedGraph,
  type GraphCtx,
} from "./graphShared";

export const dfsDefinition: InteractiveVisualizerDefinition<GraphCtx> = {
  slug: "dfs",
  title: "Depth-First Search (DFS)",
  phase: "D",
  category: "Graphs",
  description:
    "Plunges as deep as possible along each branch before backtracking via recursion or an explicit stack.",
  pseudocode: [
    "procedure dfs(u):",
    "  visited.add(u)",
    "  for neighbor v of u:",
    "    if v not in visited:",
    "      dfs(v)",
  ],
  timeComplexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)" },
  spaceComplexity: "O(V)",
  whenToUse: [
    "Cycle detection, connected components, topological ordering, and backtracking puzzles.",
  ],
  relatedLesson: { slug: "big-o-notation", title: "Big-O & Asymptotic Complexity" },
  relatedProblems: [
    { slug: "power-set-subsets", title: "All Unique Subsets" },
    { slug: "count-grid-islands", title: "Count Grid Islands" },
  ],
  legendStates: ["default", "comparing", "visited", "found"],
  operations: [
    { id: "run", label: "Run DFS", needsValue: true, valuePlaceholder: "Start (e.g. A)" },
    { id: "add-node", label: "Add Node", needsValue: true, valuePlaceholder: "Label (e.g. G)" },
    {
      id: "add-edge",
      label: "Add Edge",
      needsValue: true,
      valuePlaceholder: "From",
      needsSecondValue: true,
      secondPlaceholder: "To",
    },
  ],
  createInitialContext: () => createSampleUndirectedGraph(false),
  executeOperation: (ctx, opId, payload) => {
    const edited = applyGraphEditOp(ctx, opId, payload);
    if (edited) {
      return {
        nextContext: edited,
        steps: [
          {
            dataState: buildGraphState(edited),
            highlightedPseudocodeLine: 1,
            explanation: `Updated graph (${edited.nodes.length} nodes, ${edited.edges.length} edges).`,
            complexityCounters: { comparisons: 0, swaps: 0, operations: 1 },
          },
        ],
      };
    }

    const steps: RawStep<GraphDataState>[] = [];
    if (opId === "init") {
      steps.push({
        dataState: buildGraphState(ctx),
        highlightedPseudocodeLine: 1,
        explanation: "Drag nodes or add edges, then click Run DFS.",
        complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
      });
      return { nextContext: ctx, steps };
    }

    const start = (payload.value || ctx.nodes[0]?.id || "A").trim().toUpperCase();
    const validStart = ctx.nodes.some((n) => n.id === start)
      ? start
      : ctx.nodes[0]?.id ?? "A";

    const adj = new Map<string, { to: string; edgeId: string }[]>();
    for (const n of ctx.nodes) adj.set(n.id, []);
    for (const e of ctx.edges) {
      adj.get(e.from)?.push({ to: e.to, edgeId: e.id });
      if (!ctx.directed) adj.get(e.to)?.push({ to: e.from, edgeId: e.id });
    }

    const visited = new Set<string>();
    const order: string[] = [];
    const nodeStates: Record<string, ElementState> = {};
    const edgeStates: Record<string, ElementState> = {};
    let ops = 0;

    function visit(u: string) {
      visited.add(u);
      order.push(u);
      nodeStates[u] = "found";
      ops++;
      steps.push({
        dataState: buildGraphState(ctx, { ...nodeStates }, { ...edgeStates }, undefined, {
          label: "DFS Order",
          items: [...order],
        }),
        highlightedPseudocodeLine: 2,
        explanation: `Enter dfs(${u}) and mark ${u} visited.`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
      });

      for (const { to, edgeId } of adj.get(u) ?? []) {
        ops++;
        if (!visited.has(to)) {
          edgeStates[edgeId] = "comparing";
          nodeStates[u] = "visited";
          steps.push({
            dataState: buildGraphState(ctx, { ...nodeStates }, { ...edgeStates }, undefined, {
              label: "DFS Order",
              items: [...order],
            }),
            highlightedPseudocodeLine: [4, 5],
            explanation: `Edge ${u} -> ${to} leads to unvisited node ${to}; recursing deeper.`,
            complexityCounters: { comparisons: 1, swaps: 0, operations: ops },
          });
          visit(to);
        }
      }
      nodeStates[u] = "visited";
    }

    visit(validStart);
    steps.push({
      dataState: buildGraphState(ctx, nodeStates, edgeStates, undefined, {
        label: "DFS Order",
        items: order,
      }),
      highlightedPseudocodeLine: 1,
      explanation: `DFS complete! Traversal order: ${order.join(" -> ")}.`,
      complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
    });

    return { nextContext: ctx, steps };
  },
};
