import type {
  ElementState,
  GraphDataState,
  GraphEdgeView,
  GraphNodeView,
} from "../../engine/types";

export interface GraphNodeData {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface GraphEdgeData {
  id: string;
  from: string;
  to: string;
  weight?: number;
}

export interface GraphCtx {
  directed: boolean;
  weighted: boolean;
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
}

export function buildGraphState(
  ctx: GraphCtx,
  nodeStates: Record<string, ElementState> = {},
  edgeStates: Record<string, ElementState> = {},
  distances?: Record<string, number | string>,
  auxiliary?: { label: string; items: string[] }
): GraphDataState {
  const nodes: GraphNodeView[] = ctx.nodes.map((n) => ({
    ...n,
    distance: distances?.[n.id],
    state: nodeStates[n.id] ?? "default",
  }));

  const edges: GraphEdgeView[] = ctx.edges.map((e) => ({
    ...e,
    state: edgeStates[e.id] ?? "default",
  }));

  return {
    kind: "graph",
    directed: ctx.directed,
    weighted: ctx.weighted,
    nodes,
    edges,
    auxiliary,
  };
}

export function createSampleUndirectedGraph(weighted = false): GraphCtx {
  return {
    directed: false,
    weighted,
    nodes: [
      { id: "A", label: "A", x: 110, y: 155 },
      { id: "B", label: "B", x: 260, y: 65 },
      { id: "C", label: "C", x: 260, y: 245 },
      { id: "D", label: "D", x: 430, y: 65 },
      { id: "E", label: "E", x: 430, y: 245 },
      { id: "F", label: "F", x: 590, y: 155 },
    ],
    edges: [
      { id: "A-B", from: "A", to: "B", weight: weighted ? 4 : undefined },
      { id: "A-C", from: "A", to: "C", weight: weighted ? 2 : undefined },
      { id: "B-C", from: "B", to: "C", weight: weighted ? 1 : undefined },
      { id: "B-D", from: "B", to: "D", weight: weighted ? 5 : undefined },
      { id: "C-E", from: "C", to: "E", weight: weighted ? 8 : undefined },
      { id: "D-E", from: "D", to: "E", weight: weighted ? 2 : undefined },
      { id: "D-F", from: "D", to: "F", weight: weighted ? 6 : undefined },
      { id: "E-F", from: "E", to: "F", weight: weighted ? 3 : undefined },
    ],
  };
}

export function applyGraphEditOp(
  ctx: GraphCtx,
  opId: string,
  payload: { value?: string; secondValue?: string }
): GraphCtx | null {
  if (opId === "add-node") {
    if (ctx.nodes.length >= 10) return ctx;
    const label = (payload.value || "").trim().toUpperCase().slice(0, 3);
    const nextChar =
      label || String.fromCharCode(65 + ctx.nodes.length);
    if (ctx.nodes.some((n) => n.id === nextChar)) return ctx;
    const x = 140 + ((ctx.nodes.length * 97) % 440);
    const y = 70 + ((ctx.nodes.length * 73) % 180);
    return {
      ...ctx,
      nodes: [...ctx.nodes, { id: nextChar, label: nextChar, x, y }],
    };
  }

  if (opId === "add-edge") {
    const from = (payload.value || "A").trim().toUpperCase();
    const parts = (payload.secondValue || "B").trim().split(/\s+/);
    const to = (parts[0] || "B").toUpperCase();
    const weight = ctx.weighted ? Math.max(1, Number(parts[1] || 3)) : undefined;
    if (
      from === to ||
      !ctx.nodes.some((n) => n.id === from) ||
      !ctx.nodes.some((n) => n.id === to)
    ) {
      return ctx;
    }
    const id = `${from}-${to}`;
    const existing = ctx.edges.some(
      (e) =>
        (e.from === from && e.to === to) ||
        (!ctx.directed && e.from === to && e.to === from)
    );
    if (existing) return ctx;
    return {
      ...ctx,
      edges: [...ctx.edges, { id, from, to, weight }],
    };
  }

  return null;
}
