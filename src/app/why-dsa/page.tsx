import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  Gauge,
  Layers,
  Lightbulb,
  PlayCircle,
  Sparkles,
  Terminal,
} from "lucide-react";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PatternDecoder } from "@/components/why/PatternDecoder";

export const metadata = {
  title: "Why Study DSA & How to Relate to Problems",
  description:
    "Understand why Data Structures & Algorithms matter in real engineering and learn how to connect real-life intuition and prompt clues directly to DSA patterns.",
};

const WHY_PILLARS = [
  {
    icon: Gauge,
    title: "1. Scale & Speed Economics",
    body: "With 100 items, brute force and optimal algorithms feel identical. At 1,000,000 items, an O(n²) loop executes 10¹² operations (~minutes or server timeouts), while an O(n log n) algorithm runs ~2 × 10⁷ operations (~20 milliseconds)—cutting latency and cloud compute bills by orders of magnitude.",
  },
  {
    icon: Cpu,
    title: "2. Hardware & Memory Reality",
    body: "DSA explains what happens inside RAM and CPU caches: why contiguous Arrays give O(1) indexed reads, why Linked Lists trade cache locality for O(1) pointer rewiring, and why deep unchecked recursion overflows the fixed-size Call Stack.",
  },
  {
    icon: Layers,
    title: "3. Engine Inside Daily Software",
    body: "Every tool you already use runs on DSA: Google Maps uses Dijkstra/BFS shortest paths, databases index billions of rows with Balanced Trees and Hash Maps, autocomplete uses Tries, Undo/Redo uses Stacks, and package managers resolve dependencies with Topological Sort.",
  },
  {
    icon: Sparkles,
    title: "4. Structured Problem-Solving Discipline",
    body: "Studying DSA is not memorizing 300 solutions—it is learning ~20 reusable mental models (Sliding Window, Two Pointers, Monotonic Stack, DP states) so any unfamiliar engineering constraint clicks into place systematically.",
  },
];

const CONSTRAINTS_GUIDE = [
  { n: "N <= 18..20", complexity: "O(2^n) or O(n · 2^n)", goTo: "Backtracking, Subsets, Bitmask DP" },
  { n: "N <= 400..500", complexity: "O(n³)", goTo: "Floyd-Warshall, Interval / MCM DP" },
  { n: "N <= 2,000..5,000", complexity: "O(n²)", goTo: "2D DP Matrix (LCS, Edit Distance), Nested Pairs" },
  { n: "N <= 10⁵..10⁶", complexity: "O(n log n) or O(n)", goTo: "Sort, Two Pointers, Sliding Window, Heap, DSU, Segment Tree" },
  { n: "N >= 10⁹", complexity: "O(log n) or O(1)", goTo: "Binary Search on Answer, Bit Math, Number Theory, Modular Pow" },
];

export default function WhyDsaPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeader
        badge="Mental Models & Real-World Intuition"
        title="Why Study DSA—and How to Relate to Any Problem"
        description="Stop memorizing isolated solutions. Learn why algorithms run the modern tech stack and how to translate real-world analogies and problem clues into exact data structures."
      />

      {/* Section 1: Why DSA Matters */}
      <section className="space-y-5">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-cyan-400" />
          <h2 className="text-2xl font-bold tracking-tight">
            Why Data Structures &amp; Algorithms Matter
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {WHY_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-card/85 p-6 shadow-xs"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 text-cyan-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: How to Relate to DSA Problems (Clue -> Pattern Decoder) */}
      <section className="space-y-5">
        <div className="space-y-1">
          <Badge variant="default">Pattern Recognition Bridge</Badge>
          <h2 className="text-2xl font-bold tracking-tight">
            How to Relate Real-Life Intuition &amp; Clues to DSA Problems
          </h2>
          <p className="text-sm text-muted-foreground">
            Whenever you read a coding prompt, ask: &ldquo;What real-world behavior is this simulating, and what state am I trying not to recompute?&rdquo; Filter the clues below to connect signals straight to patterns.
          </p>
        </div>

        <PatternDecoder />
      </section>

      {/* Section 3: Input Size Constraint Cheat Sheet */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold tracking-tight">
          Quick Trick: Read Input Constraints First (`N`)
        </h2>
        <p className="text-sm text-muted-foreground">
          Before writing a single line of code, inspect maximum input size `N`—it immediately eliminates wrong algorithms and narrows the intended Big-O family:
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 pr-4 font-mono">Input Bound</th>
                <th className="py-2 pr-4 font-mono">Target Complexity</th>
                <th className="py-2 font-sans">Typical DSA Patterns</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {CONSTRAINTS_GUIDE.map((row) => (
                <tr key={row.n}>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-cyan-400">
                    {row.n}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-emerald-400">
                    {row.complexity}
                  </td>
                  <td className="py-2.5 text-muted-foreground">{row.goTo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Next Step CTA */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-gradient-to-r from-violet-950/35 via-card to-cyan-950/35 p-6">
        <div className="space-y-1">
          <h2 className="text-lg font-bold">Ready to build intuition visually?</h2>
          <p className="text-sm text-muted-foreground">
            Start with the chronological Log2Base2-style video course or solve our 300 problems across 30 Striver &amp; LeetCode topics.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/videos">
            <Button>
              <PlayCircle className="h-4 w-4" />
              Watch Video Course
            </Button>
          </Link>
          <Link href="/roadmap">
            <Button variant="secondary">
              <Terminal className="h-4 w-4" />
              Open 30-Topic Roadmap
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
