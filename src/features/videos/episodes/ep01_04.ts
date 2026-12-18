import type { VideoEpisode } from "../types";
import {
  buildDeepEpisodeScenes,
  computeEpisodeDurationLabel,
} from "./builder";

const ep01Scenes = buildDeepEpisodeScenes({
  prefix: "ep01",
  order: 1,
  title: "Arrays, Hashing & Contiguous Memory",
  subtitle: "O(1) base-address math, middle-insert shifts & hash complement lookup",
  intuitionNarration:
    "Hi friends! Let us understand Arrays from scratch. Why can an array read element 999,999 in the exact same time as element 0? Because elements sit side by side in contiguous RAM, letting the CPU jump directly using base address plus index times element size!",
  conceptVisual: {
    kind: "concept",
    topicTag: "CONTIGUOUS MEMORY",
    centerTitle: "Array Slot Layout in RAM",
    blocks: [
      { label: "10", sub: "addr 1000" },
      { label: "20", sub: "addr 1004" },
      { label: "30", sub: "addr 1008", active: true },
      { label: "40", sub: "addr 1012" },
    ],
    callout: {
      targetLabel: "Direct O(1) Lookup Formula",
      pills: ["base = 1000", "i = 2", "1000 + 2×4 = 1008"],
      summaryBadge: "O(1) Access",
    },
    caption: "Homogeneous elements packed side-by-side without gaps",
  },
  pseudocodeLines: [
    "procedure readIndex(arr, base, i):",
    "  return mem[base + i * sizeof(int)]",
    "procedure insertAt(arr, n, pos, val):",
    "  for i = n down to pos + 1: arr[i] = arr[i - 1]",
    "  arr[pos] = val",
    "procedure pairSumHash(arr, target):",
    "  map = {}; for i, x in arr: if target-x in map return [map[target-x], i]; map[x]=i",
  ],
  codeLines: [
    "int arr[5] = {10, 20, 30, 40};",
    "int val = arr[2]; // 1000 + 2*4 = 1008",
    "for (int i = 4; i > 1; i--) arr[i] = arr[i-1];",
    "arr[1] = 99;",
    "// Hash complement: seen[target - x]",
  ],
  visualSteps: [
    {
      chapter: "4. RAM Layout",
      actTitle: { kicker: "ACT 1", heading: "Contiguous Memory & O(1) Access" },
      pseudoHighlight: [1, 2],
      codeHighlight: [1],
      narration:
        "Declaring arr[4] allocates 16 contiguous bytes starting at address 1000. Notice each integer occupies 4 consecutive bytes: 1000, 1004, 1008, and 1012.",
      visual: {
        kind: "array",
        label: "Contiguous RAM (4 bytes per int)",
        items: [
          { value: 10, address: "1000", state: "default" },
          { value: 20, address: "1004", state: "default" },
          { value: 30, address: "1008", state: "default" },
          { value: 40, address: "1012", state: "default" },
        ],
      },
    },
    {
      chapter: "5. Direct Address Math",
      pseudoHighlight: [2],
      codeHighlight: [2],
      checkBadge: { line: 2, status: "pass" },
      narration:
        "Reading arr[2] never loops from index 0. The CPU multiplies 2 by 4 bytes, adds base 1000, and reads address 1008 in one O(1) memory cycle.",
      visual: {
        kind: "array",
        label: "CPU reads address 1008 directly",
        formula: "address(arr[2]) = 1000 + 2 × 4 = 1008",
        items: [
          { value: 10, address: "1000", state: "default" },
          { value: 20, address: "1004", state: "default" },
          { value: 30, address: "1008", state: "match" },
          { value: 40, address: "1012", state: "default" },
        ],
        pointers: { "arr[2]": 2 },
      },
      output: ["val = 30"],
    },
    {
      chapter: "6. Shift Right Loop",
      actTitle: { kicker: "ACT 2", heading: "Middle Insertion & O(n) Shifting" },
      pseudoHighlight: [3, 4],
      codeHighlight: [3],
      narration:
        "To insert 99 at index 1 without losing 20, 30, or 40, we must shift every element from the tail down to index 1 one slot to the right.",
      visual: {
        kind: "array",
        label: "Shifting elements right from tail",
        items: [
          { value: 10, address: "1000", state: "default" },
          { value: 20, address: "1004", state: "active" },
          { value: 20, address: "1008", state: "active" },
          { value: 30, address: "1012", state: "sorted" },
          { value: 40, address: "1016", state: "sorted" },
        ],
        pointers: { i: 2 },
      },
    },
    {
      chapter: "7. Write New Element",
      pseudoHighlight: [5],
      codeHighlight: [4],
      checkBadge: { line: 4, status: "pass" },
      narration:
        "Slot 1 is now open, so arr[1] = 99 writes directly to address 1004. Total work scales linearly with the number of shifted elements.",
      visual: {
        kind: "array",
        label: "Insertion Complete",
        items: [
          { value: 10, address: "1000", state: "sorted" },
          { value: 99, address: "1004", state: "match" },
          { value: 20, address: "1008", state: "sorted" },
          { value: 30, address: "1012", state: "sorted" },
          { value: 40, address: "1016", state: "sorted" },
        ],
        pointers: { pos: 1 },
      },
      output: ["[10, 99, 20, 30, 40]"],
    },
    {
      chapter: "8. Hash Map Complement",
      actTitle: { kicker: "ACT 3", heading: "O(1) Hash Lookup for Pair Sum" },
      pseudoHighlight: [6, 7],
      codeHighlight: [5],
      checkBadge: { line: 5, status: "pass" },
      narration:
        "In company interviews, pairing arrays with a Hash Map avoids O(n²) nested loops. For target 30, when visiting 20, we check if 30 - 20 = 10 is already in the map—instant O(1) match!",
      visual: {
        kind: "ram",
        stack: [
          { name: "target", address: "5000", value: "30" },
          { name: "need", address: "5004", value: "10", state: "active" },
        ],
        heap: [
          {
            id: "hm1",
            address: "hash[10]",
            cells: [{ value: "key: 10" }, { value: "idx: 0", state: "active" }],
          },
          {
            id: "hm2",
            address: "hash[20]",
            cells: [{ value: "key: 20" }, { value: "idx: 1" }],
          },
        ],
        arrows: [{ from: "stack:need", to: "heap:hm1", color: "cyan" }],
      },
      output: ["Pair indices: [0, 1]"],
    },
  ],
  edgeCaseNarration:
    "Watch out for empty arrays (n == 0), negative numbers, out-of-bounds access when i >= n, and duplicate values in Pair Sum where an element cannot pair with itself twice.",
  complexityNarration:
    "Random array indexing is strictly O(1) time. Middle insertion or deletion is O(n) due to shifting. Hash map complement search achieves O(n) average time using O(n) extra hash table memory.",
  complexityBadge: "Access O(1) • Insert O(n) • Hash Search O(n)",
  interviewTakeaway:
    "Pair contiguous arrays with hash maps or prefix sums whenever brute force checks all pairs.",
});

