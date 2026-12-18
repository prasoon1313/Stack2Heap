import type { VideoEpisode } from "../types";
import {
  buildDeepEpisodeScenes,
  computeEpisodeDurationLabel,
} from "./builder";

const ep09Scenes = buildDeepEpisodeScenes({
  prefix: "ep09",
  order: 9,
  title: "Tries & String Matching",
  subtitle: "Character-by-character prefix trees, wildcard DFS & KMP matching",
  intuitionNarration:
    "Hi friends! A Hash Table cannot easily answer 'list all words starting with st'. A Trie solves prefix lookup cleanly by storing one character per edge—making search speed depend purely on word length L!",
  conceptVisual: {
    kind: "concept",
    topicTag: "TRIES (PREFIX TREE)",
    centerTitle: "Shared Character Branches",
    blocks: [
      { label: "ROOT", sub: "26 Child Slots" },
      { label: "c -> a", sub: "Shared Prefix", active: true },
      { label: "t* / r*", sub: "isEnd Flag" },
    ],
    callout: {
      targetLabel: "Every TrieNode Contains",
      pills: ["children[26]", "bool isWordEnd", "O(L) traversal"],
      summaryBadge: "Prefix O(L)",
    },
    caption: "Words sharing a prefix never duplicate ancestor characters",
  },
  pseudocodeLines: [
    "procedure insertTrie(root, word):",
    "  cur = root",
    "  for ch in word:",
    "    if ch not in cur.children: cur.children[ch] = new TrieNode()",
    "    cur = cur.children[ch]",
    "  cur.isEnd = true",
    "procedure searchTrie(root, word):",
    "  walk chars; return cur != NULL and cur.isEnd",
  ],
  codeLines: [
    "TrieNode* cur = root;",
    "for (char c : word) {",
    "  if (!cur->next[c-'a']) cur->next[c-'a'] = new TrieNode();",
    "  cur = cur->next[c-'a'];",
    "}",
    "cur->isEnd = true;",
  ],
  visualSteps: [
    {
      chapter: "4. Insert 'cat'",
      actTitle: { kicker: "ACT 1", heading: "Build Prefix Branches" },
      pseudoHighlight: [1, 3, 4, 5],
      codeHighlight: [2, 3, 4],
      narration:
        "Inserting \"cat\" creates nodes 'c' -> 'a' -> 't' from ROOT and marks 't' with isEnd = true.",
      visual: {
        kind: "diagram",
        diagramTitle: "Inserted \"cat\" (end marked on 't')",
        nodes: [
          { id: "r", label: "ROOT", x: 260, y: 50, state: "done" },
          { id: "c", label: "c", x: 260, y: 120, state: "active" },
          { id: "a", label: "a", x: 260, y: 190, state: "active" },
          { id: "t", label: "t*", sublabel: "isEnd", x: 260, y: 255, state: "active" },
        ],
        edges: [
          { from: "r", to: "c", active: true },
          { from: "c", to: "a", active: true },
          { from: "a", to: "t", active: true },
        ],
      },
    },
    {
      chapter: "5. Share Prefix for 'car'",
      actTitle: { kicker: "ACT 2", heading: "Reuse Existing Prefix 'c' -> 'a'" },
      pseudoHighlight: [5, 6],
      codeHighlight: [4, 6],
      checkBadge: { line: 6, status: "pass" },
      narration:
        "Inserting \"car\" reuses existing 'c' and 'a' nodes and only allocates one new leaf 'r*'! Prefix queries like startsWith(\"ca\") finish in 2 hops.",
      visual: {
        kind: "diagram",
        diagramTitle: "\"car\" shares \"ca\" prefix with \"cat\"",
        nodes: [
          { id: "r", label: "ROOT", x: 260, y: 50, state: "done" },
          { id: "c", label: "c", x: 260, y: 120, state: "done" },
          { id: "a", label: "a", x: 260, y: 190, state: "done" },
          { id: "t", label: "t*", sublabel: "cat", x: 185, y: 255, state: "default" },
          { id: "r2", label: "r*", sublabel: "car", x: 335, y: 255, state: "active" },
        ],
        edges: [
          { from: "r", to: "c", active: true },
          { from: "c", to: "a", active: true },
          { from: "a", to: "t" },
          { from: "a", to: "r2", active: true },
        ],
      },
      output: ["search(\"car\") = true", "search(\"ca\") = false"],
    },
  ],
  edgeCaseNarration:
    "Distinguish `search(word)` (requires `cur.isEnd == true`) from `startsWith(prefix)` (only requires `cur != NULL`). For wildcard `.` searches, branch DFS across all non-null children.",
  complexityNarration:
    "Both insert and search run in O(L) time where L is the word length, independent of how many thousands of words are stored. Space is O(total unique prefix characters).",
  complexityBadge: "Insert / Search O(L) • Space O(chars)",
  interviewTakeaway:
    "Pair a Trie with DFS whenever solving Word Search II, Autocomplete, or Wildcard Dictionary rounds.",
});

