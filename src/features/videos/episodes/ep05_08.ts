import type { VideoEpisode } from "../types";
import {
  buildDeepEpisodeScenes,
  computeEpisodeDurationLabel,
} from "./builder";

const ep05Scenes = buildDeepEpisodeScenes({
  prefix: "ep05",
  order: 5,
  title: "Binary Search & Parametric Search",
  subtitle: "Halving monotonic search spaces in O(log n) without overflow",
  intuitionNarration:
    "Hi friends! Scanning 1 billion sorted items linearly takes 1 billion comparisons. Binary Search checks only the middle index and throws away half the remaining array every single step—finishing in at most 30 steps!",
  conceptVisual: {
    kind: "concept",
    topicTag: "BINARY SEARCH",
    centerTitle: "Halving Monotonic Search Space",
    blocks: [
      { label: "lo .. mid-1", sub: "Target < mid" },
      { label: "mid", sub: "lo + (hi-lo)/2", active: true },
      { label: "mid+1 .. hi", sub: "Target > mid" },
    ],
    callout: {
      targetLabel: "Why Monotonicity Works",
      pills: ["10^9 -> 5x10^8 -> ... -> 1", "Overflow-safe mid", "O(log n)"],
      summaryBadge: "Log₂(N)",
    },
    caption: "Every failed guess eliminates half the remaining candidates",
  },
  pseudocodeLines: [
    "procedure binarySearch(arr, target):",
    "  lo = 0; hi = length(arr) - 1",
    "  while lo <= hi:",
    "    mid = lo + floor((hi - lo) / 2)",
    "    if arr[mid] == target: return mid",
    "    if arr[mid] < target: lo = mid + 1",
    "    else: hi = mid - 1",
    "  return -1",
  ],
  codeLines: [
    "int lo = 0, hi = n - 1;",
    "while (lo <= hi) {",
    "  int mid = lo + (hi - lo) / 2;",
    "  if (arr[mid] == target) return mid;",
    "  if (arr[mid] < target) lo = mid + 1;",
    "  else hi = mid - 1;",
    "}",
    "return -1;",
  ],
  visualSteps: [
    {
      chapter: "4. First Midpoint",
      actTitle: { kicker: "ACT 1", heading: "Halve the Search Space" },
      pseudoHighlight: [3, 4, 6],
      codeHighlight: [3, 5],
      checkBadge: { line: 5, status: "pass" },
      narration:
        "Target is 23. With lo = 0 and hi = 4, mid = 2 holds 16. Since 16 < 23, target cannot be at or left of index 2—so set lo = mid + 1 = 3.",
      visual: {
        kind: "array",
        label: "arr[2] = 16 < 23 -> lo = 3",
        items: [
          { value: 4, state: "eliminated" },
          { value: 9, state: "eliminated" },
          { value: 16, state: "active" },
          { value: 23, state: "default" },
          { value: 38, state: "default" },
        ],
        pointers: { lo: 0, mid: 2, hi: 4 },
      },
    },
    {
      chapter: "5. Exact Match",
      actTitle: { kicker: "ACT 2", heading: "Narrow to Index 3" },
      pseudoHighlight: [4, 5],
      codeHighlight: [4],
      checkBadge: { line: 4, status: "pass" },
      narration:
        "Now lo = 3, hi = 4, and mid = 3 + (4 - 3)/2 = 3. arr[3] == 23! Return index 3 immediately.",
      visual: {
        kind: "array",
        label: "arr[3] == 23 ✓",
        items: [
          { value: 4, state: "eliminated" },
          { value: 9, state: "eliminated" },
          { value: 16, state: "eliminated" },
          { value: 23, state: "match" },
          { value: 38, state: "default" },
        ],
        pointers: { lo: 3, mid: 3, hi: 4 },
      },
      output: ["return 3"],
    },
  ],
  edgeCaseNarration:
    "Use `lo + (hi - lo) / 2` instead of `(lo + hi) / 2` to prevent signed 32-bit integer overflow in C++/Java. Always check `lo <= hi` for inclusive bounds and handle missing targets by returning -1.",
  complexityNarration:
    "Each iteration halves the search range: n -> n/2 -> n/4 -> 1, requiring at most log2(n) + 1 steps. Time is O(log n) and space is O(1).",
  complexityBadge: "Time O(log n) • Space O(1)",
  interviewTakeaway:
    "Look beyond sorted arrays: Binary Search on Answer solves capacity, speed, and minimum-days problems whenever feasibility is monotonic.",
});

