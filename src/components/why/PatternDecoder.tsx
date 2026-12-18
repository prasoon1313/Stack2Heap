"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface PatternClue {
  signal: string;
  analogy: string;
  pattern: string;
  whyItFits: string;
  complexity: string;
  topicHref: string;
  topicLabel: string;
}

const PATTERN_CLUES: PatternClue[] = [
  {
    signal: "Sorted input OR find minimum speed / capacity / days",
    analogy: "Opening a dictionary in the middle rather than reading from page 1",
    pattern: "Binary Search (or Two Pointers)",
    whyItFits: "Whenever feasibility is monotonic (false..true or sorted), one midpoint check discards half the remaining search space.",
    complexity: "O(log n) or O(n log max)",
    topicHref: "/topics/binary-search",
    topicLabel: "Binary Search",
  },
  {
    signal: "Contiguous subarray or substring with window constraint / sum / unique chars",
    analogy: "Looking through a sliding train window that expands forward and shrinks from behind",
    pattern: "Sliding Window / Prefix Sum + Map",
    whyItFits: "Keeping a running window state or prefix balance avoids restarting from scratch at each left index.",
    complexity: "O(n)",
    topicHref: "/topics/sliding-window",
    topicLabel: "Sliding Window",
  },
  {
    signal: "Nested brackets, undo history, or next greater / warmer element",
    analogy: "Stack of cafeteria plates—only the top plate is visible and popped first",
    pattern: "Stack / Monotonic Stack",
    whyItFits: "Unresolved elements wait on top until a closing or taller element arrives to resolve them in reverse order.",
    complexity: "O(n)",
    topicHref: "/topics/stack",
    topicLabel: "Stack & Monotonic Stack",
  },
  {
    signal: "Top K elements, running median, or k-way merge",
    analogy: "Hospital emergency triage prioritizing the most urgent patient without sorting everyone",
    pattern: "Min / Max Heap (Priority Queue)",
    whyItFits: "Maintains instant access to the current extreme in O(1) while updating in O(log k) instead of O(n log n).",
    complexity: "O(n log k)",
    topicHref: "/topics/heap",
    topicLabel: "Heaps & Priority Queues",
  },
  {
    signal: "Shortest path in unweighted grid or minimum steps/hops",
    analogy: "Ripples spreading outward symmetrically when dropping a stone into calm water",
    pattern: "Breadth-First Search (Queue) / 0-1 BFS",
    whyItFits: "FIFO queue explores every distance d node before distance d + 1, guaranteeing the first hit is optimal.",
    complexity: "O(V + E)",
    topicHref: "/topics/graphs",
    topicLabel: "Graphs & Shortest Paths",
  },
  {
    signal: "All combinations, permutations, subsets, or N <= 18 constraint",
    analogy: "Exploring a maze corridor by corridor and leaving chalk marks to backtrack at dead ends",
    pattern: "Backtracking or Bitmask DP",
    whyItFits: "Small N indicates exponential state exploration where pruning or bitmask memoization handles subset choices cleanly.",
    complexity: "O(2^n) / O(n!)",
    topicHref: "/topics/backtracking",
    topicLabel: "Backtracking & Pruning",
  },
  {
    signal: "Count total ways / min-max cost with overlapping choices",
    analogy: "Saving solved math sub-results in a notebook so you never recompute fib(10) a million times",
    pattern: "Dynamic Programming (1D / 2D)",
    whyItFits: "Identical subproblems repeat across branches; memoizing or tabulating turns exponential recursion into polynomial loops.",
    complexity: "O(n) or O(m × n)",
    topicHref: "/topics/dp",
    topicLabel: "1D Dynamic Programming",
  },
  {
    signal: "Prefix autocomplete, dictionary words, or max XOR pairs",
    analogy: "Phonebook tabs that narrow words letter by letter instead of scanning unrelated entries",
    pattern: "Trie (Prefix Tree)",
    whyItFits: "Sharing prefix paths makes query runtime depend purely on word length L, independent of dictionary size.",
    complexity: "O(L)",
    topicHref: "/topics/tries",
    topicLabel: "Tries & Prefix Search",
  },
  {
    signal: "Dynamic friend groups, islands merging, or cycle detection in undirected edges",
    analogy: "Merging social clubs by pointing each club leader directly to one unified president",
    pattern: "Union-Find (DSU) / Kruskal MST",
    whyItFits: "Path compression answers whether two nodes share a component in nearly O(1) amortized time.",
    complexity: "O(E α(V))",
    topicHref: "/topics/mst-dsu-scc",
    topicLabel: "MST, DSU & Bridges",
  },
  {
    signal: "Range sum / min / GCD queries WITH frequent point or range updates",
    analogy: "Corporate org chart where each manager caches the summary of their whole department",
    pattern: "Segment Tree / Fenwick BIT",
    whyItFits: "Logarithmic tree decomposition prevents both O(n) query scans and O(n) prefix rebuilds.",
    complexity: "O(log n) per query/update",
    topicHref: "/topics/segment-fenwick-trees",
    topicLabel: "Segment & Fenwick Trees",
  },
];

export function PatternDecoder() {
  const [filter, setFilter] = React.useState("");

  const matches = React.useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return PATTERN_CLUES;
    return PATTERN_CLUES.filter((c) =>
      `${c.signal} ${c.analogy} ${c.pattern} ${c.whyItFits} ${c.topicLabel}`
        .toLowerCase()
        .includes(q)
    );
  }, [filter]);

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter by clue (e.g. sorted, subarray, shortest path, top k, n <= 18)..."
          className="pl-9"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {matches.map((item) => (
          <div
            key={item.pattern}
            className="flex flex-col justify-between rounded-2xl border border-border bg-card/85 p-5 shadow-xs"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="cyan">{item.pattern}</Badge>
                <span className="font-mono text-[11px] text-emerald-400">
                  {item.complexity}
                </span>
              </div>
              <div className="text-sm font-semibold text-foreground">
                Problem Clue: <span className="text-cyan-400">{item.signal}</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Real-World Analogy:</strong>{" "}
                {item.analogy}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Why It Fits:</strong>{" "}
                {item.whyItFits}
              </p>
            </div>

            <Link
              href={item.topicHref}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 hover:text-cyan-400"
            >
              Practice {item.topicLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