const ep10Scenes = buildDeepEpisodeScenes({
  prefix: "ep10",
  order: 10,
  title: "System & Cache Design (LRU)",
  subtitle: "Combining Hash Map + Doubly Linked List for O(1) get & put",
  intuitionNarration:
    "Hi friends! In system design interviews, an LRU Cache must read keys AND track least-recent usage both in O(1) time. Pairing a Hash Map for O(1) lookup with a Doubly Linked List for O(1) node promotion solves it cleanly!",
  conceptVisual: {
    kind: "concept",
    topicTag: "LRU CACHE DESIGN",
    centerTitle: "Two Data Structures Working Together",
    blocks: [
      { label: "Hash Map", sub: "key -> Node* O(1)", active: true },
      { label: "Doubly Linked List", sub: "MRU Head <-> LRU Tail" },
    ],
    callout: {
      targetLabel: "Why Two Structures Are Needed",
      pills: ["Map finds node O(1)", "DLL unlinks middle O(1)", "Evict tail.prev O(1)"],
      summaryBadge: "O(1) Both",
    },
    caption: "Dummy head and tail sentinels prevent null-pointer edge cases",
  },
  pseudocodeLines: [
    "class LRUCache(capacity):",
    "  map = {}; head <-> tail (dummy sentinels)",
    "  get(k): if k not in map return -1; moveToHead(map[k]); return val",
    "  put(k, v):",
    "    if k in map: update & moveToHead",
    "    else: insertAtHead(newNode); if size > cap: evict(tail.prev)",
  ],
  codeLines: [
    "int get(int k) {",
    "  if (!map.count(k)) return -1;",
    "  moveToHead(map[k]); return map[k]->val;",
    "}",
    "void put(int k, int v) {",
    "  if (size > cap) erase(tail->prev);",
    "}",
  ],
  visualSteps: [
    {
      chapter: "4. Cache Hit (get 1)",
      actTitle: { kicker: "ACT 1", heading: "Promote Accessed Node to MRU Head" },
      pseudoHighlight: [3],
      codeHighlight: [2, 3],
      checkBadge: { line: 3, status: "pass" },
      narration:
        "Cache capacity is 2 with [k=2, k=1]. Calling get(1) looks up node 1 in O(1) via map[1], unlinks it in O(1) using prev/next pointers, and moves it to MRU front.",
      visual: {
        kind: "ram",
        stack: [
          { name: "map[1]", address: "ptr", value: "Node(1)", state: "active" },
          { name: "map[2]", address: "ptr", value: "Node(2)" },
        ],
        heap: [
          { id: "n1", address: "MRU", cells: [{ value: "k:1" }, { value: "v:10", state: "active" }] },
          { id: "n2", address: "LRU", cells: [{ value: "k:2" }, { value: "v:20" }] },
        ],
        arrows: [
          { from: "stack:map[1]", to: "heap:n1", color: "cyan" },
          { from: "heap:n1", to: "heap:n2", color: "violet" },
        ],
      },
      output: ["get(1) -> 10"],
    },
    {
      chapter: "5. Evict LRU on put(3)",
      actTitle: { kicker: "ACT 2", heading: "Evict Least Recently Used Tail" },
      pseudoHighlight: [6],
      codeHighlight: [6],
      checkBadge: { line: 6, status: "pass" },
      narration:
        "Now put(3, 30) exceeds capacity 2! We immediately unlink tail.prev (Node 2), delete key 2 from the Hash Map, and attach Node 3 at MRU head.",
      visual: {
        kind: "ram",
        stack: [
          { name: "map[3]", address: "ptr", value: "Node(3)", state: "active" },
          { name: "map[1]", address: "ptr", value: "Node(1)" },
          { name: "evicted", address: "del", value: "key 2", state: "freed" },
        ],
        heap: [
          { id: "n3", address: "MRU", cells: [{ value: "k:3" }, { value: "v:30", state: "active" }] },
          { id: "n1", address: "LRU", cells: [{ value: "k:1" }, { value: "v:10" }] },
        ],
        arrows: [
          { from: "stack:map[3]", to: "heap:n3", color: "cyan" },
          { from: "heap:n3", to: "heap:n1", color: "violet" },
        ],
      },
      output: ["Evicted key 2 • Cache: [3, 1]"],
    },
  ],
  edgeCaseNarration:
    "Always use dummy `head` and `tail` sentinel nodes in the Doubly Linked List so unlinking never hits null checks. When updating an existing key in `put`, remember NOT to evict another node!",
  complexityNarration:
    "Hash map lookup plus O(1) doubly linked list splice keeps both `get` and `put` strictly O(1) worst-case time, with O(capacity) memory.",
  complexityBadge: "get O(1) • put O(1) • Space O(capacity)",
  interviewTakeaway:
    "Whenever a design prompt demands O(1) across two conflicting orderings, pair a Hash Map with a Doubly Linked List or tail-swap Array.",
});