const ep06Scenes = buildDeepEpisodeScenes({
  prefix: "ep06",
  order: 6,
  title: "Linked Lists (Stack & Heap Deep Dive)",
  subtitle: "Struct nodes, malloc on Heap, wiring next pointers & while(temp != NULL)",
  intuitionNarration:
    "Hi friends! Linked Lists are linear data structures where each node has two parts: the Data part which holds int, char, or float values, and the Reference part which stores the memory address of the next node. Because Data and Pointer are different types, we group them inside a struct!",
  conceptVisual: {
    kind: "concept",
    topicTag: "LINKED LIST",
    centerTitle: "Anatomy of a Single Linked List Node",
    blocks: [
      { label: "Data", sub: "int data;", active: true },
      { label: "Reference", sub: "struct node *next;" },
    ],
    callout: {
      targetLabel: "Data Part Stores Any Type",
      pills: ["int", "char", "float", "double", "etc..."],
      summaryBadge: "Heterogeneous",
    },
    caption: "Struct groups Data + Pointer address inside each Heap node",
  },
  pseudocodeLines: [
    "struct Node { data, next }",
    "head = alloc(Node); middle = alloc(Node); last = alloc(Node)",
    "head.data = 10; middle.data = 20; last.data = 30",
    "head.next = middle; middle.next = last; last.next = NULL",
    "temp = head",
    "while temp != NULL:",
    "  print(temp.data); temp = temp.next",
  ],
  codeLines: [
    "struct node { int data; struct node *next; };",
    "struct node *head, *middle, *last;",
    "head=malloc(...); middle=malloc(...); last=malloc(...);",
    "head->data=10; middle->data=20; last->data=30;",
    "head->next=middle; middle->next=last; last->next=NULL;",
    "struct node *temp = head;",
    "while (temp != NULL) { printf(\"%d \", temp->data); temp = temp->next; }",
  ],
  visualSteps: [
    {
      chapter: "4. Stack Pointers",
      actTitle: { kicker: "ACT 1", heading: "Create and Allocate Memory for 3 Nodes" },
      pseudoHighlight: [1, 2],
      codeHighlight: [2],
      narration:
        "Declaring struct node *head, *middle, *last allocates three pointer boxes on the Stack at 5024, 5028, and 5032 initially holding garbage.",
      visual: {
        kind: "ram",
        stack: [
          { name: "head", address: "5024", value: "garbage" },
          { name: "middle", address: "5028", value: "garbage" },
          { name: "last", address: "5032", value: "garbage" },
        ],
        heap: [],
        arrows: [],
      },
    },
    {
      chapter: "5. Heap malloc()",
      pseudoHighlight: [2],
      codeHighlight: [3],
      narration:
        "Calling malloc three times reserves 3 node blocks on the Heap at 1024, 2024, and 3024, storing those exact addresses inside head, middle, and last.",
      visual: {
        kind: "ram",
        stack: [
          { name: "head", address: "5024", value: "1024", state: "active" },
          { name: "middle", address: "5028", value: "2024", state: "active" },
          { name: "last", address: "5032", value: "3024", state: "active" },
        ],
        heap: [
          { id: "h1", address: "1024", cells: [{ value: "garbage" }, { value: "garbage" }] },
          { id: "h2", address: "2024", cells: [{ value: "garbage" }, { value: "garbage" }] },
          { id: "h3", address: "3024", cells: [{ value: "garbage" }, { value: "garbage" }] },
        ],
        arrows: [],
      },
    },
    {
      chapter: "6. Assign Data Values",
      actTitle: { kicker: "ACT 2", heading: "Assign Values 10, 20, 30 to Each Node" },
      pseudoHighlight: [3],
      codeHighlight: [4],
      narration:
        "Dereferencing head->data writes 10 at Heap 1024, middle->data writes 20 at Heap 2024, and last->data writes 30 at Heap 3024.",
      visual: {
        kind: "ram",
        stack: [
          { name: "head", address: "5024", value: "1024" },
          { name: "middle", address: "5028", value: "2024" },
          { name: "last", address: "5032", value: "3024" },
        ],
        heap: [
          { id: "h1", address: "1024", cells: [{ value: "10", state: "active" }, { value: "garbage" }] },
          { id: "h2", address: "2024", cells: [{ value: "20", state: "active" }, { value: "garbage" }] },
          { id: "h3", address: "3024", cells: [{ value: "30", state: "active" }, { value: "garbage" }] },
        ],
        arrows: [
          { from: "stack:head", to: "heap:h1", color: "cyan" },
          { from: "stack:middle", to: "heap:h2", color: "cyan" },
          { from: "stack:last", to: "heap:h3", color: "cyan" },
        ],
      },
    },
    {
      chapter: "7. Wire Next Pointers",
      actTitle: { kicker: "ACT 3", heading: "Linking Each Node via Next Pointers" },
      pseudoHighlight: [4],
      codeHighlight: [5],
      checkBadge: { line: 5, status: "pass" },
      narration:
        "head->next stores 2024, middle->next stores 3024, and last->next is set to NULL. The three scattered Heap nodes now form a linked chain!",
      visual: {
        kind: "ram",
        stack: [
          { name: "head", address: "5024", value: "1024" },
          { name: "middle", address: "5028", value: "2024" },
          { name: "last", address: "5032", value: "3024" },
        ],
        heap: [
          { id: "h1", address: "1024", cells: [{ value: "10" }, { value: "2024", state: "active" }] },
          { id: "h2", address: "2024", cells: [{ value: "20" }, { value: "3024", state: "active" }] },
          { id: "h3", address: "3024", cells: [{ value: "30" }, { value: "NULL", state: "null" }] },
        ],
        arrows: [
          { from: "stack:head", to: "heap:h1", color: "cyan" },
          { from: "heap:h1", to: "heap:h2", color: "violet" },
          { from: "heap:h2", to: "heap:h3", color: "violet" },
        ],
      },
    },
    {
      chapter: "8. Traverse & Print 10",
      actTitle: { kicker: "ACT 4", heading: "Traverse with temp & Print Output" },
      pseudoHighlight: [5, 6, 7],
      codeHighlight: [6, 7],
      checkBadge: { line: 7, status: "pass" },
      narration:
        "Initialize temp = head (1024). while(temp != NULL) is true! Print 10, then advance temp = temp->next to 2024.",
      visual: {
        kind: "ram",
        stack: [
          { name: "head", address: "5024", value: "1024" },
          { name: "temp", address: "5036", value: "1024", state: "active" },
        ],
        heap: [
          { id: "h1", address: "1024", cells: [{ value: "10", state: "active" }, { value: "2024" }] },
          { id: "h2", address: "2024", cells: [{ value: "20" }, { value: "3024" }] },
          { id: "h3", address: "3024", cells: [{ value: "30" }, { value: "NULL", state: "null" }] },
        ],
        arrows: [
          { from: "stack:temp", to: "heap:h1", color: "cyan" },
          { from: "heap:h1", to: "heap:h2", color: "violet" },
          { from: "heap:h2", to: "heap:h3", color: "violet" },
        ],
      },
      output: ["10"],
    },
    {
      chapter: "9. Loop Terminates at NULL",
      pseudoHighlight: [6],
      codeHighlight: [7],
      checkBadge: { line: 7, status: "fail" },
      narration:
        "After printing 20 and 30, temp receives last->next which is NULL. Now while(temp != NULL) fails and the traversal ends cleanly!",
      visual: {
        kind: "ram",
        stack: [
          { name: "head", address: "5024", value: "1024" },
          { name: "temp", address: "5036", value: "NULL", state: "freed" },
        ],
        heap: [
          { id: "h1", address: "1024", cells: [{ value: "10" }, { value: "2024" }] },
          { id: "h2", address: "2024", cells: [{ value: "20" }, { value: "3024" }] },
          { id: "h3", address: "3024", cells: [{ value: "30" }, { value: "NULL", state: "null" }] },
        ],
        arrows: [
          { from: "stack:head", to: "heap:h1", color: "cyan" },
          { from: "heap:h1", to: "heap:h2", color: "violet" },
          { from: "heap:h2", to: "heap:h3", color: "violet" },
        ],
      },
      output: ["10  20  30"],
    },
    {
      chapter: "10. Linked Diagram View",
      pseudoHighlight: [6, 7],
      codeHighlight: [7],
      checkBadge: { line: 7, status: "fail" },
      narration:
        "Looking at the pointer view: Head always anchors node 1024, while temp walked 1024 -> 2024 -> 3024 -> NULL. Now while(temp != NULL) fails with a red cross and we exit cleanly!",
      visual: {
        kind: "diagram",
        diagramTitle: "Pointer Traversal Complete -> Output: 10 20 30",
        nodeStyle: "linked-node",
        nodes: [
          { id: "n1", label: "10 | 2024", sublabel: "Head (1024)", x: 95, y: 150, state: "done" },
          { id: "n2", label: "20 | 3024", sublabel: "2024", x: 225, y: 150, state: "done" },
          { id: "n3", label: "30 | NULL", sublabel: "3024", x: 355, y: 150, state: "done" },
          { id: "null", label: "NULL", sublabel: "temp = NULL ✕", x: 465, y: 150, state: "dim" },
        ],
        edges: [
          { from: "n1", to: "n2", directed: true, active: true },
          { from: "n2", to: "n3", directed: true, active: true },
          { from: "n3", to: "null", directed: true, active: false },
        ],
        auxTitle: "Pointers",
        auxItems: [
          { label: "head = 1024", active: true },
          { label: "temp = NULL ✕" },
        ],
      },
      output: ["10  20  30"],
    },
  ],
  edgeCaseNarration:
    "Never move `head` directly during traversal or you lose access to the start of the list! Guard against `head == NULL`, single-node lists, and cycles when checking termination.",
  complexityNarration:
    "Prepending at head takes O(1) time. Accessing the k-th node or printing all nodes requires following next pointers one by one in O(n) time and O(1) extra traversal space.",
  complexityBadge: "Head Insert O(1) • Traverse O(n) • Extra Space O(1)",
  interviewTakeaway:
    "Use a dummy sentinel node before head for insertions/deletions and slow/fast pointers for cycle & midpoint interviews.",
});

