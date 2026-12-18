import type { Metadata } from "next";
import { ArcadeHubClient } from "@/features/arcade/ArcadeHubClient";

export const metadata: Metadata = {
  title: "DSA Arcade — Play Games, Discover Algorithms, Earn Real XP Rewards",
  description:
    "Play 1–3 minute algorithm mini-games starting with Treasure Halving, earn XP into your real-world Reward Vault, and master DSA intuitively.",
};

export default function ArcadePage() {
  return <ArcadeHubClient />;
}