const ep11Scenes = buildDeepEpisodeScenes({
  prefix: "ep11",
  order: 11,
  title: "Heaps & Priority Queues",
  subtitle: "Sift-up, sift-down, Top-K streaming & Two-Heap running median",
  intuitionNarration:
    "Hi friends! A Binary Heap lets us always peek at the smallest or largest item in O(1) while inserting or extracting in O(log n)—even though it is stored inside a flat contiguous array using index arithmetic!",
  conceptVisual: {
    kind: "concept",
    topicTag: "HEAP & PRIORITY QUEUE",
    centerTitle: "Complete Tree Inside a Flat Array",
    blocks: [
      { label: "parent", sub: "(i - 1) / 2" },
      { label: "node i", sub: "arr[parent] <= arr[i]", active: true },
      { label: "children", sub: "2i+1 , 2i+2" },
    ],
    callout: {
      targetLabel: "Core Operations",
      pills: ["peek() O(1)", "push -> siftUp O(log n)", "pop -> siftDown O(log n)"],
      summaryBadge: "Top-K Ready",
    },
    caption: "No left/right child pointers needed—index formulas link parent & child",
  },
  pseudocodeLines: [
    "procedure pushHeap(arr, x):",
    "  arr.append(x); i = len(arr) - 1",
    "  while i > 0 and arr[i] < arr[(i-1)//2]:",
    "    swap(arr[i], arr[(i-1)//2]); i = (i-1)//2",
    "procedure popMin(arr):",
    "  swap(arr[0], arr[-1]); arr.pop(); siftDown(0)",
  ],
  codeLines: [
    "heap.push_back(x);",
    "int i = heap.size() - 1;",
    "while (i > 0 && heap[i] < heap[(i-1)/2]) {",
    "  swap(heap[i], heap[(i-1)/2]); i = (i-1)/2;",
    "}",
  ],
  visualSteps: [
    {
      chapter: "4. Append & Sift Up",
      actTitle: { kicker: "ACT 1", heading: "Push 5 & Sift Upward" },
      pseudoHighlight: [1, 2, 3, 4],
      codeHighlight: [1, 3, 4],
      checkBadge: { line: 3, status: "pass" },
      narration:
        "Push 5 at array index 3. Parent index is (3 - 1)/2 = 1 (value 20). Since 5 < 20, swap them upward!",
      visual: {
        kind: "diagram",
        diagramTitle: "Sift Up: 5 < parent 20 -> swap",
        nodes: [
          { id: "10", label: "10", sublabel: "[0]", x: 260, y: 55, state: "default" },
          { id: "20", label: "20", sublabel: "[1]", x: 150, y: 145, state: "active" },
          { id: "18", label: "18", sublabel: "[2]", x: 370, y: 145, state: "default" },
          { id: "5", label: "5", sublabel: "[3]", x: 95, y: 235, state: "active" },
        ],
        edges: [
          { from: "10", to: "20" },
          { from: "10", to: "18" },
          { from: "20", to: "5", active: true },
        ],
        auxTitle: "Array",
        auxItems: [{ label: "10" }, { label: "20", active: true }, { label: "18" }, { label: "5", active: true }],
      },
    },
    {
      chapter: "5. Root Settled",
      actTitle: { kicker: "ACT 2", heading: "Minimum Bubbles to Root [0]" },
      pseudoHighlight: [3],
      codeHighlight: [3],
      checkBadge: { line: 3, status: "fail" },
      narration:
        "Comparing 5 against root 10 swaps once more, placing 5 at index 0. For Top-K Largest in interviews, keep a Min-Heap of size K so the root is the K-th largest!",
      visual: {
        kind: "diagram",
        diagramTitle: "Min-Heap Restored: peek() = 5 ✓",
        nodes: [
          { id: "5", label: "5", sublabel: "[0]", x: 260, y: 55, state: "done" },
          { id: "10", label: "10", sublabel: "[1]", x: 150, y: 145, state: "default" },
          { id: "18", label: "18", sublabel: "[2]", x: 370, y: 145, state: "default" },
          { id: "20", label: "20", sublabel: "[3]", x: 95, y: 235, state: "default" },
        ],
        edges: [
          { from: "5", to: "10", active: true },
          { from: "5", to: "18" },
          { from: "10", to: "20" },
        ],
        auxTitle: "Array",
        auxItems: [{ label: "5", active: true }, { label: "10" }, { label: "18" }, { label: "20" }],
      },
      output: ["peek() = 5"],
    },
  ],
  edgeCaseNarration:
    "Guard against popping an empty heap. Remember Python's `heapq` is a Min-Heap only—to build a Max-Heap, push `-x` and negate back on pop.",
  complexityNarration:
    "Peek is O(1). Push and extractRoot traverse at most tree height O(log n). Building a heap bottom-up from an existing array takes linear O(n) time!",
  complexityBadge: "Peek O(1) • Push/Pop O(log n) • Build O(n)",
  interviewTakeaway:
    "Use a size-K Min-Heap for Top-K Largest, and a Max-Heap + Min-Heap pair for Running Stream Median.",
});

