"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Problem, SupportedLanguage } from "@/features/problems/types";

export interface TopicAiContent {
  summary: string;
  keyPatterns: string[];
  commonPitfalls: string[];
  aiNotesMarkdown: string;
  updatedAt: string;
}

export interface SiteSettings {
  siteTitle: string;
  siteTagline: string;
  defaultLanguage: SupportedLanguage;
  defaultSpeed: number;
  simpleMode: boolean;
  runnerProvider: "auto" | "piston" | "judge0";
}

interface SettingsState {
  settings: SiteSettings;
  topicAiGuides: Record<string, TopicAiContent>;
  customProblems: Problem[];
  hiddenProblemIds: string[];
  updateSettings: (patch: Partial<SiteSettings>) => void;
  saveTopicAiGuide: (topicId: string, content: TopicAiContent) => void;
  addCustomProblem: (problem: Problem) => void;
  importCustomProblems: (problems: Problem[]) => void;
  deleteCustomProblem: (id: string) => void;
  toggleHideProblem: (id: string) => void;
  resetAdminDefaults: () => void;
}

const DEFAULT_SETTINGS: SiteSettings = {
  siteTitle: "Stack2Heap",
  siteTagline: "Visual-first DSA, C Memory & Coding Practice",
  defaultLanguage: "python",
  defaultSpeed: 1,
  simpleMode: true,
  runnerProvider: "auto",
};

