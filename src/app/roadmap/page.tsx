import { SectionHeader } from "@/components/shared/SectionHeader";
import { getAllProblems, getRoadmapNodes } from "@/features/problems/loader";
import { RoadmapGraph } from "@/features/roadmap/components/RoadmapGraph";

export const metadata = {
  title: "Practice Roadmap",
  description:
    "Follow Stack2Heap's connected 30-topic Striver & LeetCode DSA roadmap from Arrays & Sorting to Segment Trees, Bitmask DP, and Geometry.",
};

export default function RoadmapPage() {
  const nodes = getRoadmapNodes();
  const problems = getAllProblems();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeader
        badge={`${nodes.length}-Topic Complete Sheet`}
        title="Striver & Pattern-Based DSA Roadmap"
        description={`Click any of the ${nodes.length} connected topics to inspect its ${problems.length} curated problems, track topic mastery, and jump straight into the code workspace.`}
      />
      <RoadmapGraph nodes={nodes} problems={problems} />
    </div>
  );
}
