import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { ElementState, GraphDataState, RawStep } from "../../engine/types";
import { buildGraphState, type GraphCtx } from "./graphShared";

interface UnionFindCtx {
  nodes: { id: string; label: string; x: number; y: number }[];
  parent: Record<string, string>;
  rank: Record<string, number>;
}

function makeDsuGraph(
  ctx: UnionFindCtx,
  nodeStates: Record<string, ElementState> = {},
  edgeStates: Record<string, ElementState> = {},
  aux?: { label: string; items: string[] }
): GraphDataState {
  const edges = Object.entries(ctx.parent)
    .filter(([child, par]) => child !== par)
    .map(([child, par]) => ({
      id: `${child}->${par}`,
      from: child,
      to: par,
    }));

  const graphCtx: GraphCtx = {
    directed: true,
    weighted: false,
    nodes: ctx.nodes,
    edges,
  };

  const labels: Record<string, string> = {};
  for (const n of ctx.nodes) {
    labels[n.id] = `p:${ctx.parent[n.id]} r:${ctx.rank[n.id]}`;
  }

  return buildGraphState(graphCtx, nodeStates, edgeStates, labels, aux);
}

export const unionFindDefinition: InteractiveVisualizerDefinition<UnionFindCtx> =
  {
    slug: "union-find",
    title: "Union-Find (Disjoint Set)",
    phase: "D",
    category: "Graphs",
    description:
      "Tracks dynamic connected components in near-O(1) amortized time using union by rank and path compression.",
    pseudocode: [
      "find(x): if parent[x] != x: parent[x] = find(parent[x])",
      "union(a, b): ra = find(a); rb = find(b)",
      "  attach smaller-rank root under larger-rank root",
    ],
    timeComplexity: {
      best: "O(1)",
      average: "O(α(n)) amortized",
      worst: "O(log n)",
    },
    spaceComplexity: "O(n)",
    whenToUse: [
      "Dynamic connectivity queries, Kruskal's MST, and cycle detection in undirected graphs.",
    ],
    relatedProblems: [{ slug: "count-grid-islands", title: "Count Grid Islands" }],
    legendStates: ["default", "comparing", "found", "allocated"],
    operations: [
      {
        id: "union",
        label: "Union(a, b)",
        needsValue: true,
        valuePlaceholder: "a (e.g. A)",
        needsSecondValue: true,
        secondPlaceholder: "b (e.g. B)",
      },
      { id: "find", label: "Find(x)", needsValue: true, valuePlaceholder: "x (e.g. C)" },
    ],
    createInitialContext: () => {
      const nodes = [
        { id: "A", label: "A", x: 110, y: 100 },
        { id: "B", label: "B", x: 240, y: 100 },
        { id: "C", label: "C", x: 370, y: 100 },
        { id: "D", label: "D", x: 175, y: 220 },
        { id: "E", label: "E", x: 370, y: 220 },
        { id: "F", label: "F", x: 520, y: 160 },
      ];
      const parent: Record<string, string> = {};
      const rank: Record<string, number> = {};
      for (const n of nodes) {
        parent[n.id] = n.id;
        rank[n.id] = 0;
      }
      parent["B"] = "A";
      rank["A"] = 1;
      parent["D"] = "B";
      return { nodes, parent, rank };
    },
    executeOperation: (ctx, opId, payload) => {
      const next: UnionFindCtx = {
        nodes: ctx.nodes,
        parent: { ...ctx.parent },
        rank: { ...ctx.rank },
      };
      const steps: RawStep<GraphDataState>[] = [];

      if (opId === "init") {
        steps.push({
          dataState: makeDsuGraph(next),
          highlightedPseudocodeLine: 1,
          explanation: "Disjoint Set initialized: arrows point each node to its parent representative.",
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: next, steps };
      }

      const validId = (raw?: string) => {
        const up = (raw || "A").trim().toUpperCase();
        return next.parent[up] ? up : "A";
      };

      let ops = 0;
      const findWithSteps = (x: string): string => {
        const path: string[] = [];
        let cur = x;
        while (next.parent[cur] !== cur) {
          path.push(cur);
          ops++;
          steps.push({
            dataState: makeDsuGraph(next, { [cur]: "comparing" }),
            highlightedPseudocodeLine: 1,
            explanation: `find(${x}): ${cur} -> parent ${next.parent[cur]}.`,
            complexityCounters: { comparisons: 1, swaps: 0, operations: ops },
          });
          cur = next.parent[cur];
        }
        // Path compression
        for (const node of path) {
          if (next.parent[node] !== cur) {
            next.parent[node] = cur;
            ops++;
          }
        }
        steps.push({
          dataState: makeDsuGraph(next, { [cur]: "found" }),
          highlightedPseudocodeLine: 1,
          explanation: path.length
            ? `Root is ${cur}. Path compression attached [${path.join(", ")}] directly to ${cur}.`
            : `${cur} is its own root.`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
        });
        return cur;
      };

      if (opId === "find") {
        const x = validId(payload.value);
        findWithSteps(x);
        return { nextContext: next, steps };
      }

      if (opId === "union") {
        const a = validId(payload.value || "D");
        const b = validId(payload.secondValue || "C");
        const ra = findWithSteps(a);
        const rb = findWithSteps(b);
        if (ra === rb) {
          steps.push({
            dataState: makeDsuGraph(next, { [ra]: "found" }),
            highlightedPseudocodeLine: 2,
            explanation: `${a} and ${b} already belong to the same component (root ${ra}).`,
            complexityCounters: { comparisons: 1, swaps: 0, operations: ops + 1 },
          });
          return { nextContext: next, steps };
        }
        if (next.rank[ra] < next.rank[rb]) {
          next.parent[ra] = rb;
        } else if (next.rank[ra] > next.rank[rb]) {
          next.parent[rb] = ra;
        } else {
          next.parent[rb] = ra;
          next.rank[ra]++;
        }
        ops++;
        steps.push({
          dataState: makeDsuGraph(next, { [ra]: "allocated", [rb]: "allocated" }),
          highlightedPseudocodeLine: 3,
          explanation: `Merged components ${ra} and ${rb} by rank.`,
          complexityCounters: { comparisons: 0, swaps: 1, operations: ops },
        });
      }

      return { nextContext: next, steps };
    },
  };
