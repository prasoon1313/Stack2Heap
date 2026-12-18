import type { VideoEpisode } from "../types";
import {
  buildDeepEpisodeScenes,
  computeEpisodeDurationLabel,
} from "./builder";

const ep13Scenes = buildDeepEpisodeScenes({
  prefix: "ep13",
  order: 13,
  title: "Intervals & Greedy Sweep",
  subtitle: "Sorting intervals by start/end time & proving greedy exchange optimality",
  intuitionNarration:
    "Hi friends! When given scattered meeting intervals, checking every pair costs O(n²). Once we sort intervals by start time, every overlapping range lands right beside its neighbor for one linear sweep!",
  conceptVisual: {
    kind: "concept",
    topicTag: "INTERVALS & GREEDY",
    centerTitle: "Overlap Condition After Sorting",
    blocks: [
      { label: "[prevStart, prevEnd]", sub: "Current Span" },
      { label: "curStart <= prevEnd", sub: "Overlap -> max(end)", active: true },
    ],
    callout: {
      targetLabel: "Two Greedy Sort Rules",
      pills: ["Merge: Sort by Start", "Max Non-Overlap: Sort by End", "Time O(n log n)"],
      summaryBadge: "Greedy Sweep",
    },
    caption: "Sorting turns unordered timelines into a sequential merge",
  },
  pseudocodeLines: [
    "procedure mergeIntervals(ivs):",
    "  sort(ivs by start)",
    "  merged = [ivs[0]]",
    "  for [s, e] in ivs[1..]:",
    "    if s <= merged.back().end:",
    "      merged.back().end = max(merged.back().end, e)",
    "    else: merged.append([s, e])",
  ],
  codeLines: [
    "sort(ivs.begin(), ivs.end());",
    "vector<vector<int>> out = {ivs[0]};",
    "for (int i = 1; i < n; i++) {",
    "  if (ivs[i][0] <= out.back()[1])",
    "    out.back()[1] = max(out.back()[1], ivs[i][1]);",
    "  else out.push_back(ivs[i]);",
    "}",
  ],
  visualSteps: [
    {
      chapter: "4. Sort & Merge Overlap",
      actTitle: { kicker: "ACT 1", heading: "Merge [1,3] and [2,6]" },
      pseudoHighlight: [2, 5, 6],
      codeHighlight: [1, 4, 5],
      checkBadge: { line: 4, status: "pass" },
      narration:
        "After sorting, [2, 6] has start 2 <= previous end 3! We extend the end to max(3, 6) = 6, merging them into [1, 6].",
      visual: {
        kind: "array",
        label: "2 <= 3 -> merge into [1, 6]",
        items: [
          { value: "[1,3]", state: "active" },
          { value: "[2,6]", state: "active" },
          { value: "[8,10]", state: "default" },
          { value: "[15,18]", state: "default" },
        ],
        pointers: { merged: 0 },
      },
      output: ["out = [[1, 6]]"],
    },
    {
      chapter: "5. Disjoint Interval",
      actTitle: { kicker: "ACT 2", heading: "Append Non-Overlapping Intervals" },
      pseudoHighlight: [7],
      codeHighlight: [6],
      narration:
        "[8, 10] starts after 6, so it cannot merge—append [8, 10] and [15, 18] cleanly.",
      visual: {
        kind: "array",
        label: "Final Merged Intervals",
        items: [
          { value: "[1,6]", state: "match" },
          { value: "[8,10]", state: "sorted" },
          { value: "[15,18]", state: "sorted" },
        ],
      },
      output: ["[[1,6], [8,10], [15,18]]"],
    },
  ],
  edgeCaseNarration:
    "Clarify whether touching endpoints like `[1, 4]` and `[4, 5]` count as overlapping (`<=` vs `<`). When minimizing interval removals, sort by END time instead of start time!",
  complexityNarration:
    "Sorting dominates at O(n log n) time; the linear merge sweep is O(n) time and O(n) output space.",
  complexityBadge: "Time O(n log n) • Space O(n)",
  interviewTakeaway:
    "Merge intervals by sorting START time; maximize non-overlapping intervals by sorting END time.",
});