const ep02Scenes = buildDeepEpisodeScenes({
  prefix: "ep02",
  order: 2,
  title: "Two Pointers Pattern",
  subtitle: "Eliminating nested loops with converging L/R indices in O(1) space",
  intuitionNarration:
    "Hi friends! Checking every pair (i, j) costs O(n²) comparisons. When data is sorted or symmetric, placing one pointer Left at index 0 and one pointer Right at the end lets us eliminate an entire row of pairs in a single step!",
  conceptVisual: {
    kind: "concept",
    topicTag: "TWO POINTERS",
    centerTitle: "Converging Pointer Movement",
    blocks: [
      { label: "L ->", sub: "sum too small", active: true },
      { label: "Sorted Subarray", sub: "Candidate Space" },
      { label: "<- R", sub: "sum too large", active: true },
    ],
    callout: {
      targetLabel: "Decision Rule Each Iteration",
      pills: ["sum < target : L++", "sum > target : R--", "sum == target : Found"],
      summaryBadge: "O(n) Scan",
    },
    caption: "Each step shrinks the distance R - L by at least 1",
  },
  pseudocodeLines: [
    "procedure twoSumSorted(arr, target):",
    "  L = 0; R = length(arr) - 1",
    "  while L < R:",
    "    sum = arr[L] + arr[R]",
    "    if sum == target: return [L, R]",
    "    if sum < target: L = L + 1",
    "    else: R = R - 1",
  ],
  codeLines: [
    "int L = 0, R = n - 1;",
    "while (L < R) {",
    "  int sum = arr[L] + arr[R];",
    "  if (sum == target) return {L, R};",
    "  if (sum < target) L++; else R--;",
    "}",
  ],
  visualSteps: [
    {
      chapter: "4. Initialize Boundaries",
      actTitle: { kicker: "ACT 1", heading: "Initialize L and R at Extremes" },
      pseudoHighlight: [2, 3, 4],
      codeHighlight: [1, 3],
      narration:
        "We place L at index 0 (value 1) and R at index 4 (value 14). Their sum is 15, which exceeds target 13.",
      visual: {
        kind: "array",
        label: "target = 13 • sum = 1 + 14 = 15 > 13",
        items: [
          { value: 1, state: "active" },
          { value: 3, state: "default" },
          { value: 6, state: "default" },
          { value: 10, state: "default" },
          { value: 14, state: "active" },
        ],
        pointers: { L: 0, R: 4 },
      },
      output: ["sum = 15 (too high)"],
    },
    {
      chapter: "5. Shrink Right Pointer",
      pseudoHighlight: [7],
      codeHighlight: [5],
      narration:
        "Because arr is sorted, pairing 14 with anything larger than 1 only makes the sum bigger than 15. So we safely eliminate index 4 forever by decrementing R.",
      visual: {
        kind: "array",
        label: "Eliminated 14 • Now L=0, R=3 -> sum = 1 + 10 = 11",
        items: [
          { value: 1, state: "active" },
          { value: 3, state: "default" },
          { value: 6, state: "default" },
          { value: 10, state: "active" },
          { value: 14, state: "eliminated" },
        ],
        pointers: { L: 0, R: 3 },
      },
      output: ["sum = 11 (too low)"],
    },
    {
      chapter: "6. Advance Left Pointer",
      actTitle: { kicker: "ACT 2", heading: "Converge Toward Target 13" },
      pseudoHighlight: [6],
      codeHighlight: [5],
      narration:
        "Since 11 < 13, 1 paired with anything left of R would be even smaller. We eliminate index 0 forever by incrementing L to 1.",
      visual: {
        kind: "array",
        label: "L=1, R=3 -> sum = 3 + 10 = 13",
        items: [
          { value: 1, state: "eliminated" },
          { value: 3, state: "active" },
          { value: 6, state: "default" },
          { value: 10, state: "active" },
          { value: 14, state: "eliminated" },
        ],
        pointers: { L: 1, R: 3 },
      },
    },
    {
      chapter: "7. Target Match Found",
      pseudoHighlight: [5],
      codeHighlight: [4],
      checkBadge: { line: 4, status: "pass" },
      narration:
        "arr[1] + arr[3] = 3 + 10 = 13! Both indices meet our target exactly and the function returns [1, 3].",
      visual: {
        kind: "array",
        label: "Matched Pair [1, 3] ✓",
        items: [
          { value: 1, state: "eliminated" },
          { value: 3, state: "match" },
          { value: 6, state: "default" },
          { value: 10, state: "match" },
          { value: 14, state: "eliminated" },
        ],
        pointers: { L: 1, R: 3 },
      },
      output: ["return [1, 3]"],
    },
  ],
  edgeCaseNarration:
    "Always enforce strict inequality `while (L < R)` so the same single element is never paired with itself. Handle arrays with duplicates (skip repeated anchors in 3Sum) and empty/1-element inputs.",
  complexityNarration:
    "Every iteration moves either L forward or R backward, so the pointers cross in at most n steps. Time complexity is O(n) and auxiliary space is strictly O(1).",
  complexityBadge: "Time O(n) • Auxiliary Space O(1)",
  interviewTakeaway:
    "When input is sorted (or sorting in O(n log n) is allowed), Two Pointers solves Pair Sum, 3Sum, and Container With Most Water in O(1) extra space.",
});

