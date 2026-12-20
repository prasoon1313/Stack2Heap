export type TrackCategory =
  | "Memory & Foundations"
  | "Algorithms"
  | "Data Structures"
  | "Interview Prep";

export interface LearningTrack {
  id: string;
  title: string;
  subtitle: string;
  category: TrackCategory;
  badge: string;
  accentFrom: string;
  accentTo: string;
  diagramType: "memory" | "sorting" | "linear" | "trees" | "graphs" | "roadmap";
  modules: {
    label: string;
    href: string;
    kind: "lesson" | "visualizer" | "roadmap";
    slug: string;
  }[];
  primaryHref: string;
  primaryCta: string;
}

export interface SearchEntry {
  kind: "visualizer" | "lesson" | "problem" | "track" | "video";
  slug: string;
  title: string;
  subtitle: string;
  href: string;
  tags: string[];
}

export const LEARNING_TRACKS: LearningTrack[] = [
  {
    id: "memory-foundations",
    title: "C Memory, Pointers & Big-O",
    subtitle:
      "Watch variables allocate on the Stack, malloc blocks grow on the Heap, and pointers link addresses in real time.",
    category: "Memory & Foundations",
    badge: "Signature Track",
    accentFrom: "#8b5cf6",
    accentTo: "#06b6d4",
    diagramType: "memory",
    primaryHref: "/visualizers/memory-visualizer",
    primaryCta: "Open Memory Lab",
    modules: [
      { label: "Big-O Notation", href: "/lessons/big-o-notation", kind: "lesson", slug: "big-o-notation" },
      { label: "Pointers & Addresses", href: "/lessons/pointers-and-memory", kind: "lesson", slug: "pointers-and-memory" },
      { label: "Arrays in Memory", href: "/lessons/arrays-in-memory", kind: "lesson", slug: "arrays-in-memory" },
      { label: "Stack vs Heap Visualizer", href: "/visualizers/memory-visualizer", kind: "visualizer", slug: "memory-visualizer" },
    ],
  },
  {
    id: "sorting-algorithms",
    title: "Sorting & Race Comparisons",
    subtitle:
      "Trace every comparison, swap, partition, and merge step—or race two sorting algorithms head-to-head.",
    category: "Algorithms",
    badge: "Phase A",
    accentFrom: "#6366f1",
    accentTo: "#22d3ee",
    diagramType: "sorting",
    primaryHref: "/visualizers/bubble-sort",
    primaryCta: "Launch Bubble Sort",
    modules: [
      { label: "Bubble Sort", href: "/visualizers/bubble-sort", kind: "visualizer", slug: "bubble-sort" },
      { label: "Selection & Insertion", href: "/visualizers/selection-sort", kind: "visualizer", slug: "selection-sort" },
      { label: "Merge & Quick Sort", href: "/visualizers/merge-sort", kind: "visualizer", slug: "merge-sort" },
      { label: "Compare Race Mode", href: "/visualizers/compare", kind: "visualizer", slug: "compare" },
    ],
  },
  {
    id: "linear-structures",
    title: "Linear Data Structures",
    subtitle:
      "Interactive operation boxes for Arrays, Stacks, Queues, Singly/Doubly Linked Lists, and Hash Tables.",
    category: "Data Structures",
    badge: "Phase B",
    accentFrom: "#ec4899",
    accentTo: "#8b5cf6",
    diagramType: "linear",
    primaryHref: "/visualizers/linked-list",
    primaryCta: "Explore Linear Lab",
    modules: [
      { label: "Linked List Basics", href: "/lessons/linked-list-basics", kind: "lesson", slug: "linked-list-basics" },
      { label: "Dynamic Array & Stack", href: "/visualizers/stack", kind: "visualizer", slug: "stack" },
      { label: "Queue & Linked List", href: "/visualizers/linked-list", kind: "visualizer", slug: "linked-list" },
      { label: "Hash Table Collisions", href: "/visualizers/hash-table", kind: "visualizer", slug: "hash-table" },
    ],
  },
  {
    id: "trees-heaps",
    title: "Trees, AVL Rotations & Heaps",
    subtitle:
      "See BST insertions, AVL left/right rebalancing rotations, Min/Max Heapify, Tries, and all 4 traversals.",
    category: "Data Structures",
    badge: "Phase C",
    accentFrom: "#14b8a6",
    accentTo: "#3b82f6",
    diagramType: "trees",
    primaryHref: "/visualizers/bst",
    primaryCta: "Explore Trees",
    modules: [
      { label: "Binary Search Tree", href: "/visualizers/bst", kind: "visualizer", slug: "bst" },
      { label: "AVL Self-Balancing", href: "/visualizers/avl", kind: "visualizer", slug: "avl" },
      { label: "Min / Max Heap", href: "/visualizers/heap", kind: "visualizer", slug: "heap" },
      { label: "Prefix Trie", href: "/visualizers/trie", kind: "visualizer", slug: "trie" },
    ],
  },
  {
    id: "graphs-pathfinding",
    title: "Graphs & Shortest Paths",
    subtitle:
      "Drag nodes, wire weighted edges, and animate BFS, DFS, Dijkstra, Topological Sort, and Union-Find.",
    category: "Algorithms",
    badge: "Phase D",
    accentFrom: "#f59e0b",
    accentTo: "#ef4444",
    diagramType: "graphs",
    primaryHref: "/visualizers/bfs",
    primaryCta: "Open Graph Studio",
    modules: [
      { label: "Breadth-First Search", href: "/visualizers/bfs", kind: "visualizer", slug: "bfs" },
      { label: "Depth-First Search", href: "/visualizers/dfs", kind: "visualizer", slug: "dfs" },
      { label: "Dijkstra Shortest Path", href: "/visualizers/dijkstra", kind: "visualizer", slug: "dijkstra" },
      { label: "Topological Sort & DSU", href: "/visualizers/topological-sort", kind: "visualizer", slug: "topological-sort" },
    ],
  },
  {
    id: "interview-roadmap",
    title: "Complete Striver & LeetCode Sheet",
    subtitle:
      "Master 30 interview-ready DSA topics across 300 original problems with hints, pseudocode video courses, Monaco editor, and live test runner.",
    category: "Interview Prep",
    badge: "300 Problems",
    accentFrom: "#8b5cf6",
    accentTo: "#10b981",
    diagramType: "roadmap",
    primaryHref: "/roadmap",
    primaryCta: "View 30-Topic Roadmap",
    modules: [
      { label: "Why Study DSA & Patterns", href: "/why-dsa", kind: "roadmap", slug: "why-dsa" },
      { label: "16-Topic Video Course", href: "/videos", kind: "roadmap", slug: "videos" },
      { label: "Interactive 30-Topic Graph", href: "/roadmap", kind: "roadmap", slug: "roadmap" },
      { label: "All 300 Practice Problems", href: "/problems", kind: "roadmap", slug: "problems" },
    ],
  },
];