const ep12Scenes = buildDeepEpisodeScenes({
  prefix: "ep12",
  order: 12,
  title: "Backtracking & Call Stack Unwinding",
  subtitle: "Choose, explore recursively & undo state cleanly for Subsets and N-Queens",
  intuitionNarration:
    "Hi friends! Backtracking walks every valid decision branch with a single shared path list. You make a choice, explore recursively down the Call Stack, and strictly undo that choice when returning so sibling branches stay clean!",
  conceptVisual: {
    kind: "concept",
    topicTag: "BACKTRACKING",
    centerTitle: "Three-Step Recursive Template",
    blocks: [
      { label: "1. Choose", sub: "path.push(x)" },
      { label: "2. Explore", sub: "dfs(next)", active: true },
      { label: "3. Unchoose", sub: "path.pop()" },
    ],
    callout: {
      targetLabel: "Crucial Recursion Discipline",
      pills: ["Base Case Saves Copy", "Loop Decisions", "Prune Invalid Early"],
      summaryBadge: "Undo Cleanly",
    },
    caption: "Restoring state on return keeps memory at O(depth)",
  },
  pseudocodeLines: [
    "procedure backtrack(start, path):",
    "  result.add(copy(path))",
    "  for i = start to n - 1:",
    "    path.push(nums[i])   // 1. Choose",
    "    backtrack(i + 1, path) // 2. Explore",
    "    path.pop()           // 3. Unchoose",
  ],
  codeLines: [
    "void dfs(int start) {",
    "  res.push_back(path);",
    "  for (int i = start; i < n; i++) {",
    "    path.push_back(nums[i]);",
    "    dfs(i + 1);",
    "    path.pop_back();",
    "  }",
    "}",
  ],
  visualSteps: [
    {
      chapter: "4. Choose & Recurse",
      actTitle: { kicker: "ACT 1", heading: "Stack Frames Grow Down Decision Path" },
      pseudoHighlight: [4, 5],
      codeHighlight: [4, 5],
      narration:
        "Choosing 1 pushes frame dfs(1) onto the Call Stack; choosing 2 pushes dfs(2), recording subset [1, 2].",
      visual: {
        kind: "ram",
        stack: [
          { name: "dfs(2)", address: "path=[1,2]", value: "base", state: "active" },
          { name: "dfs(1)", address: "path=[1]", value: "i=1" },
          { name: "dfs(0)", address: "path=[]", value: "i=0" },
        ],
        heap: [
          { id: "out", address: "res", cells: [{ value: "[]" }, { value: "[1]" }, { value: "[1,2]", state: "active" }] },
        ],
        arrows: [],
      },
      output: ["[]", "[1]", "[1, 2]"],
    },
    {
      chapter: "5. Unchoose & Branch",
      actTitle: { kicker: "ACT 2", heading: "Pop Choice & Explore Sibling Branch" },
      pseudoHighlight: [6],
      codeHighlight: [6],
      checkBadge: { line: 6, status: "pass" },
      narration:
        "Returning pops Stack frames back to dfs(0) and runs `path.pop_back()`, clearing 1 so the next iteration explores [2] cleanly!",
      visual: {
        kind: "ram",
        stack: [
          { name: "dfs(2)", address: "path=[2]", value: "branch 2", state: "active" },
          { name: "dfs(0)", address: "path=[]", value: "i=1" },
        ],
        heap: [
          { id: "out", address: "res", cells: [{ value: "[]" }, { value: "[1]" }, { value: "[1,2]" }, { value: "[2]", state: "active" }] },
        ],
        arrows: [],
      },
      output: ["[]  [1]  [1,2]  [2]"],
    },
  ],
  edgeCaseNarration:
    "Never append `path` by reference without copying (`path.copy()` / `[...path]`), or every saved subset will mutate to empty `[]` at the end! Sort candidates first when deduplicating repeated elements.",
  complexityNarration:
    "Subsets generate 2^n leaves with O(n) copy cost = O(n · 2^n) time; call-stack depth is O(n) auxiliary space.",
  complexityBadge: "Time O(n · 2^n) • Stack Depth O(n)",
  interviewTakeaway:
    "Structure every backtracking solution identically: Base Case -> Loop Choices -> Prune Invalid -> Choose -> Recurse -> Undo.",
});