const ep03Scenes = buildDeepEpisodeScenes({
  prefix: "ep03",
  order: 3,
  title: "Sliding Window",
  subtitle: "Maintaining valid contiguous subarrays and substrings in O(n) time",
  intuitionNarration:
    "Hi friends! Instead of recalculating a subarray sum or character count from zero at every index, Sliding Window expands the right edge R and slides the left edge L forward only when the window breaks its rule!",
  conceptVisual: {
    kind: "concept",
    topicTag: "SLIDING WINDOW",
    centerTitle: "Expand Right & Shrink Left",
    blocks: [
      { label: "Discarded", sub: "x < L" },
      { label: "[ L ... Window ... R ]", sub: "Valid Constraint", active: true },
      { label: "Next", sub: "R++" },
    ],
    callout: {
      targetLabel: "Two Linear Pointers",
      pills: ["Add s[R]", "While invalid: remove s[L], L++", "Record best(R - L + 1)"],
      summaryBadge: "2n Ops",
    },
    caption: "Neither L nor R ever moves backward -> O(n) amortized",
  },
  pseudocodeLines: [
    "procedure longestUniqueWindow(str):",
    "  L = 0; seen = {}; best = 0",
    "  for R = 0 to length(str) - 1:",
    "    while str[R] in seen:",
    "      remove str[L] from seen; L = L + 1",
    "    add str[R] to seen",
    "    best = max(best, R - L + 1)",
  ],
  codeLines: [
    "int L = 0, best = 0;",
    "for (int R = 0; R < n; R++) {",
    "  while (seen.count(s[R])) seen.erase(s[L++]);",
    "  seen.insert(s[R]);",
    "  best = max(best, R - L + 1);",
    "}",
  ],
  visualSteps: [
    {
      chapter: "4. Expand Right Window",
      actTitle: { kicker: "ACT 1", heading: "Expand R Until Constraint Breaks" },
      pseudoHighlight: [3, 6, 7],
      codeHighlight: [2, 4, 5],
      narration:
        "Scanning \"abcabc\": indices 0, 1, 2 add 'a', 'b', 'c' to the seen set cleanly. Window [0..2] has length 3.",
      visual: {
        kind: "array",
        label: "Valid window [0..2] = \"abc\" (len 3)",
        items: [
          { value: "a", state: "match" },
          { value: "b", state: "match" },
          { value: "c", state: "match" },
          { value: "a", state: "default" },
          { value: "b", state: "default" },
          { value: "c", state: "default" },
        ],
        pointers: { L: 0, R: 2 },
      },
      output: ["best = 3"],
    },
    {
      chapter: "5. Duplicate Detected",
      actTitle: { kicker: "ACT 2", heading: "Shrink L to Restore Window Validity" },
      pseudoHighlight: [4, 5],
      codeHighlight: [3],
      checkBadge: { line: 3, status: "pass" },
      narration:
        "At R = 3, incoming 'a' is already inside `seen`! The while loop removes s[L]='a' and increments L from 0 to 1.",
      visual: {
        kind: "array",
        label: "Duplicate 'a' -> shrink L from 0 to 1",
        items: [
          { value: "a", state: "eliminated" },
          { value: "b", state: "active" },
          { value: "c", state: "active" },
          { value: "a", state: "active" },
          { value: "b", state: "default" },
          { value: "c", state: "default" },
        ],
        pointers: { L: 1, R: 3 },
      },
      output: ["window = \"bca\" (len 3)"],
    },
    {
      chapter: "6. Continue Sliding",
      pseudoHighlight: [6, 7],
      codeHighlight: [4, 5],
      narration:
        "As R advances to 4 and 5, L steps forward cleanly so each character enters and leaves the window at most once.",
      visual: {
        kind: "array",
        label: "Final Valid Window [3..5] = \"abc\"",
        items: [
          { value: "a", state: "eliminated" },
          { value: "b", state: "eliminated" },
          { value: "c", state: "eliminated" },
          { value: "a", state: "match" },
          { value: "b", state: "match" },
          { value: "c", state: "match" },
        ],
        pointers: { L: 3, R: 5 },
      },
      output: ["max length = 3"],
    },
  ],
  edgeCaseNarration:
    "Handle empty strings (return 0), all-identical characters (\"bbbb\" -> 1), and remember to update `best` only AFTER shrinking L restores validity.",
  complexityNarration:
    "Because L never moves backward and R moves from 0 to n - 1, each index is touched at most twice. Time complexity is O(n) amortized and space is O(min(n, alphabet)).",
  complexityBadge: "Time O(n) • Space O(alphabet)",
  interviewTakeaway:
    "Sliding Window is the #1 pattern for contiguous subarray sums and unique/anagram substring queries.",
});