export const SEARCH_CATALOG: SearchEntry[] = [
  {
    kind: "visualizer",
    slug: "bubble-sort",
    title: "Bubble Sort Visualizer",
    subtitle: "Phase A • Sorting • O(n²) adjacent swaps",
    href: "/visualizers/bubble-sort",
    tags: ["sorting", "array", "bubble"],
  },
  {
    kind: "visualizer",
    slug: "selection-sort",
    title: "Selection Sort Visualizer",
    subtitle: "Phase A • Sorting • Minimum element selection",
    href: "/visualizers/selection-sort",
    tags: ["sorting", "selection"],
  },
  {
    kind: "visualizer",
    slug: "insertion-sort",
    title: "Insertion Sort Visualizer",
    subtitle: "Phase A • Sorting • Sorted prefix shifting",
    href: "/visualizers/insertion-sort",
    tags: ["sorting", "insertion"],
  },
  {
    kind: "visualizer",
    slug: "merge-sort",
    title: "Merge Sort Visualizer",
    subtitle: "Phase A • Divide & Conquer • O(n log n)",
    href: "/visualizers/merge-sort",
    tags: ["sorting", "merge", "recursion"],
  },
  {
    kind: "visualizer",
    slug: "quick-sort",
    title: "Quick Sort Visualizer",
    subtitle: "Phase A • Partitioning • Pivot placement",
    href: "/visualizers/quick-sort",
    tags: ["sorting", "quick", "pivot"],
  },
  {
    kind: "visualizer",
    slug: "heap-sort",
    title: "Heap Sort Visualizer",
    subtitle: "Phase A • Binary Heap • In-place O(n log n)",
    href: "/visualizers/heap-sort",
    tags: ["sorting", "heap"],
  },
  {
    kind: "visualizer",
    slug: "compare",
    title: "Sorting Algorithm Race Mode",
    subtitle: "Side-by-side comparison of two sorting algorithms",
    href: "/visualizers/compare",
    tags: ["compare", "race", "sorting"],
  },
  {
    kind: "visualizer",
    slug: "stack",
    title: "Stack Playground",
    subtitle: "Phase B • LIFO Push / Pop / Peek operations",
    href: "/visualizers/stack",
    tags: ["linear", "stack", "lifo"],
  },
  {
    kind: "visualizer",
    slug: "queue",
    title: "Queue Playground",
    subtitle: "Phase B • FIFO Enqueue / Dequeue operations",
    href: "/visualizers/queue",
    tags: ["linear", "queue", "fifo"],
  },
  {
    kind: "visualizer",
    slug: "linked-list",
    title: "Linked List Playground",
    subtitle: "Phase B • Singly & Doubly Linked List pointers",
    href: "/visualizers/linked-list",
    tags: ["linear", "linked list", "pointers"],
  },
  {
    kind: "visualizer",
    slug: "hash-table",
    title: "Hash Table Visualizer",
    subtitle: "Phase B • Chaining & Open Addressing",
    href: "/visualizers/hash-table",
    tags: ["hash", "table", "hashing"],
  },
  {
    kind: "visualizer",
    slug: "bst",
    title: "Binary Search Tree & Traversals",
    subtitle: "Phase C • Insert, Delete, Search, Traversals",
    href: "/visualizers/bst",
    tags: ["tree", "bst", "traversal"],
  },
  {
    kind: "visualizer",
    slug: "avl",
    title: "AVL Tree Rotations",
    subtitle: "Phase C • Self-balancing LL, RR, LR, RL rotations",
    href: "/visualizers/avl",
    tags: ["tree", "avl", "rotation"],
  },
  {
    kind: "visualizer",
    slug: "heap",
    title: "Min / Max Heap Visualizer",
    subtitle: "Phase C • Priority Queue Heapify",
    href: "/visualizers/heap",
    tags: ["heap", "priority queue"],
  },
  {
    kind: "visualizer",
    slug: "trie",
    title: "Trie (Prefix Tree) Visualizer",
    subtitle: "Phase C • Prefix insert & search",
    href: "/visualizers/trie",
    tags: ["trie", "string", "prefix"],
  },
  {
    kind: "visualizer",
    slug: "bfs",
    title: "BFS Graph Traversal",
    subtitle: "Phase D • Shortest unweighted path with Queue",
    href: "/visualizers/bfs",
    tags: ["graph", "bfs", "queue"],
  },
  {
    kind: "visualizer",
    slug: "dfs",
    title: "DFS Graph Traversal",
    subtitle: "Phase D • Recursive depth exploration",
    href: "/visualizers/dfs",
    tags: ["graph", "dfs"],
  },
  {
    kind: "visualizer",
    slug: "dijkstra",
    title: "Dijkstra's Shortest Path",
    subtitle: "Phase D • Weighted greedy relaxation",
    href: "/visualizers/dijkstra",
    tags: ["graph", "dijkstra", "weighted"],
  },
  {
    kind: "visualizer",
    slug: "topological-sort",
    title: "Topological Sort (Kahn's)",
    subtitle: "Phase D • DAG ordering & in-degrees",
    href: "/visualizers/topological-sort",
    tags: ["graph", "dag", "topological"],
  },
  {
    kind: "visualizer",
    slug: "union-find",
    title: "Union-Find (Disjoint Set)",
    subtitle: "Phase D • Path compression & union by rank",
    href: "/visualizers/union-find",
    tags: ["graph", "union find", "dsu"],
  },
  {
    kind: "visualizer",
    slug: "memory-visualizer",
    title: "C Stack vs Heap Memory Visualizer",
    subtitle: "Phase E • Stack frames, pointers, malloc & free",
    href: "/visualizers/memory-visualizer",
    tags: ["memory", "stack", "heap", "pointers", "malloc", "c"],
  },
  {
    kind: "lesson",
    slug: "big-o-notation",
    title: "Big-O & Asymptotic Complexity",
    subtitle: "Lesson • Time & space growth intuition",
    href: "/lessons/big-o-notation",
    tags: ["lesson", "complexity", "big-o"],
  },
  {
    kind: "lesson",
    slug: "pointers-and-memory",
    title: "Pointers, Addresses & Dereferencing",
    subtitle: "Lesson • Memory addresses, Stack vs Heap",
    href: "/lessons/pointers-and-memory",
    tags: ["lesson", "pointers", "memory", "c"],
  },
  {
    kind: "lesson",
    slug: "arrays-in-memory",
    title: "Arrays in Contiguous Memory",
    subtitle: "Lesson • Pointer arithmetic & O(1) indexing",
    href: "/lessons/arrays-in-memory",
    tags: ["lesson", "arrays", "memory"],
  },
  {
    kind: "lesson",
    slug: "linked-list-basics",
    title: "Linked List Basics",
    subtitle: "Lesson • Heap nodes, head pointers & traversal",
    href: "/lessons/linked-list-basics",
    tags: ["lesson", "linked list", "pointers"],
  },
  {
    kind: "video",
    slug: "videos-playlist",
    title: "DSA 16-Episode Animated Video Course",
    subtitle: "5+ min deep dives with synchronized pseudocode & memory traces",
    href: "/videos",
    tags: ["video", "course", "pseudocode", "playlist", "animation"],
  },
  {
    kind: "track",
    slug: "dsa-arcade",
    title: "DSA Arcade & 4-Zone World Map",
    subtitle: "Play Zone 1 & Zone 2 games: Window Catcher, Twin Lasers, Bracket Blaster, Ticket Rush, Treasure Halving, Sort Duel & Locker Heist",
    href: "/arcade",
    tags: ["arcade", "games", "window catcher", "twin lasers", "bracket blaster", "ticket rush", "treasure halving", "sort duel", "locker heist", "xp"],
  },
  {
    kind: "track",
    slug: "web-ide-playground",
    title: "Web IDE & Compiler Sandbox",
    subtitle: "Run Python, JavaScript, TypeScript, C, C++, Go, Ruby & Swift directly with custom stdin",
    href: "/playground",
    tags: ["ide", "playground", "compiler", "run code", "sandbox", "python", "cpp", "c"],
  },
  {
    kind: "track",
    slug: "why-dsa",
    title: "Why Study DSA & How to Relate to Problems",
    subtitle: "Scale intuition, real-world analogies, constraint cheat sheet & pattern decoder",
    href: "/why-dsa",
    tags: ["why", "dsa", "intuition", "patterns", "constraints", "analogies"],
  },
  {
    kind: "track",
    slug: "topics-hub",
    title: "30 Striver & LeetCode Topic Guides",
    subtitle: "AI intuition notes paired with live algorithm visualizers",
    href: "/topics",
    tags: ["topics", "sorting", "matrix", "queues", "strings", "kmp", "bst", "greedy", "mst", "dsu", "segment tree", "fenwick", "bitmask"],
  },
  {
    kind: "track",
    slug: "web-ide",
    title: "Interactive Multi-Language Web IDE",
    subtitle: "Write & run Python, JS, TypeScript, C++, C, Go, Ruby, and Swift with live stdin/stdout",
    href: "/playground",
    tags: ["ide", "playground", "compiler", "runner", "python", "cpp", "c", "javascript", "typescript", "go"],
  },
  {
    kind: "track",
    slug: "otp-profile",
    title: "OTP Sign In & Developer Profile",
    subtitle: "Verify via 6-digit OTP to track streaks, solved questions, badges & customize your profile",
    href: "/profile",
    tags: ["login", "otp", "profile", "streak", "badges", "account"],
  },
];
