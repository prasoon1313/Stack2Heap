import Link from "next/link";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { DSA_VIDEO_PLAYLIST } from "@/features/videos/episodes";
import { VideoPlayerShell } from "@/features/videos/components/VideoPlayerShell";

export const metadata = {
  title: "DSA Visual Video Course",
  description:
    "Chronological 16-episode Log2Base2-style animated DSA video course (5+ min each) with Indian English voiceover, visual memory whiteboards, and pseudocode.",
};

const MODULES = [
  {
    name: "Module 1 • Foundations & Linear",
    episodes: "Ep 01–04",
    topics: "Arrays, Two Pointers, Sliding Window, Stack",
    href: "/videos/01-arrays-in-memory",
  },
  {
    name: "Module 2 • Search, Memory & Bits",
    episodes: "Ep 05–07",
    topics: "Binary Search, Linked Lists (Stack/Heap), Bit Math",
    href: "/videos/06-linked-lists",
  },
  {
    name: "Module 3 • Trees, Design & Heaps",
    episodes: "Ep 08–12",
    topics: "Trees/BST, Tries, LRU Cache, Heaps, Backtracking",
    href: "/videos/08-trees-and-bst",
  },
  {
    name: "Module 4 • Greedy, Graphs & DP",
    episodes: "Ep 13–16",
    topics: "Intervals, Graphs/Dijkstra, 1D DP, 2D Knapsack",
    href: "/videos/15-dynamic-programming-1d",
  },
];

export default function VideosPlaylistPage() {
  const firstEpisode = DSA_VIDEO_PLAYLIST[0];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <SectionHeader
        badge="16-Episode Chronological Course • Indian Voiceover"
        title="DSA Visual Whiteboard Video Course"
        description="Learn step-by-step in Log2Base2 whiteboard style: Concept Anatomy -> Pseudocode Blueprint -> Animated Stack/Heap Trace -> Edge Cases -> Complexity, narrated in a natural Indian English voice."
      />

      {/* Chronological 4-Module Topic Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {MODULES.map((m) => (
          <Link
            key={m.name}
            href={m.href}
            className="rounded-xl border border-border bg-card/80 p-3.5 transition-colors hover:border-[#2196F3]/60"
          >
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="font-bold text-[#2196F3]">{m.episodes}</span>
              <span className="text-muted-foreground">5+ min each</span>
            </div>
            <div className="mt-1 text-sm font-semibold text-foreground">
              {m.name}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {m.topics}
            </div>
          </Link>
        ))}
      </div>

      <VideoPlayerShell
        episode={firstEpisode}
        playlist={DSA_VIDEO_PLAYLIST}
      />
    </div>
  );
}