const ep14Scenes = buildDeepEpisodeScenes({
  prefix: "ep14",
  order: 14,
  title: "Graphs, BFS & Dijkstra",
  subtitle: "Adjacency lists, BFS unweighted waves, Dijkstra & Kahn's topological sort",
  intuitionNarration:
    "Hi friends! Graphs represent interconnected networks that can contain cycles. The single golden rule of Graph traversal is marking each vertex visited the instant it enters the Queue so no cycle causes an infinite loop!",
  conceptVisual: {
    kind: "concept",
    topicTag: "GRAPHS & SHORTEST PATH",
    centerTitle: "FIFO Waves vs Weighted Priority",
    blocks: [
      { label: "Adjacency List", sub: "adj[u] Neighbors" },
      { label: "Visited Guard", sub: "Prevent Cycles", active: true },
      { label: "Queue / Min-Heap", sub: "BFS / Dijkstra" },
    ],
    callout: {
      targetLabel: "Pick the Right Engine",
      pills: ["BFS: Unweighted", "Dijkstra: Positive Weights", "Kahn's: DAG Prereqs"],
      summaryBadge: "O(V + E)",
    },
    caption: "Queue guarantees nodes are discovered in increasing hop distance",
  },
  pseudocodeLines: [
    "procedure bfs(adj, start):",
    "  q = [start]; visited.add(start)",
    "  while q not empty:",
    "    u = q.dequeue()",
    "    for v in adj[u]:",
    "      if v not in visited: visited.add(v); q.enqueue(v)",
  ],
  codeLines: [
    "queue<int> q; q.push(start); vis[start] = 1;",
    "while (!q.empty()) {",
    "  int u = q.front(); q.pop();",
    "  for (int v : adj[u])",
    "    if (!vis[v]) { vis[v] = 1; q.push(v); }",
    "}",
  ],
  visualSteps: [
    {
      chapter: "4. Wave 1 (Distance 1)",
      actTitle: { kicker: "ACT 1", heading: "Enqueue Neighbors from Start A" },
      pseudoHighlight: [2, 4, 6],
      codeHighlight: [3, 5],
      checkBadge: { line: 5, status: "pass" },
      narration:
        "Pop A and enqueue unvisited neighbors B and C, marking both visited immediately so D won't enqueue duplicates later.",
      visual: {
        kind: "diagram",
        diagramTitle: "Wave 1: A -> B, C",
        nodes: [
          { id: "A", label: "A", sublabel: "d=0", x: 100, y: 150, state: "done" },
          { id: "B", label: "B", sublabel: "d=1", x: 250, y: 75, state: "active" },
          { id: "C", label: "C", sublabel: "d=1", x: 250, y: 225, state: "active" },
          { id: "D", label: "D", sublabel: "?", x: 420, y: 150, state: "default" },
        ],
        edges: [
          { from: "A", to: "B", active: true },
          { from: "A", to: "C", active: true },
          { from: "B", to: "D" },
          { from: "C", to: "D" },
        ],
        auxTitle: "Queue",
        auxItems: [{ label: "B", active: true }, { label: "C", active: true }],
      },
      output: ["Visited: A"],
    },
    {
      chapter: "5. Wave 2 (Reach D)",
      actTitle: { kicker: "ACT 2", heading: "Shortest Path Reaches D at Distance 2" },
      pseudoHighlight: [3, 6],
      codeHighlight: [2, 5],
      narration:
        "Dequeuing B discovers D at distance 2. When edges carry positive weights, swap the FIFO Queue for a Min-Heap (Dijkstra's algorithm)!",
      visual: {
        kind: "diagram",
        diagramTitle: "BFS Complete: shortest distances settled ✓",
        nodes: [
          { id: "A", label: "A", sublabel: "d=0", x: 100, y: 150, state: "done" },
          { id: "B", label: "B", sublabel: "d=1", x: 250, y: 75, state: "done" },
          { id: "C", label: "C", sublabel: "d=1", x: 250, y: 225, state: "done" },
          { id: "D", label: "D", sublabel: "d=2", x: 420, y: 150, state: "active" },
        ],
        edges: [
          { from: "A", to: "B", active: true },
          { from: "A", to: "C", active: true },
          { from: "B", to: "D", active: true },
          { from: "C", to: "D" },
        ],
        auxTitle: "Order",
        auxItems: [{ label: "A" }, { label: "B" }, { label: "C" }, { label: "D", active: true }],
      },
      output: ["Order: A B C D"],
    },
  ],
  edgeCaseNarration:
    "Always loop over ALL vertices `0..n-1` for disconnected components! Never use Dijkstra on negative edge weights, and check `processed == n` in Kahn's Topological Sort to detect directed cycles.",
  complexityNarration:
    "BFS and DFS visit every vertex and edge once in O(V + E) time and O(V) space. Dijkstra with a binary heap runs in O((V + E) log V).",
  complexityBadge: "BFS/DFS O(V + E) • Dijkstra O((V+E) log V)",
  interviewTakeaway:
    "Choose BFS for unweighted shortest paths, Kahn's in-degree sort for DAG prerequisites, and Union-Find for dynamic connectivity.",
});

