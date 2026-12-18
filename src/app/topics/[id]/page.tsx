import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAllProblems, getRoadmapNodes } from "@/features/problems/loader";
import { TOPIC_VISUALIZER_MAP } from "@/features/topics/topicVisualizers";
import { TopicTwoPartClient } from "@/features/topics/components/TopicTwoPartClient";
import { SectionHeader } from "@/components/shared/SectionHeader";

interface TopicPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return getRoadmapNodes().map((n) => ({ id: n.id }));
}

export async function generateMetadata({
  params,
}: TopicPageProps): Promise<Metadata> {
  const { id } = await params;
  const topic = getRoadmapNodes().find((t) => t.id === id);
  if (!topic) return { title: "Topic Not Found" };
  return {
    title: `${topic.title} — AI Guide & Visualizers`,
    description: topic.description,
  };
}

export default async function TopicDetailPage({ params }: TopicPageProps) {
  const { id } = await params;
  const topics = getRoadmapNodes();
  const topic = topics.find((t) => t.id === id);
  if (!topic) notFound();

  const visualizerSlugs = TOPIC_VISUALIZER_MAP[topic.id] ?? ["array"];
  const problems = getAllProblems().filter((p) => p.topics.includes(topic.id));

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/topics"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Topics
      </Link>

      <SectionHeader
        badge="2-Part Topic Guide"
        title={topic.title}
        description={topic.description}
      />

      <TopicTwoPartClient
        topic={topic}
        allTopics={topics}
        visualizerSlugs={visualizerSlugs}
        problems={problems}
      />
    </div>
  );
}