const ep04Scenes = buildDeepEpisodeScenes({
  prefix: "ep04",
  order: 4,
  title: "Stack (LIFO) & Monotonic Stack",
  subtitle: "O(1) push/pop mechanics, bracket matching & Next Greater Element",
  intuitionNarration:
    "Hi friends! A Stack follows Last-In, First-Out (LIFO). Every insertion called Push and every removal called Pop happens strictly at the Top pointer, making it ideal for function frames, brackets, and monotonic next-greater queries.",
  conceptVisual: {
    kind: "concept",
    topicTag: "STACK (LIFO)",
    centerTitle: "Single-End Top Operations",
    blocks: [
      { label: "Bottom [0]", sub: "Earliest Item" },
      { label: "Middle", sub: "Waiting" },
      { label: "Top Pointer", sub: "Push / Pop Here", active: true },
    ],
    callout: {
      targetLabel: "Core LIFO Primitives",
      pills: ["push(x) O(1)", "pop() O(1)", "peek() O(1)"],
      summaryBadge: "LIFO",
    },
    caption: "Monotonic stacks discard smaller shadowed elements immediately",
  },
  pseudocodeLines: [
    "procedure isBalanced(str):",
    "  stack = empty",
    "  for ch in str:",
    "    if ch is opener: stack.push(matchingCloser(ch))",
    "    else if stack.empty() or stack.pop() != ch: return false",
    "  return stack.empty()",
  ],
  codeLines: [
    "stack<char> st;",
    "for (char c : s) {",
    "  if (c == '(') st.push(')');",
    "  else if (c == '[') st.push(']');",
    "  else { if (st.empty() || st.top() != c) return false; st.pop(); }",
    "}",
    "return st.empty();",
  ],
  visualSteps: [
    {
      chapter: "4. Push Openers",
      actTitle: { kicker: "ACT 1", heading: "Push Expected Closers on Stack" },
      pseudoHighlight: [3, 4],
      codeHighlight: [3, 4],
      narration:
        "Scanning \"([()])\": encountering '(' pushes expected ')' at slot 0; encountering '[' pushes expected ']' on top at slot 1.",
      visual: {
        kind: "ram",
        stack: [
          { name: "top (1)", address: "5004", value: "']'", state: "active" },
          { name: "slot (0)", address: "5000", value: "')'" },
        ],
        heap: [],
        arrows: [],
      },
    },
    {
      chapter: "5. Match & Pop",
      actTitle: { kicker: "ACT 2", heading: "Verify Top on Closing Brackets" },
      pseudoHighlight: [5],
      codeHighlight: [5],
      checkBadge: { line: 5, status: "pass" },
      narration:
        "When ']' arrives, st.top() matches ']'! We pop slot 1. Next ')' matches slot 0 and pops it too.",
      visual: {
        kind: "ram",
        stack: [
          { name: "popped", address: "5004", value: "']'", state: "freed" },
          { name: "top (0)", address: "5000", value: "')'", state: "active" },
        ],
        heap: [],
        arrows: [],
      },
      output: ["Matched ']' -> pop"],
    },
    {
      chapter: "6. Empty Stack Check",
      pseudoHighlight: [6],
      codeHighlight: [7],
      checkBadge: { line: 7, status: "pass" },
      narration:
        "After scanning the whole string, st.empty() is true—proving every opening bracket was matched in proper LIFO nesting order.",
      visual: {
        kind: "ram",
        stack: [
          { name: "top", address: "EMPTY", value: "-1", state: "active" },
        ],
        heap: [],
        arrows: [],
      },
      output: ["return true (balanced)"],
    },
  ],
  edgeCaseNarration:
    "Always check `st.empty()` BEFORE calling `st.top()` or `st.pop()` on a closing bracket like `\"]\"`. Also remember leftover openers like `\"(((\"` fail only at the final `return st.empty()` check.",
  complexityNarration:
    "Every character is pushed at most once and popped at most once, giving O(n) time and O(n) worst-case stack space.",
  complexityBadge: "Time O(n) • Space O(n)",
  interviewTakeaway:
    "For Next Greater Element or Largest Histogram, store INDICES in a monotonic stack so widths and distances compute cleanly.",
});

