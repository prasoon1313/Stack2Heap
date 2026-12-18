import type { Metadata } from "next";
import { TreasureHalvingGame } from "@/features/arcade/TreasureHalvingGame";

export const metadata: Metadata = {
  title: "Treasure Halving — DSA Arcade",
  description:
    "Hunt hidden treasure chests before your torch burns out! Discover why sorting and halving crush brute force.",
};

export default async function TreasureHalvingPage({
  searchParams,
}: {
  searchParams: Promise<{ daily?: string }>;
}) {
  const { daily } = await searchParams;
  return <TreasureHalvingGame startDaily={daily === "1"} />;
}
