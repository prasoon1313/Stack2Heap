import type { InteractiveVisualizerDefinition } from "../../engine/interactiveTypes";
import type {
  ElementState,
  RawStep,
  TreeDataState,
  TreeEdgeView,
  TreeNodeView,
} from "../../engine/types";

interface TrieNode {
  id: string;
  char: string;
  isEnd: boolean;
  children: Record<string, TrieNode>;
}

interface TrieCtx {
  root: TrieNode;
  nextId: number;
}

function cloneTrie(node: TrieNode): TrieNode {
  const children: Record<string, TrieNode> = {};
  for (const [k, v] of Object.entries(node.children)) {
    children[k] = cloneTrie(v);
  }
  return { id: node.id, char: node.char, isEnd: node.isEnd, children };
}

function layoutTrie(
  root: TrieNode,
  states: Record<string, ElementState> = {}
): TreeDataState {
  const nodes: TreeNodeView[] = [];
  const edges: TreeEdgeView[] = [];

  function countLeaves(n: TrieNode): number {
    const kids = Object.values(n.children);
    if (kids.length === 0) return 1;
    return kids.reduce((sum, c) => sum + countLeaves(c), 0);
  }

  function place(
    node: TrieNode,
    depth: number,
    xMin: number,
    xMax: number,
    parentId?: string
  ) {
    const x = Math.round((xMin + xMax) / 2);
    const y = 38 + depth * 64;
    nodes.push({
      id: node.id,
      label: node.char,
      x,
      y,
      isEndOfWord: node.isEnd,
      state: states[node.id] ?? "default",
    });
    if (parentId) {
      edges.push({
        id: `${parentId}-${node.id}`,
        from: parentId,
        to: node.id,
        state: states[node.id] === "found" || states[node.id] === "comparing"
          ? states[node.id]
          : "default",
      });
    }

    const keys = Object.keys(node.children).sort();
    const total = Math.max(1, countLeaves(node));
    let cursor = xMin;
    for (const k of keys) {
      const child = node.children[k];
      const share = (countLeaves(child) / total) * (xMax - xMin);
      place(child, depth + 1, cursor, cursor + share, node.id);
      cursor += share;
    }
  }

  place(root, 0, 24, 696);
  return { kind: "tree", variant: "trie", nodes, edges };
}

