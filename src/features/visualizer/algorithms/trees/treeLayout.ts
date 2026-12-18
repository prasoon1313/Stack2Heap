import type {
  ElementState,
  TreeDataState,
  TreeEdgeView,
  TreeNodeView,
} from "../../engine/types";

export interface BinaryNode {
  id: string;
  val: number;
  left: BinaryNode | null;
  right: BinaryNode | null;
  height?: number;
}

export function cloneTree(node: BinaryNode | null): BinaryNode | null {
  if (!node) return null;
  return {
    id: node.id,
    val: node.val,
    height: node.height,
    left: cloneTree(node.left),
    right: cloneTree(node.right),
  };
}

export function treeHeight(node: BinaryNode | null): number {
  if (!node) return 0;
  return 1 + Math.max(treeHeight(node.left), treeHeight(node.right));
}

export function balanceFactor(node: BinaryNode | null): number {
  if (!node) return 0;
  return treeHeight(node.left) - treeHeight(node.right);
}

/**
 * Assigns clean non-overlapping coordinates to a binary tree inside a 720x310 viewBox.
 */
export function layoutBinaryTree(
  root: BinaryNode | null,
  variant: "bst" | "avl" | "heap",
  nodeStates: Record<string, ElementState> = {},
  showBalance = false,
  traversalOutput?: string[]
): TreeDataState {
  const nodes: TreeNodeView[] = [];
  const edges: TreeEdgeView[] = [];

  if (!root) {
    return { kind: "tree", variant, nodes, edges, traversalOutput };
  }

  function place(
    node: BinaryNode | null,
    depth: number,
    xMin: number,
    xMax: number,
    parentId?: string
  ) {
    if (!node) return;
    const x = Math.round((xMin + xMax) / 2);
    const y = 38 + depth * 64;

    nodes.push({
      id: node.id,
      label: String(node.val),
      x,
      y,
      balanceFactor: showBalance ? balanceFactor(node) : undefined,
      state: nodeStates[node.id] ?? "default",
    });

    if (parentId) {
      edges.push({
        id: `${parentId}-${node.id}`,
        from: parentId,
        to: node.id,
        state: nodeStates[node.id] === "comparing" || nodeStates[node.id] === "found"
          ? nodeStates[node.id]
          : "default",
      });
    }

    place(node.left, depth + 1, xMin, x, node.id);
    place(node.right, depth + 1, x, xMax, node.id);
  }

  place(root, 0, 24, 696);
  return { kind: "tree", variant, nodes, edges, traversalOutput };
}