const ep07Scenes = buildDeepEpisodeScenes({
  prefix: "ep07",
  order: 7,
  title: "Bit Manipulation & Math",
  subtitle: "XOR cancellation, Kernighan bit stripping & binary exponentiation",
  intuitionNarration:
    "Hi friends! Inside hardware registers, integers are binary bit strings. Using XOR where any number XORed with itself becomes 0, and Kernighan's n & (n - 1) trick, we solve tricky uniqueness and bit-counting questions in O(1) space!",
  conceptVisual: {
    kind: "concept",
    topicTag: "BIT MANIPULATION",
    centerTitle: "Single-Cycle Register Logic",
    blocks: [
      { label: "x ^ x = 0", sub: "Self-Cancel Pair", active: true },
      { label: "n & (n - 1)", sub: "Drop Lowest 1-Bit" },
    ],
    callout: {
      targetLabel: "Binary Register Rules",
      pills: ["x ^ 0 = x", "(n >> k) & 1", "1 << k"],
      summaryBadge: "O(1) Space",
    },
    caption: "Bitwise gates operate across all 32 or 64 bits simultaneously",
  },
  pseudocodeLines: [
    "procedure singleUnique(nums):",
    "  ans = 0",
    "  for x in nums: ans = ans XOR x",
    "  return ans",
    "procedure countSetBits(n):",
    "  c = 0; while n != 0: n = n AND (n - 1); c++",
  ],
  codeLines: [
    "int ans = 0;",
    "for (int x : nums) ans ^= x;",
    "// Count bits: n &= (n - 1);",
    "return ans;",
  ],
  visualSteps: [
    {
      chapter: "4. XOR Folding",
      actTitle: { kicker: "ACT 1", heading: "Pair Cancellation via XOR" },
      pseudoHighlight: [2, 3],
      codeHighlight: [1, 2],
      narration:
        "With [4, 1, 2, 1, 2], XOR is commutative and associative: 1^1 cancels to 0, 2^2 cancels to 0, leaving 4 ^ 0 = 4.",
      visual: {
        kind: "array",
        label: "4 ^ 1 ^ 2 ^ 1 ^ 2 = 4 ^ (1^1) ^ (2^2) = 4",
        items: [
          { value: 4, address: "100₂", state: "match" },
          { value: 1, address: "001₂", state: "eliminated" },
          { value: 2, address: "010₂", state: "eliminated" },
          { value: 1, address: "001₂", state: "eliminated" },
          { value: 2, address: "010₂", state: "eliminated" },
        ],
      },
      output: ["ans = 4"],
    },
    {
      chapter: "5. Kernighan Bit Strip",
      actTitle: { kicker: "ACT 2", heading: "n & (n - 1) Clears Lowest 1-Bit" },
      pseudoHighlight: [5, 6],
      codeHighlight: [3],
      checkBadge: { line: 3, status: "pass" },
      narration:
        "Subtracting 1 flips the rightmost 1-bit and all trailing zeros. ANDing `n & (n - 1)` strips one set bit per loop—great for both Counting Bits and checking Power of Two!",
      visual: {
        kind: "array",
        label: "11 (1011₂) -> 10 (1010₂) -> 8 (1000₂) -> 0",
        formula: "1011₂ & 1010₂ = 1010₂  (3 set bits)",
        items: [
          { value: "1011", address: "step 1", state: "active" },
          { value: "1010", address: "step 2", state: "active" },
          { value: "1000", address: "step 3", state: "active" },
          { value: "0000", address: "done", state: "match" },
        ],
      },
      output: ["popcount(11) = 3"],
    },
  ],
  edgeCaseNarration:
    "In C/C++/Java, comparison operators (`==`) have higher precedence than `&`, so always wrap `(n & (n - 1)) == 0` in parentheses! Also check `n > 0` for Power of Two.",
  complexityNarration:
    "XOR folding runs in O(n) time and O(1) space. Kernighan's bit count loops strictly once per set bit (O(log n) worst-case, O(1) space).",
  complexityBadge: "Time O(n) / O(bits) • Space O(1)",
  interviewTakeaway:
    "Use `x ^ x = 0` for missing/single number problems and bitmasks `(mask >> i) & 1` for subset enumeration.",
});