export const EPISODES_01_04: VideoEpisode[] = [
  {
    order: 1,
    slug: "01-arrays-in-memory",
    moduleGroup: "1. Foundations & Linear Patterns",
    title: "Arrays, Hashing & Contiguous Memory",
    subtitle: "O(1) address arithmetic, middle shifting, and hash complement lookups.",
    durationLabel: computeEpisodeDurationLabel(ep01Scenes),
    topicId: "arrays-hashing",
    relatedVisualizer: "array",
    scenes: ep01Scenes,
  },
  {
    order: 2,
    slug: "02-two-pointers",
    moduleGroup: "1. Foundations & Linear Patterns",
    title: "Two Pointers Pattern",
    subtitle: "Collapsing O(n²) nested loops into O(n) converging scans.",
    durationLabel: computeEpisodeDurationLabel(ep02Scenes),
    topicId: "two-pointers",
    relatedVisualizer: "bubble-sort",
    scenes: ep02Scenes,
  },
  {
    order: 3,
    slug: "03-sliding-window",
    moduleGroup: "1. Foundations & Linear Patterns",
    title: "Sliding Window Pattern",
    subtitle: "Dynamic subarray and substring windows in linear amortized time.",
    durationLabel: computeEpisodeDurationLabel(ep03Scenes),
    topicId: "sliding-window",
    relatedVisualizer: "hash-table",
    scenes: ep03Scenes,
  },
  {
    order: 4,
    slug: "04-stack-lifo",
    moduleGroup: "1. Foundations & Linear Patterns",
    title: "Stack & Monotonic Stack",
    subtitle: "LIFO push/pop frames, balanced delimiters & monotonic indices.",
    durationLabel: computeEpisodeDurationLabel(ep04Scenes),
    topicId: "stack",
    relatedVisualizer: "stack",
    scenes: ep04Scenes,
  },
];
