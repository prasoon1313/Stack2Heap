import Link from "next/link";
import { ArrowRight, Layers, PlayCircle, Sparkles } from "lucide-react";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAllProblems, getRoadmapNodes } from "@/features/problems/loader";
import { TOPIC_VISUALIZER_MAP } from "@/features/topics/topicVisualizers";

export const metadata = {
  title: "Learn by Topic",
  description:
    "Understand every DSA topic in two clear parts: AI-generated study notes and live interactive visualizations.",
};

export default function TopicsIndexPage() {
  const topics = getRoadmapNodes();
  const problems = getAllProblems();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeader
        badge="2-Part Visual Learning"
        title="Understand Any Topic in Two Clear Parts"
        description="Pick a topic below: Part 1 gives you an editable AI-generated mental model & cheat-sheet; Part 2 runs all live step-by-step visualizations for that topic."
      />

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {topics.map((topic, idx) => {
          const visList = TOPIC_VISUALIZER_MAP[topic.id] ?? ["array"];
          const topicProblems = problems.filter((p) =>
            p.topics.includes(topic.id)
          );

          return (
            <Card
              key={topic.id}
              className="flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:border-violet-500/40"
            >
              <div>
                <CardHeader>
                  <div className="mb-2 flex items-center justify-between">
                    <Badge variant="secondary">Topic {idx + 1}</Badge>
                    <Badge variant="cyan">
                      {visList.length} visualizer{visList.length > 1 ? "s" : ""}
                    </Badge>
                  </div>
                  <CardTitle>{topic.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {topic.description}
                  </p>
                  <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-muted/50 px-2 py-1">
                      <Sparkles className="h-3 w-3 text-violet-400" />
                      Part 1: AI Guide
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-muted/50 px-2 py-1">
                      <PlayCircle className="h-3 w-3 text-cyan-400" />
                      Part 2: Visualizers
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-muted/50 px-2 py-1">
                      <Layers className="h-3 w-3 text-emerald-400" />
                      {topicProblems.length} Problems
                    </span>
                  </div>
                </CardContent>
              </div>

              <div className="border-t border-border/70 px-5 py-3">
                <Link
                  href={`/topics/${topic.id}`}
                  className="inline-flex w-full items-center justify-between text-sm font-semibold text-violet-400 hover:text-cyan-400"
                >
                  <span>Open 2-Part Topic Guide</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
