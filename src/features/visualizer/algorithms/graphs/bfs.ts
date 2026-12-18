import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { ElementState, GraphDataState, RawStep } from "../../engine/types";
import {
  applyGraphEditOp,
  buildGraphState,
  createSampleUndirectedGraph,
  type GraphCtx,
} from "./graphShared";

export const bfsDefinition: InteractiveVisualizerDefinition<GraphCtx> = {
  slug: "bfs",
  title: "Breadth-First Search (BFS)",
  phase: "D",
  category: "Graphs",
  description:
    "Explores a graph layer by layer using a FIFO Queue—guaranteeing the shortest path in unweighted graphs. Drag nodes or add edges below.",
  pseudocode: [
    "queue.enqueue(start); visited.add(start)",
    "while queue not empty:",
    "  u = queue.dequeue()",
    "  for neighbor v of u:",
    "    if v not in visited:",
    "      visited.add(v); queue.enqueue(v)",
  ],
  timeComplexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)" },
  spaceComplexity: "O(V)",
  whenToUse: [
    "Shortest path in unweighted graphs or grids, and level-by-level social network distance.",
  ],
  relatedLesson: { slug: "big-o-notation", title: "Big-O & Asymptotic Complexity" },
  relatedProblems: [{ slug: "count-grid-islands", title: "Count Grid Islands" }],
  legendStates: ["default", "comparing", "visited", "found"],
  operations: [
    { id: "run", label: "Run BFS", needsValue: true, valuePlaceholder: "Start (e.g. A)" },
    { id: "add-node", label: "Add Node", needsValue: true, valuePlaceholder: "Label (e.g. G)" },
    {
      id: "add-edge",
      label: "Add Edge",
      needsValue: true,
      valuePlaceholder: "From (e.g. A)",
      needsSecondValue: true,
      secondPlaceholder: "To (e.g. F)",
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
            explanation: `Updated graph (${edited.nodes.length} nodes, ${edited.edges.length} edges). Drag nodes to rearrange.`,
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
        explanation: "Drag any node to reposition, add nodes/edges, or click Run BFS.",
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

    const visited = new Set<string>([validStart]);
    const queue: string[] = [validStart];
    const nodeStates: Record<string, ElementState> = { [validStart]: "comparing" };
    const edgeStates: Record<string, ElementState> = {};
    let ops = 1;

    steps.push({
      dataState: buildGraphState(ctx, { ...nodeStates }, { ...edgeStates }, undefined, {
        label: "Queue",
        items: [...queue],
      }),
      highlightedPseudocodeLine: 1,
      explanation: `Enqueued start node ${validStart} and marked visited.`,
      complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
    });

    while (queue.length > 0) {
      const u = queue.shift()!;
      nodeStates[u] = "found";
      ops++;

      steps.push({
        dataState: buildGraphState(ctx, { ...nodeStates }, { ...edgeStates }, undefined, {
          label: "Queue",
          items: [...queue],
        }),
        highlightedPseudocodeLine: 3,
        explanation: `Dequeued ${u}. Inspecting neighbors.`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
      });

      for (const { to, edgeId } of adj.get(u) ?? []) {
        ops++;
        if (!visited.has(to)) {
          visited.add(to);
          queue.push(to);
          nodeStates[to] = "comparing";
          edgeStates[edgeId] = "comparing";
          steps.push({
            dataState: buildGraphState(
              ctx,
              { ...nodeStates },
              { ...edgeStates },
              undefined,
              { label: "Queue", items: [...queue] }
            ),
            highlightedPseudocodeLine: [5, 6],
            explanation: `Discovered unvisited neighbor ${to} via ${u}; enqueued ${to}.`,
            complexityCounters: { comparisons: 1, swaps: 0, operations: ops },
          });
        }
      }
      nodeStates[u] = "visited";
    }

    steps.push({
      dataState: buildGraphState(ctx, nodeStates, edgeStates, undefined, {
        label: "Visited",
        items: Array.from(visited),
      }),
      highlightedPseudocodeLine: 2,
      explanation: `BFS complete! Visited ${visited.size} reachable node(s): ${Array.from(visited).join(" -> ")}.`,
      complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
    });

    return { nextContext: ctx, steps };
  },
};