const ep15Scenes = buildDeepEpisodeScenes({
  prefix: "ep15",
  order: 15,
  title: "1D Dynamic Programming",
  subtitle: "From exponential recursion trees to O(n) tabulation and O(1) space",
  intuitionNarration:
    "Hi friends! Pure recursion often solves the exact same subproblem millions of times. By storing each result once inside a 1D dp array from base case up to n, Dynamic Programming turns exponential trees into linear loops!",
  conceptVisual: {
    kind: "concept",
    topicTag: "1D DYNAMIC PROGRAMMING",
    centerTitle: "Optimal Substructure & Overlapping Subproblems",
    blocks: [
      { label: "dp[i - 2]", sub: "Two Steps Back" },
      { label: "dp[i - 1]", sub: "One Step Back" },
      { label: "dp[i] = sum", sub: "Current Answer", active: true },
    ],
    callout: {
      targetLabel: "3 Steps to Any DP",
      pills: ["1. Define dp[i]", "2. Seed Base Cases", "3. Write Transition"],
      summaryBadge: "O(n) -> O(1)",
    },
    caption: "Rolling variables keep only the last 2 states in O(1) memory",
  },
  pseudocodeLines: [
    "procedure climbWays(n):",
    "  if n <= 1: return 1",
    "  dp[0] = 1; dp[1] = 1",
    "  for i = 2 to n:",
    "    dp[i] = dp[i - 1] + dp[i - 2]",
    "  return dp[n]",
  ],
  codeLines: [
    "if (n <= 1) return 1;",
    "int prev2 = 1, prev1 = 1;",
    "for (int i = 2; i <= n; i++) {",
    "  int cur = prev1 + prev2;",
    "  prev2 = prev1; prev1 = cur;",
    "}",
    "return prev1;",
  ],
  visualSteps: [
    {
      chapter: "4. Base Cases dp[0], dp[1]",
      actTitle: { kicker: "ACT 1", heading: "Seed Base Cases in Memory" },
      pseudoHighlight: [3],
      codeHighlight: [2],
      narration:
        "There is 1 way to stay at step 0 and 1 way to reach step 1. Seed dp[0] = 1 and dp[1] = 1.",
      visual: {
        kind: "array",
        label: "Base Cases Seeded",
        items: [
          { value: 1, address: "dp[0]", state: "sorted" },
          { value: 1, address: "dp[1]", state: "sorted" },
          { value: "?", address: "dp[2]", state: "default" },
          { value: "?", address: "dp[3]", state: "default" },
          { value: "?", address: "dp[4]", state: "default" },
        ],
      },
    },
    {
      chapter: "5. Recurrence Transition",
      actTitle: { kicker: "ACT 2", heading: "Fill Table Bottom-Up" },
      pseudoHighlight: [4, 5, 6],
      codeHighlight: [3, 4, 5, 7],
      checkBadge: { line: 4, status: "pass" },
      narration:
        "Each step adds the previous two values: dp[2]=2, dp[3]=3, dp[4]=5. Because we only ever look back 2 slots, two rolling variables reduce memory from O(n) to O(1)!",
      visual: {
        kind: "array",
        label: "dp[4] = dp[3] + dp[2] = 3 + 2 = 5 ✓",
        formula: "dp[i] = dp[i - 1] + dp[i - 2]",
        items: [
          { value: 1, address: "dp[0]", state: "sorted" },
          { value: 1, address: "dp[1]", state: "sorted" },
          { value: 2, address: "dp[2]", state: "active" },
          { value: 3, address: "dp[3]", state: "active" },
          { value: 5, address: "dp[4]", state: "match" },
        ],
        pointers: { cur: 4 },
      },
      output: ["ways(4) = 5"],
    },
  ],
  edgeCaseNarration:
    "Check n == 0 and n == 1 upfront before accessing dp[1]. For Coin Change, remember greedy fails on [1, 3, 4] for target 6—only DP finds 3 + 3 = 2 coins.",
  complexityNarration:
    "Bottom-up tabulation runs a single loop of n steps in O(n) time, and rolling variables optimize auxiliary space to O(1).",
  complexityBadge: "Time O(n) • Rolling Space O(1)",
  interviewTakeaway:
    "State what `dp[i]` represents in plain English first, verify base cases, then write the transition.",
});

