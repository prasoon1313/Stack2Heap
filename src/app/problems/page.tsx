import { SectionHeader } from "@/components/shared/SectionHeader";
import { getAllProblems, getRoadmapNodes } from "@/features/problems/loader";
import { ProblemsListClient } from "@/features/problems/components/ProblemsListClient";

export const metadata = {
  title: "Practice Problems",
  description:
    "Solve 300 original Striver & LeetCode-style DSA problems across 30 topics and 16 languages with hints, solutions, and live test cases.",
};

export default async function ProblemsPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const { topic } = await searchParams;
  const problems = getAllProblems();
  const topics = getRoadmapNodes();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeader
        badge={`${problems.length} Curated Problems • ${topics.length} Topics`}
        title="Practice Problem Set"
        description="Filter by difficulty, roadmap topic, pattern, or completion status. Covers full Striver A2Z & LeetCode interview patterns with hints, solutions, and visualizer links."
      />
      <ProblemsListClient
        problems={problems}
        topics={topics}
        initialTopic={topic || "all"}
      />
    </div>
  );
}
