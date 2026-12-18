import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { ElementState, GraphDataState, RawStep } from "../../engine/types";
import {
  applyGraphEditOp,
  buildGraphState,
  createSampleUndirectedGraph,
  type GraphCtx,
} from "./graphShared";

export const dijkstraDefinition: InteractiveVisualizerDefinition<GraphCtx> = {
  slug: "dijkstra",
  title: "Dijkstra's Shortest Path",
  phase: "D",
  category: "Graphs",
  description:
    "Greedily settles the closest unvisited node and relaxes outgoing weighted edges to find shortest paths from a source.",
  pseudocode: [
    "dist[source] = 0; others = INF",
    "while unvisited nodes remain:",
    "  u = unvisited node with smallest dist[u]",
    "  for edge (u, v, w):",
    "    if dist[u] + w < dist[v]:",
    "      dist[v] = dist[u] + w",
  ],
  timeComplexity: {
    best: "O((V + E) log V)",
    average: "O((V + E) log V)",
    worst: "O((V + E) log V)",
  },
  spaceComplexity: "O(V + E)",
  whenToUse: [
    "Single-source shortest paths in weighted graphs with non-negative edge weights.",
  ],
  relatedLesson: { slug: "big-o-notation", title: "Big-O & Asymptotic Complexity" },
  legendStates: ["default", "comparing", "found", "visited"],
  operations: [
    { id: "run", label: "Run Dijkstra", needsValue: true, valuePlaceholder: "Start (e.g. A)" },
    { id: "add-node", label: "Add Node", needsValue: true, valuePlaceholder: "Label" },
    {
      id: "add-edge",
      label: "Add Weighted Edge",
      needsValue: true,
      valuePlaceholder: "From",
      needsSecondValue: true,
      secondPlaceholder: "To Weight (e.g. F 5)",
    },
  ],
  createInitialContext: () => createSampleUndirectedGraph(true),
  executeOperation: (ctx, opId, payload) => {
    const edited = applyGraphEditOp(ctx, opId, payload);
    if (edited) {
      return {
        nextContext: edited,
        steps: [
          {
            dataState: buildGraphState(edited),
            highlightedPseudocodeLine: 1,
            explanation: `Updated weighted graph (${edited.nodes.length} nodes, ${edited.edges.length} edges).`,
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
        explanation: "Weighted graph ready. Drag nodes, add weighted edges, or click Run Dijkstra.",
        complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
      });
      return { nextContext: ctx, steps };
    }

    const start = (payload.value || ctx.nodes[0]?.id || "A").trim().toUpperCase();
    const validStart = ctx.nodes.some((n) => n.id === start)
      ? start
      : ctx.nodes[0]?.id ?? "A";

    const adj = new Map<string, { to: string; w: number; edgeId: string }[]>();
    const dist: Record<string, number> = {};
    for (const n of ctx.nodes) {
      adj.set(n.id, []);
      dist[n.id] = Infinity;
    }
    dist[validStart] = 0;

    for (const e of ctx.edges) {
      const w = e.weight ?? 1;
      adj.get(e.from)?.push({ to: e.to, w, edgeId: e.id });
      if (!ctx.directed) adj.get(e.to)?.push({ to: e.from, w, edgeId: e.id });
    }

    const formatDists = () => {
      const out: Record<string, number | string> = {};
      for (const [k, v] of Object.entries(dist)) {
        out[k] = Number.isFinite(v) ? v : "∞";
      }
      return out;
    };

    const settled = new Set<string>();
    const nodeStates: Record<string, ElementState> = { [validStart]: "found" };
    const edgeStates: Record<string, ElementState> = {};
    let comps = 0;
    let ops = 1;

    steps.push({
      dataState: buildGraphState(ctx, { ...nodeStates }, { ...edgeStates }, formatDists()),
      highlightedPseudocodeLine: 1,
      explanation: `Initialized dist[${validStart}] = 0 and all other nodes to ∞.`,
      complexityCounters: { comparisons: comps, swaps: 0, operations: ops },
    });

    while (settled.size < ctx.nodes.length) {
      let u: string | null = null;
      let bestDist = Infinity;
      for (const n of ctx.nodes) {
        if (!settled.has(n.id) && dist[n.id] < bestDist) {
          bestDist = dist[n.id];
          u = n.id;
        }
      }
      if (!u) break;

      settled.add(u);
      nodeStates[u] = "found";
      ops++;
      steps.push({
        dataState: buildGraphState(ctx, { ...nodeStates }, { ...edgeStates }, formatDists()),
        highlightedPseudocodeLine: 3,
        explanation: `Selected unsettled minimum node ${u} (dist = ${dist[u]}).`,
        complexityCounters: { comparisons: comps, swaps: 0, operations: ops },
      });

      for (const { to, w, edgeId } of adj.get(u) ?? []) {
        if (settled.has(to)) continue;
        comps++;
        ops++;
        if (dist[u] + w < dist[to]) {
          dist[to] = dist[u] + w;
          nodeStates[to] = "comparing";
          edgeStates[edgeId] = "comparing";
          steps.push({
            dataState: buildGraphState(ctx, { ...nodeStates }, { ...edgeStates }, formatDists()),
            highlightedPseudocodeLine: [5, 6],
            explanation: `Relaxed edge ${u}-${to} (weight ${w}): updated dist[${to}] = ${dist[to]}.`,
            complexityCounters: { comparisons: comps, swaps: 0, operations: ops },
          });
        }
      }
      nodeStates[u] = "visited";
    }

    steps.push({
      dataState: buildGraphState(ctx, nodeStates, edgeStates, formatDists()),
      highlightedPseudocodeLine: 2,
      explanation: `Dijkstra complete! Shortest distances from ${validStart}: ${ctx.nodes.map((n) => `${n.id}:${formatDists()[n.id]}`).join(", ")}.`,
      complexityCounters: { comparisons: comps, swaps: 0, operations: ops },
    });

    return { nextContext: ctx, steps };
  },
};
