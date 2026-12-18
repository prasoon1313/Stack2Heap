import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { ElementState, RawStep, TreeDataState } from "../../engine/types";
import {
  type BinaryNode,
  cloneTree,
  layoutBinaryTree,
} from "./treeLayout";

interface BstCtx {
  root: BinaryNode | null;
  nextId: number;
}

function insertPure(
  root: BinaryNode | null,
  val: number,
  id: string
): BinaryNode {
  if (!root) return { id, val, left: null, right: null };
  if (val < root.val) root.left = insertPure(root.left, val, id);
  else if (val > root.val) root.right = insertPure(root.right, val, id);
  return root;
}

export const bstDefinition: InteractiveVisualizerDefinition<BstCtx> = {
  slug: "bst",
  title: "Binary Search Tree & Traversals",
  phase: "C",
  category: "Trees",
  description:
    "Ordered binary tree where every left child is smaller and every right child is larger—supporting Insert, Delete, Search, and all 4 traversals.",
  pseudocode: [
    "search(node, val): if val < node.val go left; else go right",
    "insert(node, val): recurse to NULL leaf and attach node",
    "delete(node, val): replace 2-child node with inorder successor",
    "traverse(node): inorder | preorder | postorder | level-order",
  ],
  timeComplexity: {
    best: "O(log n)",
    average: "O(log n) balanced",
    worst: "O(n) skewed",
  },
  spaceComplexity: "O(n)",
  whenToUse: [
    "Maintaining sorted dynamic data with range queries and successor/predecessor lookups.",
    "Use an AVL or Red-Black Tree when skewed insertion orders could degrade height to O(n).",
  ],
  relatedLesson: { slug: "big-o-notation", title: "Big-O & Asymptotic Complexity" },
  relatedProblems: [
    { slug: "validate-bst-order", title: "Validate Search Tree Bounds" },
    { slug: "binary-tree-depth", title: "Binary Tree Max Depth" },
  ],
  legendStates: ["default", "comparing", "allocated", "visited", "found", "freed"],
  operations: [
    { id: "insert", label: "Insert", needsValue: true, valuePlaceholder: "Number" },
    { id: "search", label: "Search", needsValue: true, valuePlaceholder: "Number" },
    { id: "delete", label: "Delete", needsValue: true, valuePlaceholder: "Number" },
    { id: "inorder", label: "Inorder" },
    { id: "preorder", label: "Preorder" },
    { id: "postorder", label: "Postorder" },
    { id: "level-order", label: "Level-Order" },
  ],
  createInitialContext: () => {
    let root: BinaryNode | null = null;
    let nextId = 1;
    for (const v of [50, 30, 70, 20, 40, 60, 80]) {
      root = insertPure(root, v, `bst-${nextId++}`);
    }
    return { root, nextId };
  },
  executeOperation: (ctx, opId, payload) => {
    const root = cloneTree(ctx.root);
    let nextId = ctx.nextId;
    const steps: RawStep<TreeDataState>[] = [];

    if (opId === "init") {
      steps.push({
        dataState: layoutBinaryTree(root, "bst"),
        highlightedPseudocodeLine: 1,
        explanation: "Binary Search Tree ready. Insert, Search, Delete, or run a Traversal.",
        complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
      });
      return { nextContext: { root, nextId }, steps };
    }

    if (
      opId === "inorder" ||
      opId === "preorder" ||
      opId === "postorder" ||
      opId === "level-order"
    ) {
      const visited: Record<string, ElementState> = {};
      const out: string[] = [];
      let ops = 0;

      const emitVisit = (node: BinaryNode, msg: string) => {
        visited[node.id] = "found";
        out.push(String(node.val));
        ops++;
        steps.push({
          dataState: layoutBinaryTree(root, "bst", { ...visited }, false, [...out]),
          highlightedPseudocodeLine: 4,
          explanation: `${msg} -> Output: [${out.join(", ")}]`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
        });
        visited[node.id] = "visited";
      };

      const dfs = (node: BinaryNode | null) => {
        if (!node) return;
        if (opId === "preorder") emitVisit(node, `Preorder visit ${node.val}`);
        dfs(node.left);
        if (opId === "inorder") emitVisit(node, `Inorder visit ${node.val}`);
        dfs(node.right);
        if (opId === "postorder") emitVisit(node, `Postorder visit ${node.val}`);
      };

      if (opId === "level-order") {
        const q: BinaryNode[] = root ? [root] : [];
        while (q.length) {
          const cur = q.shift()!;
          emitVisit(cur, `Level-order dequeue ${cur.val}`);
          if (cur.left) q.push(cur.left);
          if (cur.right) q.push(cur.right);
        }
      } else {
        dfs(root);
      }

      if (steps.length === 0) {
        steps.push({
          dataState: layoutBinaryTree(root, "bst"),
          highlightedPseudocodeLine: 4,
          explanation: "Tree is empty.",
          complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
        });
      }
      return { nextContext: { root, nextId }, steps };
    }

    const val = Number(payload.value);
    const target = Number.isFinite(val) ? val : 45;

    if (opId === "search") {
      let cur = root;
      let comps = 0;
      const trail: Record<string, ElementState> = {};
      while (cur) {
        comps++;
        const match = cur.val === target;
        trail[cur.id] = match ? "found" : "comparing";
        steps.push({
          dataState: layoutBinaryTree(root, "bst", { ...trail }),
          highlightedPseudocodeLine: 1,
          explanation: match
            ? `Found ${target}!`
            : target < cur.val
            ? `${target} < ${cur.val} -> descending left.`
            : `${target} > ${cur.val} -> descending right.`,
          complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
        });
        if (match) return { nextContext: { root, nextId }, steps };
        trail[cur.id] = "visited";
        cur = target < cur.val ? cur.left : cur.right;
      }
      steps.push({
        dataState: layoutBinaryTree(root, "bst", trail),
        highlightedPseudocodeLine: 1,
        explanation: `Reached NULL: ${target} is not in the BST.`,
        complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
      });
      return { nextContext: { root, nextId }, steps };
    }

    if (opId === "insert") {
      let cur = root;
      let comps = 0;
      const trail: Record<string, ElementState> = {};
      while (cur) {
        comps++;
        if (cur.val === target) {
          trail[cur.id] = "found";
          steps.push({
            dataState: layoutBinaryTree(root, "bst", trail),
            highlightedPseudocodeLine: 2,
            explanation: `${target} already exists in BST (duplicates skipped).`,
            complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
          });
          return { nextContext: { root, nextId }, steps };
        }
        trail[cur.id] = "comparing";
        steps.push({
          dataState: layoutBinaryTree(root, "bst", { ...trail }),
          highlightedPseudocodeLine: 2,
          explanation:
            target < cur.val
              ? `${target} < ${cur.val}: move to left child.`
              : `${target} > ${cur.val}: move to right child.`,
          complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
        });
        trail[cur.id] = "visited";
        cur = target < cur.val ? cur.left : cur.right;
      }

      const newId = `bst-${nextId++}`;
      const updated = insertPure(root, target, newId);
      steps.push({
        dataState: layoutBinaryTree(updated, "bst", { [newId]: "allocated" }),
        highlightedPseudocodeLine: 2,
        explanation: `Inserted ${target} as a new leaf node.`,
        complexityCounters: { comparisons: comps, swaps: 0, operations: comps + 1 },
      });
      return { nextContext: { root: updated, nextId }, steps };
    }

    if (opId === "delete") {
      let comps = 0;
      let deleted = false;
      function deleteNode(node: BinaryNode | null, key: number): BinaryNode | null {
        if (!node) return null;
        comps++;
        if (key < node.val) {
          node.left = deleteNode(node.left, key);
          return node;
        }
        if (key > node.val) {
          node.right = deleteNode(node.right, key);
          return node;
        }
        deleted = true;
        if (!node.left) return node.right;
        if (!node.right) return node.left;
        let succ = node.right;
        while (succ.left) succ = succ.left;
        node.val = succ.val;
        node.right = deleteNode(node.right, succ.val);
        return node;
      }
      const updated = deleteNode(root, target);
      steps.push({
        dataState: layoutBinaryTree(updated, "bst"),
        highlightedPseudocodeLine: 3,
        explanation: deleted
          ? `Deleted ${target} and restored BST ordering.`
          : `${target} was not found in the BST.`,
        complexityCounters: { comparisons: comps, swaps: 0, operations: comps + 1 },
      });
      return { nextContext: { root: updated, nextId }, steps };
    }

    return { nextContext: { root, nextId }, steps };
  },
};