export const EPISODES_09_12: VideoEpisode[] = [
  {
    order: 9,
    slug: "09-tries-and-strings",
    moduleGroup: "3. Trees, Design & Recursion",
    title: "Tries & String Matching",
    subtitle: "Prefix trees, shared branches, wildcard DFS & KMP matching.",
    durationLabel: computeEpisodeDurationLabel(ep09Scenes),
    topicId: "tries",
    relatedVisualizer: "trie",
    scenes: ep09Scenes,
  },
  {
    order: 10,
    slug: "10-ds-and-cache-design",
    moduleGroup: "3. Trees, Design & Recursion",
    title: "DS & Cache Design (LRU)",
    subtitle: "Hash Map + Doubly Linked List for O(1) get, put & eviction.",
    durationLabel: computeEpisodeDurationLabel(ep10Scenes),
    topicId: "ds-design",
    relatedVisualizer: "linked-list",
    scenes: ep10Scenes,
  },
  {
    order: 11,
    slug: "11-heaps-priority-queue",
    moduleGroup: "3. Trees, Design & Recursion",
    title: "Heaps & Priority Queues",
    subtitle: "Array-backed binary heaps, sift-up/down & Top-K patterns.",
    durationLabel: computeEpisodeDurationLabel(ep11Scenes),
    topicId: "heap",
    relatedVisualizer: "heap",
    scenes: ep11Scenes,
  },
  {
    order: 12,
    slug: "12-backtracking-recursion",
    moduleGroup: "3. Trees, Design & Recursion",
    title: "Backtracking & Call Stack",
    subtitle: "Choose, explore & unchoose recursion across decision trees.",
    durationLabel: computeEpisodeDurationLabel(ep12Scenes),
    topicId: "backtracking",
    relatedVisualizer: "memory-visualizer",
    scenes: ep12Scenes,
  },
];
