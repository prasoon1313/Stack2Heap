import { CompareRaceWorkspace } from "@/features/visualizer/components/CompareRaceWorkspace";

export const metadata = {
  title: "Compare Sorting Algorithms",
  description:
    "Race two sorting algorithms side-by-side on identical arrays and compare comparisons, swaps, and total steps.",
};

export default function CompareVisualizersPage() {
  return <CompareRaceWorkspace />;
}
