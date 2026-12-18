export interface VideoWarmupQuestion {
  question: string;
  options: string[];
  correctIdx: number;
  praise: string;
}

export interface TopicWarmupConfig {
  questions: [VideoWarmupQuestion, VideoWarmupQuestion];
  starterProblems: { slug: string; title: string }[];
}

const DEFAULT_WARMUP: TopicWarmupConfig = {
  questions: [
    {
      question: "Before writing code for any problem, what helps most?",
      options: [
        "Walk through a tiny example by hand first",
        "Memorize syntax without testing small cases",
        "Guess random edge cases after submitting",
      ],
      correctIdx: 0,
      praise: "Yes! Tracing 3–4 values by hand reveals the exact pattern.",
    },
    {
      question: "Why do we check small inputs like empty array or size 1?",
      options: [
        "So boundary conditions never crash our loop",
        "To make our code longer",
        "Because compilers reject loops without 5 checks",
      ],
      correctIdx: 0,
      praise: "Spot on! Clean boundary guards make solutions rock-solid.",
    },
  ],
  starterProblems: [
    { slug: "pair-sum-indices", title: "Pair Sum Indices (Easy)" },
    { slug: "classic-binary-search", title: "Sorted Index Finder (Easy)" },
  ],
};

export const TOPIC_WARMUPS: Record<string, TopicWarmupConfig> = {
  "arrays-hashing": {
    questions: [
      {
        question: "Why does reading `arr[500]` take the exact same time as `arr[0]`?",
        options: [
          "The CPU jumps directly with base + index × size",
          "It secretly loops 500 times very fast",
          "Arrays sort themselves automatically",
        ],
        correctIdx: 0,
        praise: "Nice! Contiguous memory lets address math finish in O(1).",
      },
      {
        question: "When checking if a pair adds to `target`, why keep a Hash Map of seen numbers?",
        options: [
          "We check `target - current` in one instant O(1) lookup",
          "Hash Maps use less RAM than variables",
          "So we can sort the array later",
        ],
        correctIdx: 0,
        praise: "Exact intuition! Instant complement lookup avoids nested loops.",
      },
    ],
    starterProblems: [
      { slug: "pair-sum-indices", title: "Pair Sum Indices (Easy)" },
      { slug: "frequency-anagram-check", title: "Frequency Anagram Check (Easy)" },
    ],
  },
  "two-pointers": {
    questions: [
      {
        question: "On a sorted array, if `arr[L] + arr[R]` is TOO SMALL, which pointer moves?",
        options: ["Move L right (L + 1) to increase the sum", "Move R left (R - 1)", "Stop immediately"],
        correctIdx: 0,
        praise: "Correct! Moving L right picks the next larger value.",
      },
      {
        question: "How much extra memory do Left and Right Two Pointers use?",
        options: ["O(1) — just two integer variables", "O(n) extra array copy", "O(n log n) recursion stack"],
        correctIdx: 0,
        praise: "Great job! Just two indices on the Stack.",
      },
    ],
    starterProblems: [
      { slug: "sorted-pair-target", title: "Sorted Pair Target (Easy)" },
      { slug: "move-zeroes-stable", title: "Compact Non-Zeroes Left (Easy)" },
    ],
  },
  "sliding-window": {
    questions: [
      {
        question: "In Sliding Window, why do we slide `L` forward instead of restarting from scratch?",
        options: [
          "We reuse the overlapping window total already computed",
          "We only ever look at index 0",
          "It automatically reverses the string",
        ],
        correctIdx: 0,
        praise: "Exactly! Reusing window state keeps the scan linear O(n).",
      },
      {
        question: "When a duplicate breaks our substring window, which end shrinks?",
        options: ["Slide left edge L right until valid again", "Reset R back to 0", "Clear the entire array"],
        correctIdx: 0,
        praise: "You nailed it! Neither L nor R ever moves backward.",
      },
    ],
    starterProblems: [
      { slug: "max-sum-k-window", title: "Maximum Sum Fixed Window (Easy)" },
      { slug: "best-trade-window", title: "Single Trade Max Profit (Easy)" },
    ],
  },
  stack: {
    questions: [
      {
        question: "Which end of a Stack adds (`push`) and removes (`pop`) items?",
        options: ["Always the TOP (Last-In, First-Out)", "The middle index", "Random slots"],
        correctIdx: 0,
        praise: "Right! Think of a stack of plates—last in, first out.",
      },
      {
        question: "If a closing bracket `)` arrives and the Stack is empty, what does that mean?",
        options: ["Invalid brackets—no opener came before it", "Everything is balanced", "Push it anyway"],
        correctIdx: 0,
        praise: "Great catch! Checking empty before popping saves crashes too.",
      },
    ],
    starterProblems: [{ slug: "balanced-brackets", title: "Balanced Brackets (Easy)" }],
  },
  "binary-search": {
    questions: [
      {
        question: "Out of 1,000 sorted doors, if #500 is TOO LOW, how many doors can we eliminate at once?",
        options: ["All 500 doors (1 through 500)", "Only door #500", "2 doors"],
        correctIdx: 0,
        praise: "Boom! Cutting half every step finds #742 in at most 10 clicks.",
      },
      {
        question: "Why write `lo + (hi - lo) // 2` in C/Java instead of `(lo + hi) // 2`?",
        options: [
          "To prevent integer overflow when lo and hi are huge",
          "It prints prettier output",
          "So lo becomes negative",
        ],
        correctIdx: 0,
        praise: "Clean engineering detail—never overflows 32-bit ints!",
      },
    ],
    starterProblems: [
      { slug: "classic-binary-search", title: "Sorted Index Finder (Easy)" },
      { slug: "kth-missing-positive", title: "Kth Missing Positive Integer (Easy)" },
    ],
  },
  "linked-list": {
    questions: [
      {
        question: "What two parts live inside every singly linked list `struct node`?",
        options: [
          "Data value + pointer (`next`) to the next node's address",
          "Two sorted integers only",
          "An entire copy of the array",
        ],
        correctIdx: 0,
        praise: "Exactly like the whiteboard! Data + Reference address.",
      },
      {
        question: "Why create `temp = head` instead of moving `head` itself during printing?",
        options: [
          "So we never lose the starting address of our list",
          "Because `head` is read-only syntax in C",
          "To double the memory usage",
        ],
        correctIdx: 0,
        praise: "100%! Losing `head` loses access to the entire chain.",
      },
    ],
    starterProblems: [
      { slug: "reverse-linked-list", title: "Reverse Linked Sequence (Easy)" },
      { slug: "merge-sorted-lists", title: "Merge Two Sorted Lists (Easy)" },
    ],
  },
  "bit-math": {
    questions: [
      {
        question: "What is `7 XOR 7` (any integer XORed with itself)?",
        options: ["0 — identical pairs cancel out completely", "14", "7"],
        correctIdx: 0,
        praise: "Yes! Pair cancellation isolates a single unique number in O(1) space.",
      },
      {
        question: "What does `n & (n - 1)` remove from binary `n`?",
        options: ["The rightmost 1-bit", "All bits at once", "Only the sign bit"],
        correctIdx: 0,
        praise: "Exact! Powers of two have just one 1-bit, so `n & (n - 1) == 0`.",
      },
    ],
    starterProblems: [
      { slug: "single-unique-xor", title: "Single Unique Value (Easy)" },
      { slug: "power-of-two-check", title: "Power of Two Check (Easy)" },
    ],
  },
  trees: {
    questions: [
      {
        question: "Which traversal on a Binary Search Tree visits nodes in sorted ascending order?",
        options: ["Inorder (Left -> Root -> Right)", "Preorder", "Postorder"],
        correctIdx: 0,
        praise: "Spot on! Left smaller, then Root, then Right larger.",
      },
      {
        question: "Which helper data structure visits a tree level-by-level?",
        options: ["FIFO Queue", "LIFO Stack", "Sorted Array"],
        correctIdx: 0,
        praise: "Yes! Pushing children to a Queue processes depth d before d + 1.",
      },
    ],
    starterProblems: [
      { slug: "binary-tree-depth", title: "Binary Tree Max Depth (Easy)" },
      { slug: "invert-binary-tree", title: "Mirror Binary Tree (Easy)" },
    ],
  },
  dp: {
    questions: [
      {
        question: "Why is saving `dp[i]` values faster than plain recursion?",
        options: [
          "We reuse solved answers instead of recomputing them millions of times",
          "It skips base cases completely",
          "Arrays automatically run in parallel",
        ],
        correctIdx: 0,
        praise: "Exactly! Turning overlapping recursion into simple loops.",
      },
      {
        question: "If `dp[i]` only depends on `dp[i-1]` and `dp[i-2]`, how many variables do we really need?",
        options: ["Just 2 rolling variables (O(1) space)", "A 2D table", "A priority queue"],
        correctIdx: 0,
        praise: "Clean! You just saved memory from O(n) down to O(1).",
      },
    ],
    starterProblems: [{ slug: "staircase-ways", title: "Staircase Step Ways (Easy)" }],
  },
};

export function getTopicWarmup(topicId: string): TopicWarmupConfig {
  return TOPIC_WARMUPS[topicId] ?? DEFAULT_WARMUP;
}
