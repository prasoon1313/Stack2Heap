import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Cpu,
  Gamepad2,
  Lightbulb,
  PlayCircle,
  Sparkles,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HeroMemoryPreview } from "@/components/home/HeroMemoryPreview";
import { LusionOpeningExperience } from "@/components/home/LusionOpeningExperience";
import { ReplayArcadeButton } from "@/components/home/ReplayArcadeButton";
import { TrackCatalog } from "@/components/home/TrackCatalog";
import { JsonLd } from "@/components/shared/JsonLd";

const PILLARS = [
  {
    icon: PlayCircle,
    title: "5+ Min Video Course + Pseudocode",
    description:
      "Watch all 16 chronological DSA topics unfold step by step with synchronized pseudocode, execution trace, RAM diagrams, edge cases, and Big-O breakdown.",
    href: "/videos",
    cta: "Watch Video Course",
  },
  {
    icon: Cpu,
    title: "21 Live Visualizers + C Memory Lab",
    description:
      "Control Bubble/Quick/Merge Sort, AVL Trees, Graphs, and watch C Stack frames allocate pointers into Heap memory in real time.",
    href: "/visualizers/memory-visualizer",
    cta: "Open Visualizers",
  },
  {
    icon: Compass,
    title: "30-Topic Full Sheet (300 Problems)",
    description:
      "Practice 300 original problems across 30 Striver & LeetCode topics—from Arrays & Sorting to Segment Trees, Bitmask DP, Game Theory, and Geometry—in 16 languages.",
    href: "/roadmap",
    cta: "Explore Roadmap",
  },
];

export default function HomePage() {
  return (
    <>
      <LusionOpeningExperience />
      <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Stack2Heap",
          applicationCategory: "EducationalApplication",
          description:
            "Interactive platform for learning Data Structures, Algorithms, and C Memory visually.",
        }}
      />
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card/95 to-cyan-950/20 p-6 shadow-xl sm:p-10">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.05fr_1.15fr]">
          <div className="space-y-6">
            <Badge variant="cyan" className="px-3 py-1">
              <Sparkles className="mr-1 h-3.5 w-3.5" />
              Visual DSA • 30 Topics • 300 Curated Problems
            </Badge>

            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
              Master Algorithms from{" "}
              <span className="gradient-text">Stack to Heap</span>, visually.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Simple, step-by-step visual learning: 5+ minute Log2Base2-style
              animated courses with Indian voiceover, 21 interactive algorithm &amp; C
              memory labs, and 300 Striver &amp; LeetCode-style problems across 30 topics.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/arcade">
                <Button size="lg" className="bg-gradient-to-r from-cyan-400 to-emerald-400 font-bold text-slate-950 shadow-lg shadow-cyan-500/25 hover:opacity-95">
                  <Gamepad2 className="h-4 w-4" />
                  Play DSA Arcade
                </Button>
              </Link>
              <ReplayArcadeButton />
              <Link href="/intro">
                <Button variant="secondary" size="lg">
                  <PlayCircle className="h-4 w-4 text-cyan-400" />
                  Why DSA? Film
                </Button>
              </Link>
              <Link href="/videos">
                <Button variant="outline" size="lg">
                  <PlayCircle className="h-4 w-4 text-violet-400" />
                  Video Course
                </Button>
              </Link>
              <Link href="/problems">
                <Button variant="ghost" size="lg">
                  300 Problems
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-border/80 pt-5 sm:grid-cols-4">
              <div>
                <div className="font-mono text-2xl font-bold text-cyan-400">30</div>
                <div className="text-xs text-muted-foreground">
                  Complete DSA Topics
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-foreground">21</div>
                <div className="text-xs text-muted-foreground">
                  Live Visualizers
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-violet-400">300</div>
                <div className="text-xs text-muted-foreground">
                  Curated Problems
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-foreground">16</div>
                <div className="text-xs text-muted-foreground">
                  Coding Languages
                </div>
              </div>
            </div>
          </div>

          <HeroMemoryPreview />
        </div>
      </section>

      {/* Three Simple Learning Pillars */}
      <section className="grid gap-5 md:grid-cols-3">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <Link
              key={pillar.title}
              href={pillar.href}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-card/80 p-6 transition-all hover:-translate-y-0.5 hover:border-cyan-500/50 hover:shadow-lg"
            >
              <div className="space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 text-cyan-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold tracking-tight group-hover:text-cyan-400 transition-colors">
                  {pillar.title}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {pillar.description}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-cyan-400">
                {pillar.cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </section>

      {/* Log2Base2-inspired Visual Track Catalog */}
      <TrackCatalog />

      {/* Why Study DSA & How to Relate Bridge */}
      <section className="rounded-3xl border border-border bg-card/85 p-6 sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-3">
            <Badge variant="default">
              <Lightbulb className="mr-1 h-3.5 w-3.5 text-cyan-400" />
              Why DSA Matters &amp; Pattern Intuition
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight">
              Why study DSA—and how do you relate it to real problems?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Every software system runs on data structures: GPS navigation uses
              Dijkstra graphs, Undo/Back uses a LIFO Stack, search autocomplete
              uses Tries, and cloud scale depends on turning O(n²) loops into
              O(n log n) or O(n). Learn how to read prompt clues and map them
              straight to the right pattern.
            </p>
            <div className="pt-1">
              <Link href="/why-dsa">
                <Button variant="secondary">
                  <Lightbulb className="h-4 w-4 text-cyan-400" />
                  Explore Why DSA &amp; Pattern Decoder
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid gap-2.5 text-xs sm:grid-cols-2">
            {[
              ["Maps & Routing", "Graphs + Dijkstra / BFS"],
              ["Undo / Ctrl+Z", "Stack (LIFO)"],
              ["Autocomplete", "Trie (Prefix Tree)"],
              ["Feed / LRU Cache", "Hash Map + Doubly List"],
              ["Top-K Trending", "Min / Max Heap"],
              ["Range Updates", "Prefix / Segment Tree"],
            ].map(([app, ds]) => (
              <div
                key={app}
                className="rounded-xl border border-border/70 bg-background/60 p-3"
              >
                <div className="font-semibold text-foreground">{app}</div>
                <div className="mt-0.5 font-mono text-[11px] text-cyan-400">
                  → {ds}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA Strip */}
      <section className="rounded-3xl border border-border bg-gradient-to-r from-violet-950/40 via-card to-cyan-950/40 p-8 sm:p-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">
              Ready to test your intuition?
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              Jump into Visualizer Quiz Mode to predict what an algorithm does
              next, or solve pattern-tagged problems in the split-screen Monaco
              workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/quiz">
              <Button variant="secondary" size="lg">
                <Sparkles className="h-4 w-4 text-violet-400" />
                Try Quiz Mode
              </Button>
            </Link>
            <Link href="/problems">
              <Button size="lg">
                <Terminal className="h-4 w-4" />
                Solve Problems
              </Button>
            </Link>
          </div>
        </div>
      </section>
      </div>
    </>
  );
}
