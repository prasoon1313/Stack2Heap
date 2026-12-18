import type { Metadata } from "next";
import { TicketRushGame } from "@/features/arcade/games/TicketRushGame";

export const metadata: Metadata = {
  title: "Ticket Rush — Zone 1 • DSA Arcade",
  description: "Serve guests at the front counter smoothly without letting the waiting line overflow.",
};

export default async function TicketRushPage({
  searchParams,
}: {
  searchParams: Promise<{ duel?: string }>;
}) {
  const { duel } = await searchParams;
  return (
    <TicketRushGame duelLabel={duel ? `⚔️ Duel Challenge: ${duel}` : null} />
  );
}
