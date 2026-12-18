import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type { ElementState, RawStep, TreeDataState } from "../../engine/types";
import {
  balanceFactor,
  type BinaryNode,
  cloneTree,
  layoutBinaryTree,
} from "./treeLayout";

interface AvlCtx {
  root: BinaryNode | null;
  nextId: number;
}

function rotateRight(y: BinaryNode): BinaryNode {
  const x = y.left!;
  const t2 = x.right;
  x.right = y;
  y.left = t2;
  return x;
}

function rotateLeft(x: BinaryNode): BinaryNode {
  const y = x.right!;
  const t2 = y.left;
  y.left = x;
  x.right = t2;
  return y;
}

export const avlDefinition: InteractiveVisualizerDefinition<AvlCtx> = {
  slug: "avl",
  title: "AVL Tree (Self-Balancing Rotations)",
  phase: "C",
  category: "Trees",
  description:
    "Height-balanced Binary Search Tree that keeps |balanceFactor| <= 1 via automatic LL, RR, LR, and RL rotations.",
  pseudocode: [
    "insert(node, val): standard BST insert",
    "bf = height(left) - height(right)",
    "if bf > 1 and val < left.val: rotateRight(node) // LL",
    "if bf < -1 and val > right.val: rotateLeft(node) // RR",
    "if bf > 1 and val > left.val: LR double rotation",
    "if bf < -1 and val < right.val: RL double rotation",
  ],
  timeComplexity: {
    best: "O(log n)",
    average: "O(log n)",
    worst: "O(log n) guaranteed",
  },
  spaceComplexity: "O(n)",
  whenToUse: [
    "Read-heavy sorted indices where strict O(log n) worst-case lookup latency is essential.",
  ],
  relatedLesson: { slug: "big-o-notation", title: "Big-O & Asymptotic Complexity" },
  relatedProblems: [{ slug: "validate-bst-order", title: "Validate Search Tree Bounds" }],
  legendStates: ["default", "allocated", "comparing", "swapping", "found"],
  operations: [
    { id: "insert", label: "Insert (Auto-Balance)", needsValue: true, valuePlaceholder: "Number" },
    { id: "search", label: "Search", needsValue: true, valuePlaceholder: "Number" },
    { id: "inorder", label: "Inorder Traversal" },
  ],
  createInitialContext: () => {
    const seed = [30, 20, 40, 10];
    let root: BinaryNode | null = null;
    let nextId = 1;
    for (const v of seed) {
      const insertInit = (n: BinaryNode | null): BinaryNode => {
        if (!n) return { id: `avl-${nextId++}`, val: v, left: null, right: null };
        if (v < n.val) n.left = insertInit(n.left);
        else if (v > n.val) n.right = insertInit(n.right);
        return n;
      };
      root = insertInit(root);
    }
    return { root, nextId };
  },
  executeOperation: (ctx, opId, payload) => {
    let root = cloneTree(ctx.root);
    let nextId = ctx.nextId;
    const steps: RawStep<TreeDataState>[] = [];

    if (opId === "init") {
      steps.push({
        dataState: layoutBinaryTree(root, "avl", {}, true),
        highlightedPseudocodeLine: 2,
        explanation: "AVL Tree with balance factors (bf = height(L) - height(R)) displayed on each node.",
        complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
      });
      return { nextContext: { root, nextId }, steps };
    }

    if (opId === "inorder") {
      const out: string[] = [];
      const visited: Record<string, ElementState> = {};
      const walk = (n: BinaryNode | null) => {
        if (!n) return;
        walk(n.left);
        visited[n.id] = "found";
        out.push(String(n.val));
        steps.push({
          dataState: layoutBinaryTree(root, "avl", { ...visited }, true, [...out]),
          highlightedPseudocodeLine: 1,
          explanation: `Inorder visit ${n.val} -> [${out.join(", ")}]`,
          complexityCounters: { comparisons: 0, swaps: 0, operations: out.length },
        });
        visited[n.id] = "visited";
        walk(n.right);
      };
      walk(root);
      return { nextContext: { root, nextId }, steps };
    }

    const val = Number(payload.value);
    const target = Number.isFinite(val) ? val : 5;

    if (opId === "search") {
      let cur = root;
      let comps = 0;
      const trail: Record<string, ElementState> = {};
      while (cur) {
        comps++;
        const match = cur.val === target;
        trail[cur.id] = match ? "found" : "comparing";
        steps.push({
          dataState: layoutBinaryTree(root, "avl", { ...trail }, true),
          highlightedPseudocodeLine: 1,
          explanation: match
            ? `Found ${target}!`
            : `${target} ${target < cur.val ? "<" : ">"} ${cur.val}`,
          complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
        });
        if (match) return { nextContext: { root, nextId }, steps };
        trail[cur.id] = "visited";
        cur = target < cur.val ? cur.left : cur.right;
      }
      steps.push({
        dataState: layoutBinaryTree(root, "avl", trail, true),
        highlightedPseudocodeLine: 1,
        explanation: `${target} not found in AVL tree.`,
        complexityCounters: { comparisons: comps, swaps: 0, operations: comps },
      });
      return { nextContext: { root, nextId }, steps };
    }

    if (opId === "insert") {
      let rotations = 0;
      let comps = 0;
      const insertedId = `avl-${nextId++}`;

      const insertAndBalance = (node: BinaryNode | null): BinaryNode => {
        if (!node) {
          return { id: insertedId, val: target, left: null, right: null };
        }
        comps++;
        if (target < node.val) {
          node.left = insertAndBalance(node.left);
        } else if (target > node.val) {
          node.right = insertAndBalance(node.right);
        } else {
          return node;
        }

        const bf = balanceFactor(node);
        if (bf > 1 && node.left) {
          if (target < node.left.val) {
            rotations++;
            steps.push({
              dataState: layoutBinaryTree(root, "avl", { [node.id]: "swapping" }, true),
              highlightedPseudocodeLine: 3,
              explanation: `Node ${node.val} has bf = +${bf} (LL case) -> performing Right Rotation.`,
              complexityCounters: { comparisons: comps, swaps: rotations, operations: comps + rotations },
            });
            return rotateRight(node);
          }
          rotations += 2;
          steps.push({
            dataState: layoutBinaryTree(root, "avl", { [node.id]: "swapping", [node.left.id]: "comparing" }, true),
            highlightedPseudocodeLine: 5,
            explanation: `Node ${node.val} has bf = +${bf} (LR case) -> Left Rotate child, then Right Rotate ${node.val}.`,
            complexityCounters: { comparisons: comps, swaps: rotations, operations: comps + rotations },
          });
          node.left = rotateLeft(node.left);
          return rotateRight(node);
        }

        if (bf < -1 && node.right) {
          if (target > node.right.val) {
            rotations++;
            steps.push({
              dataState: layoutBinaryTree(root, "avl", { [node.id]: "swapping" }, true),
              highlightedPseudocodeLine: 4,
              explanation: `Node ${node.val} has bf = ${bf} (RR case) -> performing Left Rotation.`,
              complexityCounters: { comparisons: comps, swaps: rotations, operations: comps + rotations },
            });
            return rotateLeft(node);
          }
          rotations += 2;
          steps.push({
            dataState: layoutBinaryTree(root, "avl", { [node.id]: "swapping", [node.right.id]: "comparing" }, true),
            highlightedPseudocodeLine: 6,
            explanation: `Node ${node.val} has bf = ${bf} (RL case) -> Right Rotate child, then Left Rotate ${node.val}.`,
            complexityCounters: { comparisons: comps, swaps: rotations, operations: comps + rotations },
          });
          node.right = rotateRight(node.right);
          return rotateLeft(node);
        }

        return node;
      };

      root = insertAndBalance(root);
      steps.push({
        dataState: layoutBinaryTree(root, "avl", { [insertedId]: "allocated" }, true),
        highlightedPseudocodeLine: 1,
        explanation:
          rotations > 0
            ? `Inserted ${target} and rebalanced AVL tree with ${rotations} rotation(s).`
            : `Inserted ${target}; all balance factors remain within [-1, +1].`,
        complexityCounters: { comparisons: comps, swaps: rotations, operations: comps + rotations + 1 },
      });
    }

    return { nextContext: { root, nextId }, steps };
  },
};