const ep08Scenes = buildDeepEpisodeScenes({
  prefix: "ep08",
  order: 8,
  title: "Trees, BST & Traversals",
  subtitle: "Recursive subtree invariants, Inorder sorting & BFS level queues",
  intuitionNarration:
    "Hi friends! Trees organize data hierarchically into Root, Left Subtree, and Right Subtree. In a Binary Search Tree, every node strictly obeys left < node < right, allowing recursive traversal and log-time search.",
  conceptVisual: {
    kind: "concept",
    topicTag: "TREES & BST",
    centerTitle: "Recursive Subtree Invariant",
    blocks: [
      { label: "Left Subtree", sub: "All Keys < Root" },
      { label: "Root Node", sub: "Parent Bounds", active: true },
      { label: "Right Subtree", sub: "All Keys > Root" },
    ],
    callout: {
      targetLabel: "Three Essential DFS Orders",
      pills: ["Pre: Root-L-R", "In: L-Root-R (Sorted)", "Post: L-R-Root"],
      summaryBadge: "O(log n)",
    },
    caption: "Inorder traversal on any BST always produces sorted output",
  },
  pseudocodeLines: [
    "procedure searchBST(node, key):",
    "  if node == NULL or node.val == key: return node",
    "  if key < node.val: return searchBST(node.left, key)",
    "  return searchBST(node.right, key)",
    "procedure inorder(node): // Left -> Root -> Right",
    "  inorder(node.left); visit(node); inorder(node.right)",
  ],
  codeLines: [
    "Node* searchBST(Node* cur, int key) {",
    "  if (!cur || cur->val == key) return cur;",
    "  if (key < cur->val) return searchBST(cur->left, key);",
    "  return searchBST(cur->right, key);",
    "}",
  ],
  visualSteps: [
    {
      chapter: "4. Compare Root (50)",
      actTitle: { kicker: "ACT 1", heading: "BST Search for 40" },
      pseudoHighlight: [1, 3],
      codeHighlight: [3],
      checkBadge: { line: 3, status: "pass" },
      narration:
        "Starting at root 50: 40 < 50 is true, so we discard the entire right subtree (70) and recurse left to 30.",
      visual: {
        kind: "diagram",
        diagramTitle: "40 < 50 -> go left to 30",
        nodes: [
          { id: "50", label: "50", x: 260, y: 55, state: "active" },
          { id: "30", label: "30", x: 150, y: 145, state: "default" },
          { id: "70", label: "70", x: 370, y: 145, state: "dim" },
          { id: "20", label: "20", x: 95, y: 235, state: "dim" },
          { id: "40", label: "40", x: 205, y: 235, state: "default" },
        ],
        edges: [
          { from: "50", to: "30", active: true },
          { from: "50", to: "70" },
          { from: "30", to: "20" },
          { from: "30", to: "40" },
        ],
      },
    },
    {
      chapter: "5. Found at 40",
      pseudoHighlight: [2, 4],
      codeHighlight: [2, 4],
      checkBadge: { line: 2, status: "pass" },
      narration:
        "At 30, 40 > 30 branches right to 40, where `cur->val == 40` matches! Notice Inorder traversal visits [20, 30, 40, 50, 70] in sorted order.",
      visual: {
        kind: "diagram",
        diagramTitle: "Found 40 • Inorder = [20, 30, 40, 50, 70]",
        nodes: [
          { id: "50", label: "50", x: 260, y: 55, state: "done" },
          { id: "30", label: "30", x: 150, y: 145, state: "done" },
          { id: "70", label: "70", x: 370, y: 145, state: "dim" },
          { id: "20", label: "20", x: 95, y: 235, state: "dim" },
          { id: "40", label: "40", x: 205, y: 235, state: "active" },
        ],
        edges: [
          { from: "50", to: "30", active: true },
          { from: "50", to: "70" },
          { from: "30", to: "20" },
          { from: "30", to: "40", active: true },
        ],
      },
      output: ["Found 40", "Inorder: 20 30 40 50 70"],
    },
  ],
  edgeCaseNarration:
    "When validating a BST, checking only `left.val < node.val < right.val` fails on grandchildren—you must pass strict `(low, high)` bounds down the recursion! Also beware skewed trees degrading height to n.",
  complexityNarration:
    "Balanced BST search/insert runs in O(log n) time and O(h) recursion stack space; skewed BSTs degrade to O(n) unless balanced via AVL or Red-Black rotations.",
  complexityBadge: "Balanced O(log n) • Skewed Worst O(n)",
  interviewTakeaway:
    "Think post-order DFS for subtree height/diameter and top-down `(lo, hi)` bounds for BST validation.",
});

