import type { Metadata } from "next";
import { WindowCatcherGame } from "@/features/arcade/games/WindowCatcherGame";

export const metadata: Metadata = {
  title: "Window Catcher — Zone 1 • DSA Arcade",
  description: "Stretch your magnetic basket to catch the highest streak of stars.",
};

export default async function WindowCatcherPage({
  searchParams,
}: {
  searchParams: Promise<{ duel?: string }>;
}) {
  const { duel } = await searchParams;
  return (
    <WindowCatcherGame
      duelLabel={duel ? `⚔️ Duel Challenge: ${duel}` : null}
    />
  );
}
