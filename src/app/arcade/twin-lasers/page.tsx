import type { Metadata } from "next";
import { TwinLasersGame } from "@/features/arcade/games/TwinLasersGame";

export const metadata: Metadata = {
  title: "Twin Lasers — Zone 1 • DSA Arcade",
  description: "Move two laser beams inward across sorted power crystals to hit the target sum.",
};

export default async function TwinLasersPage({
  searchParams,
}: {
  searchParams: Promise<{ duel?: string }>;
}) {
  const { duel } = await searchParams;
  return (
    <TwinLasersGame duelLabel={duel ? `⚔️ Duel Challenge: ${duel}` : null} />
  );
}
