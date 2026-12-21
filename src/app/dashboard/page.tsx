import { SectionHeader } from "@/components/shared/SectionHeader";
import { getAllLessons } from "@/features/lessons/loader";
import { getAllProblems, getRoadmapNodes } from "@/features/problems/loader";
import { ALL_VISUALIZER_CARDS } from "@/features/visualizer/algorithms/registry";
import { DashboardClient } from "@/features/dashboard/components/DashboardClient";

export const metadata = {
  title: "Dashboard",
  description:
    "Track your Stack2Heap solved problems, streak calendar, topic mastery, bookmarks, and personal notes.",
};

export default function DashboardPage() {
  const problems = getAllProblems();
  const topics = getRoadmapNodes();
  const lessons = getAllLessons();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeader
        badge="Learner Dashboard"
        title="Progress, Streaks & Notes"
        description="Practice in guest mode anytime, or verify your email with 6-digit OTP to sync and update your student dashboard."
      />
      <DashboardClient
        problems={problems}
        topics={topics}
        totalLessons={lessons.length}
        totalVisualizers={ALL_VISUALIZER_CARDS.length}
      />
    </div>
  );
}
