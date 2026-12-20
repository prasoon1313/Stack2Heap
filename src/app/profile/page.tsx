import type { Metadata } from "next";
import { getAllLessons } from "@/features/lessons/loader";
import { getAllProblems, getRoadmapNodes } from "@/features/problems/loader";
import { ProfileClient } from "@/features/profile/ProfileClient";

export const metadata: Metadata = {
  title: "Profile — Streaks, Solved Questions & Badges | Stack2Heap",
  description:
    "View and customize your Stack2Heap developer profile, daily DSA streak, solved problems breakdown, badges, and language stats.",
};

export default function ProfilePage() {
  const problems = getAllProblems();
  const topics = getRoadmapNodes();
  const lessons = getAllLessons();

  return (
    <ProfileClient
      problems={problems}
      topics={topics}
      totalLessons={lessons.length}
    />
  );
}
