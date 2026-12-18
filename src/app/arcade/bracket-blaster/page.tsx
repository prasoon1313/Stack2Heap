import type { Metadata } from "next";
import { BracketBlasterGame } from "@/features/arcade/games/BracketBlasterGame";

export const metadata: Metadata = {
  title: "Bracket Blaster — Zone 1 • DSA Arcade",
  description: "Blast matching bracket pairs off the top of the containment tube.",
};

export default async function BracketBlasterPage({
  searchParams,
}: {
  searchParams: Promise<{ duel?: string }>;
}) {
  const { duel } = await searchParams;
  return (
    <BracketBlasterGame
      duelLabel={duel ? `⚔️ Duel Challenge: ${duel}` : null}
    />
  );
}
