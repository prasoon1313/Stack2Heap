import type { Metadata } from "next";
import { LockerHeistGame } from "@/features/arcade/games/LockerHeistGame";

export const metadata: Metadata = {
  title: "Locker Heist — Zone 2 • DSA Arcade",
  description: "Crack numbered lockers in O(1) and survive hash collisions.",
};

export default async function LockerHeistPage({
  searchParams,
}: {
  searchParams: Promise<{ duel?: string }>;
}) {
  const { duel } = await searchParams;
  return (
    <LockerHeistGame
      duelLabel={duel ? `⚔️ Duel Challenge: ${duel}` : null}
    />
  );
}
