import Link from "next/link";
import { ArrowRight, GitCompare, PlayCircle } from "lucide-react";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ALL_VISUALIZER_CARDS } from "@/features/visualizer/algorithms/registry";

export const metadata = {
  title: "Visualizers",
  description:
    "Explore 20+ step-by-step algorithm, data structure, graph, and C Stack vs Heap memory visualizers.",
};

const PHASE_GROUPS = [
  { phase: "Phase A", label: "Phase A — Sorting Algorithms" },
  { phase: "Phase B", label: "Phase B — Linear Structures & Hash Tables" },
  { phase: "Phase C", label: "Phase C — Trees, AVL Rotations, Heaps & Trie" },
  { phase: "Phase D", label: "Phase D — Graphs & Pathfinding" },
  { phase: "Phase E", label: "Phase E — C Stack vs Heap Memory Lab" },
] as const;

export default function VisualizersPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeader
        badge="21 Interactive Playgrounds"
        title="Algorithm & Data Structure Visualizers"
        description="Every visualizer runs on a deterministic step engine with synchronized pseudocode tracing, plain-English explanations, and keyboard shortcuts."
        actions={
          <Link href="/visualizers/compare">
            <Button>
              <GitCompare className="h-4 w-4" />
              Compare Race Mode
            </Button>
          </Link>
        }
      />

      {PHASE_GROUPS.map((group) => {
        const cards = ALL_VISUALIZER_CARDS.filter(
          (c) => c.phase === group.phase
        );
        return (
          <section key={group.phase} className="space-y-4">
            <h2 className="text-xl font-bold tracking-tight">{group.label}</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((card) => (
                <Card
                  key={card.slug}
                  className="flex flex-col justify-between transition-all hover:border-violet-500/40"
                >
                  <div>
                    <CardHeader>
                      <div className="mb-2 flex items-center justify-between">
                        <Badge variant="secondary">{card.phase}</Badge>
                        <Badge variant="success">Interactive</Badge>
                      </div>
                      <CardTitle>{card.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        {card.description}
                      </p>
                    </CardContent>
                  </div>

                  <div className="border-t border-border/70 px-5 py-3">
                    <Link
                      href={card.href}
                      className="inline-flex w-full items-center justify-between text-sm font-semibold text-violet-400 hover:text-cyan-400"
                    >
                      <span className="flex items-center gap-1.5">
                        <PlayCircle className="h-4 w-4" />
                        Launch Visualizer
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
