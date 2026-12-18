import type { Metadata } from "next";
import { SortDuelGame } from "@/features/arcade/games/SortDuelGame";

export const metadata: Metadata = {
  title: "Sort Duel — Zone 2 • DSA Arcade",
  description: "Beat SlowBot in fewer moves by partitioning and merging decks fast.",
};

export default async function SortDuelPage({
  searchParams,
}: {
  searchParams: Promise<{ duel?: string }>;
}) {
  const { duel } = await searchParams;
  return (
    <SortDuelGame
      duelLabel={duel ? `⚔️ Duel Challenge: ${duel}` : null}
    />
  );
}