export const EPISODES_05_08: VideoEpisode[] = [
  {
    order: 5,
    slug: "05-binary-search",
    moduleGroup: "2. Searching, Memory & Bits",
    title: "Binary Search & Parametric Search",
    subtitle: "Halving monotonic ranges in O(log n) without integer overflow.",
    durationLabel: computeEpisodeDurationLabel(ep05Scenes),
    topicId: "binary-search",
    relatedVisualizer: "array",
    scenes: ep05Scenes,
  },
  {
    order: 6,
    slug: "06-linked-lists",
    moduleGroup: "2. Searching, Memory & Bits",
    title: "Linked Lists (Stack & Heap Deep Dive)",
    subtitle: "Struct nodes, malloc on Heap, pointer wiring & while(temp != NULL).",
    durationLabel: computeEpisodeDurationLabel(ep06Scenes),
    topicId: "linked-list",
    relatedVisualizer: "linked-list",
    scenes: ep06Scenes,
  },
  {
    order: 7,
    slug: "07-bit-manipulation",
    moduleGroup: "2. Searching, Memory & Bits",
    title: "Bit Manipulation & Math",
    subtitle: "XOR cancellation, Kernighan bit tricks & binary exponentiation.",
    durationLabel: computeEpisodeDurationLabel(ep07Scenes),
    topicId: "bit-math",
    relatedVisualizer: "memory-visualizer",
    scenes: ep07Scenes,
  },
  {
    order: 8,
    slug: "08-trees-and-bst",
    moduleGroup: "3. Trees, Design & Recursion",
    title: "Trees, BST & Traversals",
    subtitle: "Recursive subtree bounds, inorder sorting & level-order BFS.",
    durationLabel: computeEpisodeDurationLabel(ep08Scenes),
    topicId: "trees",
    relatedVisualizer: "bst",
    scenes: ep08Scenes,
  },
];
