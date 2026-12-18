import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { ElementState, GraphDataState, RawStep } from "../../engine/types";
import {
  applyGraphEditOp,
  buildGraphState,
  type GraphCtx,
} from "./graphShared";

function createSampleDag(): GraphCtx {
  return {
    directed: true,
    weighted: false,
    nodes: [
      { id: "A", label: "A", x: 100, y: 100 },
      { id: "B", label: "B", x: 100, y: 220 },
      { id: "C", label: "C", x: 280, y: 160 },
      { id: "D", label: "D", x: 450, y: 90 },
      { id: "E", label: "E", x: 450, y: 230 },
      { id: "F", label: "F", x: 610, y: 160 },
    ],
    edges: [
      { id: "A-C", from: "A", to: "C" },
      { id: "B-C", from: "B", to: "C" },
      { id: "C-D", from: "C", to: "D" },
      { id: "C-E", from: "C", to: "E" },
      { id: "D-F", from: "D", to: "F" },
      { id: "E-F", from: "E", to: "F" },
    ],
  };
}

export const topologicalSortDefinition: InteractiveVisualizerDefinition<GraphCtx> =
  {
    slug: "topological-sort",
    title: "Topological Sort (Kahn's BFS)",
    phase: "D",
    category: "Graphs",
    description:
      "Orders Directed Acyclic Graph (DAG) vertices so every prerequisite edge u -> v has u before v, using in-degree counting.",
    pseudocode: [
      "compute indegree[v] for all vertices",
      "queue = all vertices with indegree == 0",
      "while queue not empty:",
      "  u = queue.dequeue(); order.append(u)",
      "  for v in adj[u]: indegree[v]--; if == 0: enqueue(v)",
    ],
    timeComplexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)" },
    spaceComplexity: "O(V + E)",
    whenToUse: [
      "Course prerequisites, build systems, task scheduling, and dependency resolution.",
    ],
    relatedProblems: [
      { slug: "course-prerequisite-order", title: "Course Schedule Feasibility" },
    ],
    legendStates: ["default", "comparing", "found", "visited"],
    operations: [
      { id: "run", label: "Run Kahn's Sort" },
      { id: "add-node", label: "Add Node", needsValue: true, valuePlaceholder: "Label" },
      {
        id: "add-edge",
        label: "Add Directed Edge",
        needsValue: true,
        valuePlaceholder: "From",
        needsSecondValue: true,
        secondPlaceholder: "To",
      },
    ],
    createInitialContext: createSampleDag,
    executeOperation: (ctx, opId, payload) => {
      const edited = applyGraphEditOp(ctx, opId, payload);
      if (edited) {
        return {
          nextContext: edited,
          steps: [
            {
              dataState: buildGraphState(edited),
              highlightedPseudocodeLine: 1,
              explanation: `Updated DAG (${edited.nodes.length} nodes, ${edited.edges.length} edges).`,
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
          explanation: "Directed Acyclic Graph (DAG) ready. Click Run Kahn's Sort.",
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
        return { nextContext: ctx, steps };
      }

      const indeg: Record<string, number> = {};
      const adj = new Map<string, { to: string; edgeId: string }[]>();
      for (const n of ctx.nodes) {
        indeg[n.id] = 0;
        adj.set(n.id, []);
      }
      for (const e of ctx.edges) {
        adj.get(e.from)?.push({ to: e.to, edgeId: e.id });
        indeg[e.to] = (indeg[e.to] ?? 0) + 1;
      }

      const formatIndeg = () => {
        const out: Record<string, string> = {};
        for (const [k, v] of Object.entries(indeg)) out[k] = `in:${v}`;
        return out;
      };

      const q = ctx.nodes.filter((n) => indeg[n.id] === 0).map((n) => n.id);
      const nodeStates: Record<string, ElementState> = {};
      const edgeStates: Record<string, ElementState> = {};
      for (const id of q) nodeStates[id] = "comparing";
      const order: string[] = [];
      let ops = ctx.edges.length;

      steps.push({
        dataState: buildGraphState(ctx, { ...nodeStates }, {}, formatIndeg(), {
          label: "Queue",
          items: [...q],
        }),
        highlightedPseudocodeLine: [1, 2],
        explanation: `Computed in-degrees. Zero-indegree sources queued: [${q.join(", ")}].`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
      });

      while (q.length > 0) {
        const u = q.shift()!;
        order.push(u);
        nodeStates[u] = "found";
        ops++;

        steps.push({
          dataState: buildGraphState(
            ctx,
            { ...nodeStates },
            { ...edgeStates },
            formatIndeg(),
            { label: "Order", items: [...order] }
          ),
          highlightedPseudocodeLine: 4,
          explanation: `Dequeued ${u} -> topological order so far: [${order.join(", ")}].`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
        });

        for (const { to, edgeId } of adj.get(u) ?? []) {
          indeg[to]--;
          edgeStates[edgeId] = "comparing";
          ops++;
          if (indeg[to] === 0) {
            q.push(to);
            nodeStates[to] = "comparing";
          }
          steps.push({
            dataState: buildGraphState(
              ctx,
              { ...nodeStates },
              { ...edgeStates },
              formatIndeg(),
              { label: "Queue", items: [...q] }
            ),
            highlightedPseudocodeLine: 5,
            explanation: `Decremented in-degree of ${to} to ${indeg[to]}${indeg[to] === 0 ? " (queued!)" : ""}.`,
            complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
          });
        }
        nodeStates[u] = "visited";
      }

      const hasCycle = order.length < ctx.nodes.length;
      steps.push({
        dataState: buildGraphState(ctx, nodeStates, edgeStates, formatIndeg(), {
          label: hasCycle ? "Cycle Detected" : "Topological Order",
          items: order,
        }),
        highlightedPseudocodeLine: 3,
        explanation: hasCycle
          ? `Cycle detected! Only ${order.length} of ${ctx.nodes.length} nodes reached in-degree 0.`
          : `Valid Topological Order: ${order.join(" -> ")}.`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
      });

      return { nextContext: ctx, steps };
    },
  };