export const trieDefinition: InteractiveVisualizerDefinition<TrieCtx> = {
  slug: "trie",
  title: "Trie (Prefix Tree)",
  phase: "C",
  category: "Trees",
  description:
    "Character-by-character prefix tree supporting O(L) word insertion, exact lookup, and prefix autocomplete.",
  pseudocode: [
    "insert(word): walk chars, create missing child nodes, mark end",
    "search(word): walk chars; return cur != null and cur.isEnd",
    "startsWith(prefix): walk chars; return cur != null",
  ],
  timeComplexity: {
    best: "O(L)",
    average: "O(L) word length",
    worst: "O(L)",
  },
  spaceComplexity: "O(total characters)",
  whenToUse: [
    "Autocomplete suggestions, spell-checking, IP routing tables, and dictionary prefix queries.",
  ],
  relatedLesson: { slug: "pointers-and-memory", title: "Pointers, Addresses & Stack vs Heap" },
  legendStates: ["default", "allocated", "comparing", "found"],
  operations: [
    { id: "insert", label: "Insert Word", needsValue: true, valuePlaceholder: "e.g. heap" },
    { id: "search", label: "Search Word", needsValue: true, valuePlaceholder: "e.g. stack" },
    { id: "prefix", label: "StartsWith", needsValue: true, valuePlaceholder: "e.g. st" },
  ],
  createInitialContext: () => {
    const root: TrieNode = { id: "trie-root", char: "ROOT", isEnd: false, children: {} };
    let nextId = 1;
    for (const word of ["cat", "car", "stack", "star"]) {
      let cur = root;
      for (const ch of word) {
        if (!cur.children[ch]) {
          cur.children[ch] = {
            id: `trie-${nextId++}`,
            char: ch,
            isEnd: false,
            children: {},
          };
        }
        cur = cur.children[ch];
      }
      cur.isEnd = true;
    }
    return { root, nextId };
  },
  executeOperation: (ctx, opId, payload) => {
    const root = cloneTrie(ctx.root);
    let nextId = ctx.nextId;
    const steps: RawStep<TreeDataState>[] = [];

    if (opId === "init") {
      steps.push({
        dataState: layoutTrie(root),
        highlightedPseudocodeLine: 1,
        explanation: "Trie seeded with words: cat, car, stack, star. Double-ringed nodes mark word endings.",
        complexityCounters: { comparisons: 0, swaps: 0, operations: 0 },
      });
      return { nextContext: { root, nextId }, steps };
    }

    const raw = (payload.value || "heap").toLowerCase().replace(/[^a-z]/g, "").slice(0, 8);
    const word = raw || "heap";
    let cur: TrieNode | undefined = root;
    const states: Record<string, ElementState> = { [root.id]: "comparing" };
    let ops = 0;

    if (opId === "insert") {
      for (const ch of word) {
        ops++;
        if (!cur.children[ch]) {
          cur.children[ch] = {
            id: `trie-${nextId++}`,
            char: ch,
            isEnd: false,
            children: {},
          };
          cur = cur.children[ch];
          states[cur.id] = "allocated";
          steps.push({
            dataState: layoutTrie(root, { ...states }),
            highlightedPseudocodeLine: 1,
            explanation: `Created new child node '${ch}'.`,
            complexityCounters: { comparisons: 0, swaps: 0, operations: ops },
          });
        } else {
          cur = cur.children[ch];
          states[cur.id] = "comparing";
          steps.push({
            dataState: layoutTrie(root, { ...states }),
            highlightedPseudocodeLine: 1,
            explanation: `Followed existing branch '${ch}'.`,
            complexityCounters: { comparisons: 1, swaps: 0, operations: ops },
          });
        }
      }
      cur.isEnd = true;
      states[cur.id] = "found";
      steps.push({
        dataState: layoutTrie(root, states),
        highlightedPseudocodeLine: 1,
        explanation: `Marked '${cur.char}' as end-of-word for "${word}".`,
        complexityCounters: { comparisons: 0, swaps: 0, operations: ops + 1 },
      });
      return { nextContext: { root, nextId }, steps };
    }

    for (const ch of word) {
      ops++;
      const child: TrieNode | undefined = cur.children[ch];
      if (!child) {
        steps.push({
          dataState: layoutTrie(root, states),
          highlightedPseudocodeLine: opId === "search" ? 2 : 3,
          explanation: `Missing edge '${ch}' -> "${word}" is NOT present.`,
          complexityCounters: { comparisons: ops, swaps: 0, operations: ops },
        });
        return { nextContext: { root, nextId }, steps };
      }
      cur = child;
      states[cur.id] = "comparing";
      steps.push({
        dataState: layoutTrie(root, { ...states }),
        highlightedPseudocodeLine: opId === "search" ? 2 : 3,
        explanation: `Matched character '${ch}'.`,
        complexityCounters: { comparisons: ops, swaps: 0, operations: ops },
      });
    }

    const success = opId === "prefix" ? true : cur.isEnd;
    if (success) states[cur.id] = "found";
    steps.push({
      dataState: layoutTrie(root, states),
      highlightedPseudocodeLine: opId === "search" ? 2 : 3,
      explanation:
        opId === "prefix"
          ? `Prefix "${word}" exists in the Trie!`
          : cur.isEnd
          ? `Exact word "${word}" found (end-of-word flag is true)!`
          : `Prefix "${word}" exists, but isEndOfWord is false — not a complete word.`,
      complexityCounters: { comparisons: ops, swaps: 0, operations: ops },
    });

    return { nextContext: { root, nextId }, steps };
  },
};