const ep16Scenes = buildDeepEpisodeScenes({
  prefix: "ep16",
  order: 16,
  title: "2D Dynamic Programming & Knapsack",
  subtitle: "LCS string alignment, Edit Distance & 0/1 Knapsack backward sweep",
  intuitionNarration:
    "Hi friends! Whenever a problem tracks TWO changing parameters—like prefixes of two strings or an item index plus remaining knapsack capacity—each cell dp[i][j] summarizes one subproblem inside a 2D table!",
  conceptVisual: {
    kind: "concept",
    topicTag: "2D DYNAMIC PROGRAMMING",
    centerTitle: "Two-Dimensional State Table dp[i][j]",
    blocks: [
      { label: "i (Row)", sub: "String A / Item" },
      { label: "j (Col)", sub: "String B / Weight" },
      { label: "Match / Take", sub: "1 + dp[i+1][j+1]", active: true },
    ],
    callout: {
      targetLabel: "Top 2D Patterns",
      pills: ["LCS String Match", "Edit Distance", "0/1 Knapsack (w reverse)"],
      summaryBadge: "O(m × n)",
    },
    caption: "Every cell depends only on adjacent solved cells",
  },
  pseudocodeLines: [
    "procedure lcs(a, b):",
    "  dp = (m+1) x (n+1) zeroes",
    "  for i = m-1 down to 0:",
    "    for j = n-1 down to 0:",
    "      if a[i] == b[j]: dp[i][j] = 1 + dp[i+1][j+1]",
    "      else: dp[i][j] = max(dp[i+1][j], dp[i][j+1])",
  ],
  codeLines: [
    "int dp[m+1][n+1] = {};",
    "for (int i = m-1; i >= 0; i--)",
    "  for (int j = n-1; j >= 0; j--)",
    "    dp[i][j] = (a[i]==b[j])",
    "      ? 1 + dp[i+1][j+1]",
    "      : max(dp[i+1][j], dp[i][j+1]);",
  ],
  visualSteps: [
    {
      chapter: "4. Matching vs Skipping",
      actTitle: { kicker: "ACT 1", heading: "Compare Two Sequences in 2D Table" },
      pseudoHighlight: [5, 6],
      codeHighlight: [4, 5, 6],
      checkBadge: { line: 4, status: "pass" },
      narration:
        "Comparing \"abcde\" and \"ace\": whenever a[i] == b[j], take 1 plus the diagonal cell dp[i+1][j+1]. Otherwise inherit the max of skipping in a or skipping in b.",
      visual: {
        kind: "array",
        label: "LCS(\"abcde\", \"ace\") = \"ace\" (length 3)",
        formula: "match -> 1 + diag | mismatch -> max(down, right)",
        items: [
          { value: "a", address: "match", state: "match" },
          { value: "b", address: "skip", state: "eliminated" },
          { value: "c", address: "match", state: "match" },
          { value: "d", address: "skip", state: "eliminated" },
          { value: "e", address: "match", state: "match" },
        ],
      },
      output: ["LCS length = 3"],
    },
    {
      chapter: "5. 0/1 Knapsack Space Trick",
      actTitle: { kicker: "ACT 2", heading: "Backward Capacity Sweep in 0/1 Knapsack" },
      pseudoHighlight: [3, 4],
      codeHighlight: [2, 3],
      narration:
        "In 0/1 Knapsack, iterating capacity backward `for c = cap down to weight[i]` compresses a 2D table into a 1D array without reusing the same item twice!",
      visual: {
        kind: "array",
        label: "0/1 Knapsack: wt=[1,3,4], val=[15,20,30], cap=4",
        items: [
          { value: 0, address: "cap 0", state: "sorted" },
          { value: 15, address: "cap 1", state: "sorted" },
          { value: 15, address: "cap 2", state: "default" },
          { value: 20, address: "cap 3", state: "active" },
          { value: 35, address: "cap 4", state: "match" },
        ],
        pointers: { best: 4 },
      },
      output: ["max value = 35"],
    },
  ],
  edgeCaseNarration:
    "Watch off-by-one indexing between 1-based DP row/column lengths and 0-based string indices. For Edit Distance, initialize row 0 and col 0 to `i` and `j` (cost of empty-string insertions/deletions).",
  complexityNarration:
    "2D string DP runs in O(m · n) time and O(m · n) space (reducible to O(min(m, n)) rolling rows when reconstruction isn't needed).",
  complexityBadge: "Time O(m · n) • Space O(min(m, n))",
  interviewTakeaway:
    "Master the 4 flagship 2D DP templates: LCS, Edit Distance, 0/1 Knapsack (backward loop), and Unbounded Knapsack (forward loop).",
});