export const DEFAULT_TOPIC_AI_GUIDES: Record<string, TopicAiContent> = {
  "arrays-hashing": {
    summary:
      "Arrays give O(1) indexed access in contiguous memory, while Hash Tables trade O(n) extra space for O(1) average key lookup—turning nested O(n²) pair searches into single linear passes.",
    keyPatterns: [
      "Complement lookup (check if target - x is in a hash map)",
      "Frequency counting with a 26-bucket array or map",
      "Prefix sums / prefix products to answer range queries in O(1)",
    ],
    commonPitfalls: [
      "Mutating an array while iterating indices forward",
      "Forgetting O(n) worst-case hash collisions",
    ],
    aiNotesMarkdown:
      "Think of Arrays & Hashing as your default O(n) toolkit: whenever brute force checks all pairs, ask what single piece of state a Hash Map or Prefix Array can remember as you scan left to right.",
    updatedAt: "Built-in starter guide",
  },
  "two-pointers": {
    summary:
      "Two Pointers keeps two indices moving across a sequence—either converging from both ends on sorted data or expanding/shrinking a sliding window—cutting O(n²) loops down to O(n) with O(1) space.",
    keyPatterns: [
      "Left/Right converging pointers on sorted arrays",
      "Fast/Slow pointers for in-place partitioning",
      "Sliding window for contiguous subarrays or substrings",
    ],
    commonPitfalls: [
      "Using `l <= r` vs `l < r` inconsistently and double-counting the middle element",
      "Moving the taller wall instead of the bottleneck shorter wall",
    ],
    aiNotesMarkdown:
      "Ask whether sorting or window monotonicity lets you safely discard half of the remaining pairs without checking them.",
    updatedAt: "Built-in starter guide",
  },
  stack: {
    summary:
      "A Stack enforces Last-In, First-Out (LIFO) ordering in O(1) per push/pop—ideal for nested brackets, expression evaluation, and monotonic stacks that find the next warmer/taller element.",
    keyPatterns: [
      "Delimiter matching & nested state tracking",
      "Monotonic increasing/decreasing stack storing indices",
      "Reverse Polish / expression parsing",
    ],
    commonPitfalls: [
      "Calling pop() or peek() without checking if the stack is empty",
      "Storing values instead of indices when distance/width matters",
    ],
    aiNotesMarkdown:
      "Whenever an element waits for a future element to resolve it (matching bracket, next greater value), keep unresolved indices on a Stack.",
    updatedAt: "Built-in starter guide",
  },
  "binary-search": {
    summary:
      "Binary Search halves a monotonic search space every step in O(log n) time—working both on sorted arrays and on feasible answer ranges.",
    keyPatterns: [
      "Classic exact match on sorted [lo, hi]",
      "Lower/Upper bound for first/last occurrence",
      "Binary search on answer (monotonic feasibility predicate)",
    ],
    commonPitfalls: [
      "Infinite loop when `lo = mid` instead of `lo = mid + 1`",
      "Overflow in C/C++/Java when computing `(lo + hi) / 2` instead of `lo + (hi - lo) / 2`",
    ],
    aiNotesMarkdown:
      "Any problem asking for 'minimum capacity / speed / days such that X is feasible' is usually Binary Search on the answer.",
    updatedAt: "Built-in starter guide",
  },
  "linked-list": {
    summary:
      "Linked Lists connect heap-allocated nodes via pointers, trading O(1) random access for O(1) head/tail rewiring and in-place structural reversals.",
    keyPatterns: [
      "Dummy sentinel node before head to eliminate edge cases",
      "Three-pointer iterative reversal (prev, curr, next)",
      "Fast & slow pointers for cycle detection and middle node",
    ],
    commonPitfalls: [
      "Overwriting `curr.next` before saving the rest of the list",
      "Dereferencing null when advancing `fast.next.next`",
    ],
    aiNotesMarkdown:
      "Draw boxes and pointer arrows on paper (or watch Part 2 below) before writing code—every bug in linked lists is a misplaced arrow.",
    updatedAt: "Built-in starter guide",
  },
  trees: {
    summary:
      "Trees represent hierarchical relationships recursively. Depth-First Search explores root-to-leaf paths, Breadth-First Search groups by level, and BST/AVL trees keep keys ordered in O(log n) height.",
    keyPatterns: [
      "Post-order DFS returning subtree height/validity upward",
      "Level-order BFS queue snapshotting level size",
      "Range-bounded (lo, hi) recursion for BST validation",
    ],
    commonPitfalls: [
      "Checking only immediate left/right children instead of full ancestor bounds",
      "Forgetting balanced height guarantees (AVL rotations)",
    ],
    aiNotesMarkdown:
      "Most tree problems boil down to: 'If my left and right subtrees give me their answers, how do I combine them at the current node?'",
    updatedAt: "Built-in starter guide",
  },
  heap: {
    summary:
      "A Binary Heap maintains the minimum or maximum element at index 0 in O(1) peek and O(log n) push/pop, powering priority queues and Top-K streaming problems.",
    keyPatterns: [
      "Min-heap of size K to keep the K largest elements",
      "Two-heap split (Max-heap + Min-heap) for running medians",
      "Greedy scheduling by smallest/largest priority",
    ],
    commonPitfalls: [
      "Using a Max-Heap when a size-K Min-Heap solves Top-K Largest in O(n log k)",
      "Negating values in Python heapq to simulate a max-heap and forgetting to un-negate on pop",
    ],
    aiNotesMarkdown:
      "Whenever you repeatedly ask 'what is the smallest/largest item available right now?', reach for a Heap.",
    updatedAt: "Built-in starter guide",
  },
  backtracking: {
    summary:
      "Backtracking explores a decision tree systematically: choose an option, recurse deeper, and undo the choice on return to explore alternatives cleanly.",
    keyPatterns: [
      "Subsets (include/exclude or start-index loop)",
      "Permutations with a boolean `used` array",
      "Grid DFS marking cells temporarily visited",
    ],
    commonPitfalls: [
      "Appending a mutable path reference instead of a copy (`path.copy()` / `[...path]`)",
      "Forgetting to restore state after recursive calls return",
    ],
    aiNotesMarkdown:
      "Always write the 3 lines clearly: Choose -> Explore -> Unchoose.",
    updatedAt: "Built-in starter guide",
  },
  graphs: {
    summary:
      "Graphs model arbitrary networks of vertices and edges. BFS finds unweighted shortest paths, DFS detects components/cycles, Dijkstra solves weighted shortest paths, Kahn's sorts DAG dependencies, and Union-Find merges components.",
    keyPatterns: [
      "Adjacency list + visited set for BFS/DFS",
      "Dijkstra min-heap relaxation for non-negative weights",
      "In-degree queue (Kahn's) for prerequisite DAGs",
    ],
    commonPitfalls: [
      "Forgetting to mark nodes visited when enqueuing in BFS (causing duplicate queue entries)",
      "Using Dijkstra on graphs with negative edge weights",
    ],
    aiNotesMarkdown:
      "Drag nodes and run BFS, DFS, Dijkstra, Topological Sort, and Union-Find live in Part 2 below.",
    updatedAt: "Built-in starter guide",
  },
  dp: {
    summary:
      "Dynamic Programming avoids recomputing overlapping subproblems by caching memoized states or filling a bottom-up table from base cases.",
    keyPatterns: [
      "1D rolling state (Climbing Stairs / House Robber)",
      "Unbounded Knapsack (Coin Change)",
      "Subsequence DP (Longest Increasing Subsequence)",
    ],
    commonPitfalls: [
      "Applying greedy choices when subproblems require exploring multiple combinations",
      "Off-by-one table initialization on base case dp[0]",
    ],
    aiNotesMarkdown:
      "Define what `dp[i]` means in plain English first; the transition formula follows directly from the last decision.",
    updatedAt: "Built-in starter guide",
  },
  "sliding-window": {
    summary:
      "Sliding Window maintains a valid contiguous range [L..R] as R expands right and L shrinks left whenever a constraint is violated—turning O(n²) substring/subarray checks into O(n).",
    keyPatterns: [
      "Fixed window size K (add right, subtract left)",
      "Shrinkable window with char/frequency map",
      "Monotonic deque for Sliding Window Maximum",
    ],
    commonPitfalls: [
      "Forgetting to decrement or delete zero-count keys when advancing L",
      "Updating the best length before restoring window validity",
    ],
    aiNotesMarkdown:
      "Ask: 'If adding nums[R] breaks my window rule, how far must L move right to make it valid again?'",
    updatedAt: "Built-in starter guide",
  },
  "bit-math": {
    summary:
      "Bitwise operators (&, |, ^, <<, >>) manipulate binary digits directly in O(1) CPU instructions—solving unique-element, subset-mask, and power-of-two problems with zero extra memory.",
    keyPatterns: [
      "XOR cancellation (a ^ a = 0, a ^ 0 = a)",
      "Clear lowest set bit: n & (n - 1)",
      "Binary exponentiation by squaring in O(log n)",
    ],
    commonPitfalls: [
      "Operator precedence bugs: `==` binds tighter than `&` in C/C++/Java",
      "Signed vs unsigned right shift on negative integers",
    ],
    aiNotesMarkdown:
      "Whenever duplicates cancel out in pairs or a state has <= 20 boolean flags, reach for XOR or bitmasks.",
    updatedAt: "Built-in starter guide",
  },
  tries: {
    summary:
      "A Trie indexes strings character-by-character along shared prefix branches, giving O(L) insert/search/autocomplete independent of dictionary size.",
    keyPatterns: [
      "Standard 26-branch or hash-map TrieNode",
      "Wildcard '.' DFS branching across children",
      "KMP failure table (LPS) for O(N + M) substring matching",
    ],
    commonPitfalls: [
      "Returning true when a prefix exists without checking `isEndOfWord`",
      "Memory bloat from storing 26 null pointers when alphabet is large",
    ],
    aiNotesMarkdown:
      "Use a Trie whenever multiple strings share prefixes or you need DFS pruning across dictionary words.",
    updatedAt: "Built-in starter guide",
  },
  "ds-design": {
    summary:
      "Company design rounds combine primitive structures—such as a Hash Map + Doubly Linked List for O(1) LRU Cache—to hit strict latency bounds across every operation.",
    keyPatterns: [
      "Hash Map + Doubly Linked List (LRU Cache)",
      "Binary Search over timestamped version lists (TimeMap / Snapshot)",
      "Array + Index Map for O(1) RandomizedSet delete",
    ],
    commonPitfalls: [
      "Using a Singly Linked List in LRU Cache where deleting a middle node becomes O(n)",
      "Off-by-one eviction when updating an existing key at full capacity",
    ],
    aiNotesMarkdown:
      "First list the required time complexity of each method (get/put/remove), then pair two structures that cover each other's weakness.",
    updatedAt: "Built-in starter guide",
  },
  "intervals-greedy": {
    summary:
      "Sorting intervals by start or end time turns messy overlap comparisons into a single linear sweep or greedy selection pass.",
    keyPatterns: [
      "Sort by start time and merge if next.start <= cur.end",
      "Sort by end time to maximize non-overlapping intervals",
      "Min-heap of end times for Meeting Rooms II",
    ],
    commonPitfalls: [
      "Sorting by start time when maximizing non-overlapping count (must sort by end time!)",
      "Missing touching boundary equality (`<=` vs `<`)",
    ],
    aiNotesMarkdown:
      "90% of interval problems start with `intervals.sort(key=lambda x: x[0])` or `x[1]`.",
    updatedAt: "Built-in starter guide",
  },
  "dp-2d": {
    summary:
      "2D Dynamic Programming compares two sequences or tracks (index, remaining capacity) on a table dp[i][j]—powering LCS, Edit Distance, and 0/1 Knapsack.",
    keyPatterns: [
      "Two-string alignment (LCS / Edit Distance)",
      "0/1 Knapsack iterating capacity backwards in 1D",
      "Grid path counting & minimum path sum",
    ],
    commonPitfalls: [
      "Iterating knapsack weight forward (which turns 0/1 into unbounded reuse)",
      "Mixing up 1-based DP table indices with 0-based string indices",
    ],
    aiNotesMarkdown:
      "Draw a small 4x4 grid for dp[i][j] and verify row 0 and col 0 base cases before coding loops.",
    updatedAt: "Built-in starter guide",
  },
  "sorting-algorithms": {
    summary:
      "Sorting algorithms order elements so binary search, two pointers, greedy selection, and inversion counting run fast—spanning O(n log n) comparison sorts and O(n) linear bucket/counting sorts.",
    keyPatterns: [
      "Merge Sort divide-and-conquer for stability and inversion counts",
      "Lomuto / Hoare Quickselect for O(n) average Kth order statistic",
      "Dutch National Flag 3-way in-place partitioning",
    ],
    commonPitfalls: [
      "Worst-case O(n²) Quicksort without randomized pivot selection",
      "Off-by-one mid index splitting leading to infinite recursion",
    ],
    aiNotesMarkdown:
      "When an O(n²) brute force checks pairs (i < j), ask whether counting across Merge Sort halves solves it in O(n log n).",
    updatedAt: "Built-in starter guide",
  },
  "matrix-grids": {
    summary:
      "2D Matrix problems test careful boundary tracking (spiral layers, transpose + reverse rotations) and BFS/DFS four-directional flood-fill traversal.",
    keyPatterns: [
      "Layer-by-layer (top, bottom, left, right) spiral boundary shrinking",
      "Transpose + row-reverse for in-place 90-degree clockwise rotation",
      "Row-0 / Col-0 first-cell marker tricks for O(1) space zeroing",
    ],
    commonPitfalls: [
      "Forgetting to check out-of-bounds `0 <= r < rows && 0 <= c < cols`",
      "Overwriting row-0 before using matrix[0][0] as your row/col flag",
    ],
    aiNotesMarkdown:
      "Write `DIRS = [(1,0),(-1,0),(0,1),(0,-1)]` cleanly and check top<=bottom & left<=right inside spiral loops.",
    updatedAt: "Built-in starter guide",
  },
  "queues-deques": {
    summary:
      "Queues provide strict FIFO level processing while Double-Ended Queues (Deques) maintain monotonic candidates in O(1) amortized time for Sliding Window Maximum.",
    keyPatterns: [
      "Monotonic decreasing deque storing array indices",
      "Circular fixed-size ring buffer with `(head + size) % cap`",
      "Multi-source BFS Queue seeded with all starting coordinates",
    ],
    commonPitfalls: [
      "Evicting deque front by value instead of checking expired index `dq[0] <= i - k`",
      "Linear `list.pop(0)` in Python instead of `collections.deque.popleft()`",
    ],
    aiNotesMarkdown:
      "Any sliding-window max/min query over window size k is solved in O(n) with a monotonic deque of indices.",
    updatedAt: "Built-in starter guide",
  },
  "strings-advanced": {
    summary:
      "Linear-time string matching avoids O(n * m) backtracking by reusing prefix-suffix borders (KMP LPS array), Z-boxes, or polynomial rolling hashes (Rabin-Karp).",
    keyPatterns: [
      "KMP Longest Proper Prefix-Suffix (LPS) failure links",
      "Z-function matching prefix lengths in O(n)",
      "Palindrome center expansion & Manacher symmetry",
    ],
    commonPitfalls: [
      "Hash collisions in Rabin-Karp without verifying substring equality on hash match",
      "Resetting `j = 0` in KMP instead of `j = lps[j - 1]`",
    ],
    aiNotesMarkdown:
      "KMP `lps[i]` answers: if mismatch happens at `j`, which shorter prefix is already guaranteed to match?",
    updatedAt: "Built-in starter guide",
  },
  "recursion-subsets": {
    summary:
      "Recursion decomposes problems into identical smaller subproblems—powering fast binary exponentiation, balanced parenthesis generation, and divide-and-conquer reductions.",
    keyPatterns: [
      "Binary exponentiation halving exponent `n // 2` each call",
      "Counting open vs close parenthesis invariants",
      "Josephus recurrence `f(n, k) = (f(n - 1, k) + k) % n`",
    ],
    commonPitfalls: [
      "Missing base case causing stack overflow",
      "Ignoring negative exponents `x^(-n) = (1/x)^n` in pow(x, n)",
    ],
    aiNotesMarkdown:
      "Define the exact return contract of `solve(subproblem)` before tracing how base cases unwind.",
    updatedAt: "Built-in starter guide",
  },
  "bst-balanced": {
    summary:
      "Binary Search Trees maintain left < root < right everywhere, enabling O(h) search, validated min/max bounds, sorted inorder Kth-smallest, and O(h) Lowest Common Ancestor.",
    keyPatterns: [
      "Preorder bounds validation with `(lo, hi)` open interval",
      "Inorder traversal yielding sorted sequence for Kth smallest & BST recovery",
      "LCA split check: first node where `p` and `q` diverge left vs right",
    ],
    commonPitfalls: [
      "Only checking immediate children `node.left.val < node.val` instead of full subtree `(lo, hi)` bounds",
      "Forgetting BSTs can skew to height O(n) without balancing",
    ],
    aiNotesMarkdown:
      "If two nodes sit on opposite sides of `cur.val`, then `cur` MUST be their Lowest Common Ancestor in a BST.",
    updatedAt: "Built-in starter guide",
  },
  "greedy-scheduling": {
    summary:
      "Greedy algorithms lock in a locally optimal choice backed by an exchange argument—solving Jump Game reachability, Gas Station circular deficits, and Fractional Knapsack.",
    keyPatterns: [
      "Farthest-reach tracking in linear Jump Game passes",
      "Two-pass left-to-right + right-to-left neighbor constraint passes (Candy)",
      "Sorting by value/weight ratio or deadline slots",
    ],
    commonPitfalls: [
      "Using greedy on 0/1 Knapsack or general Coin Change where DP is required",
      "Forgetting that total gas >= total cost guarantees a unique circular start",
    ],
    aiNotesMarkdown:
      "Test your greedy hunch on a small counterexample first; if swapping any two choices never worsens the answer, greedy holds.",
    updatedAt: "Built-in starter guide",
  },
  "mst-dsu-scc": {
    summary:
      "Disjoint Set Union (Union-Find) merges dynamic components in near-O(1) inverse-Ackermann time, powering Kruskal's Minimum Spanning Tree, Accounts Merge, and cycle detection.",
    keyPatterns: [
      "Path compression + union by rank/size in DSU",
      "Kruskal's MST: sort edges ascending and union across different components",
      "Bellman-Ford (V - 1) relaxations for negative edges & cycle detection",
    ],
    commonPitfalls: [
      "Forgetting path compression in `find()` leading to O(n) chains",
      "Running Kruskal without sorting edges by weight ascending first",
    ],
    aiNotesMarkdown:
      "Whenever edges arrive dynamically or you need connected components without re-running DFS/BFS, use Union-Find.",
    updatedAt: "Built-in starter guide",
  },
  "prefix-diff-arrays": {
    summary:
      "Prefix sums and difference arrays trade O(n) preprocessing for O(1) range sum queries, O(1) interval updates, and fast XOR/parity subarray counting.",
    keyPatterns: [
      "Running prefix sum/XOR dictionary lookup (`pref ^ k`)",
      "Difference array `diff[l] += v; diff[r+1] -= v` for batch range updates",
      "Mapping 0 -> -1 for equal 0/1 balance subarrays",
    ],
    commonPitfalls: [
      "Forgetting to seed `{0: 1}` (or `{0: -1}`) before scanning element 0",
      "Off-by-one `r + 1` bounds check when applying difference increments",
    ],
    aiNotesMarkdown:
      "If multiple updates touch `[l..r]` before a final readout, NEVER loop inside each update—accumulate deltas in a Difference Array.",
    updatedAt: "Built-in starter guide",
  },
  "segment-fenwick-trees": {
    summary:
      "Fenwick (Binary Indexed) Trees and Segment Trees support dynamic range queries AND point/range updates both in O(log n) time—powering mutable range sums, minimums, and inversion counting.",
    keyPatterns: [
      "Fenwick `i += i & -i` updates and `i -= i & -i` prefix queries",
      "Iterative bottom-up Segment Tree for Range Min/Max/Sum",
      "Coordinate compression + BIT for Count of Smaller Numbers After Self",
    ],
    commonPitfalls: [
      "Mixing 0-based array indices with 1-based Fenwick Tree indexing (`idx + 1`)",
      "Neglecting neutral identity values (`0` for sum, `+inf` for min) outside query range",
    ],
    aiNotesMarkdown:
      "Use Fenwick Tree whenever the operation is invertible (Sum, XOR) and Segment Tree for non-invertible Range Min/Max.",
    updatedAt: "Built-in starter guide",
  },
  "number-theory-combinatorics": {
    summary:
      "Competitive & company math rounds rely on Euclidean GCD, modular arithmetic, Fermat modular inverses, prime sieves, and Pascal/combinatorial identities.",
    keyPatterns: [
      "Euclidean `gcd(a, b) = gcd(b, a % b)` and `lcm = a // gcd * b`",
      "Modular inverse `pow(a, MOD - 2, MOD)` for nCr modulo 10^9+7",
      "Smallest Prime Factor (SPF) sieve for O(log n) factorization",
    ],
    commonPitfalls: [
      "Dividing directly under modulo instead of multiplying by the modular inverse",
      "Multiplying before modding without checking overflow in fixed-width integers",
    ],
    aiNotesMarkdown:
      "Whenever answers are asked modulo `10^9 + 7` and involve division, compute `pow(den, MOD - 2, MOD)` using Fermat's Little Theorem.",
    updatedAt: "Built-in starter guide",
  },
  "geometry-sweep": {
    summary:
      "Computational geometry solves collinearity, convex hulls, overlapping areas, and skyline contours cleanly using integer cross products and coordinate-sorted sweep lines.",
    keyPatterns: [
      "2D cross product `(p2-p1) x (p3-p1)` for orientation & convex hull turns",
      "Reduced fraction `(dy/g, dx/g)` keys for exact collinear line slopes without float drift",
      "Max-heap active-height sweep line for Building Skyline",
    ],
    commonPitfalls: [
      "Floating-point precision errors when hashing line slopes instead of reduced `(dy, dx)` pairs",
      "Sorting x-events without properly breaking ties on start vs end heights",
    ],
    aiNotesMarkdown:
      "Avoid trigonometry and floats whenever possible—cross products and dot products keep all orientation checks exact in integers.",
    updatedAt: "Built-in starter guide",
  },
  "game-theory-simulation": {
    summary:
      "Optimal two-player games reduce either to mathematical invariants (Nim XOR sums, mod-cycle patterns) or Minimax interval DP tracking score differential `dp[l][r]`.",
    keyPatterns: [
      "Nim-sum XOR: first player wins iff `xor_all != 0`",
      "Interval Minimax DP: `dp[l][r] = max(a[l] - dp[l+1][r], a[r] - dp[l][r-1])`",
      "Direction vectors + state-tuple cycle detection for simulations",
    ],
    commonPitfalls: [
      "Simulating huge `10^9`-step games step-by-step instead of spotting periodicity or modulo cycles",
      "Tracking separate scores instead of score difference `(p1 - p2)` in Minimax DP",
    ],
    aiNotesMarkdown:
      "Compute small game states `n = 1..8` by hand first—Nim and Divisor Game winners often reveal clean mod/XOR invariants immediately.",
    updatedAt: "Built-in starter guide",
  },
  "bitmask-digit-dp": {
    summary:
      "Bitmask DP encodes subsets of up to ~20 items inside an integer bitmask (`mask | (1 << i)`), while Digit DP counts integers in `[0..N]` satisfying digit rules state by state.",
    keyPatterns: [
      "TSP / Assignment DP over `(mask, lastNode)` in `O(n^2 * 2^n)`",
      "Subset partition DP testing `submask = (submask - 1) & mask`",
      "Topological DAG DP propagating longest/counted paths along sorted edges",
    ],
    commonPitfalls: [
      "Using Bitmask DP when `n > 22` (`2^22` already exceeds memory/time limits)",
      "Parenthesizing bitwise ops wrong: `mask & (1 << i)` vs `mask & 1 << i`",
    ],
    aiNotesMarkdown:
      "Whenever you see `n <= 18` and every element can only be used once across subsets or permutations, think Bitmask DP.",
    updatedAt: "Built-in starter guide",
  },
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      topicAiGuides: DEFAULT_TOPIC_AI_GUIDES,
      customProblems: [],
      hiddenProblemIds: [],

      updateSettings: (patch) =>
        set((state) => ({
          settings: { ...state.settings, ...patch },
        })),

      saveTopicAiGuide: (topicId, content) =>
        set((state) => ({
          topicAiGuides: {
            ...state.topicAiGuides,
            [topicId]: { ...content, updatedAt: new Date().toLocaleString() },
          },
        })),

      addCustomProblem: (problem) =>
        set((state) => ({
          customProblems: [
            problem,
            ...state.customProblems.filter((p) => p.id !== problem.id),
          ],
        })),

      importCustomProblems: (problems) =>
        set((state) => {
          const byId = new Map(state.customProblems.map((p) => [p.id, p]));
          for (const p of problems) byId.set(p.id, p);
          return { customProblems: Array.from(byId.values()) };
        }),

      deleteCustomProblem: (id) =>
        set((state) => ({
          customProblems: state.customProblems.filter((p) => p.id !== id),
        })),

      toggleHideProblem: (id) =>
        set((state) => {
          const exists = state.hiddenProblemIds.includes(id);
          return {
            hiddenProblemIds: exists
              ? state.hiddenProblemIds.filter((x) => x !== id)
              : [...state.hiddenProblemIds, id],
          };
        }),

      resetAdminDefaults: () =>
        set(() => ({
          settings: DEFAULT_SETTINGS,
          topicAiGuides: DEFAULT_TOPIC_AI_GUIDES,
          customProblems: [],
          hiddenProblemIds: [],
        })),
    }),
    {
      name: "stack2heap-settings-v1",
    }
  )
);
