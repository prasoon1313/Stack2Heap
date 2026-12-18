import { SectionHeader } from "@/components/shared/SectionHeader";
import { VisualizerQuizClient } from "@/features/quiz/components/VisualizerQuizClient";

export const metadata = {
  title: "Visualizer Quiz Mode",
  description:
    "Train your algorithm intuition by predicting the next step or array pass directly from live visualizer states.",
};

export default function QuizPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeader
        badge="Training Mode"
        title="Visualizer Intuition Quiz"
        description="Inspect a live mid-execution snapshot from a real algorithm generator and predict what happens next or after a specific pass."
      />
      <VisualizerQuizClient />
    </div>
  );
}