export const EPISODES_13_16: VideoEpisode[] = [
  {
    order: 13,
    slug: "13-intervals-greedy",
    moduleGroup: "4. Greedy, Graphs & Dynamic Programming",
    title: "Intervals & Greedy Sweep",
    subtitle: "Merge overlaps, meeting rooms & earliest-finish greedy proofs.",
    durationLabel: computeEpisodeDurationLabel(ep13Scenes),
    topicId: "intervals-greedy",
    relatedVisualizer: "quick-sort",
    scenes: ep13Scenes,
  },
  {
    order: 14,
    slug: "14-graphs-bfs-dijkstra",
    moduleGroup: "4. Greedy, Graphs & Dynamic Programming",
    title: "Graphs, BFS & Dijkstra",
    subtitle: "Shortest paths, visited guards, Kahn's DAG sort & Union-Find.",
    durationLabel: computeEpisodeDurationLabel(ep14Scenes),
    topicId: "graphs",
    relatedVisualizer: "bfs",
    scenes: ep14Scenes,
  },
  {
    order: 15,
    slug: "15-dynamic-programming-1d",
    moduleGroup: "4. Greedy, Graphs & Dynamic Programming",
    title: "1D Dynamic Programming",
    subtitle: "Eliminating overlapping recursion via bottom-up rolling states.",
    durationLabel: computeEpisodeDurationLabel(ep15Scenes),
    topicId: "dp",
    relatedVisualizer: "memory-visualizer",
    scenes: ep15Scenes,
  },
  {
    order: 16,
    slug: "16-dynamic-programming-2d",
    moduleGroup: "4. Greedy, Graphs & Dynamic Programming",
    title: "2D DP & Knapsack",
    subtitle: "LCS alignment, Edit Distance & 0/1 Knapsack backward sweeps.",
    durationLabel: computeEpisodeDurationLabel(ep16Scenes),
    topicId: "dp-2d",
    relatedVisualizer: "array",
    scenes: ep16Scenes,
  },
];
