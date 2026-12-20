import type { MetadataRoute } from "next";
import { getAllLessons } from "@/features/lessons/loader";
import { getAllProblems, getRoadmapNodes } from "@/features/problems/loader";
import { ALL_VISUALIZER_CARDS } from "@/features/visualizer/algorithms/registry";
import { DSA_VIDEO_PLAYLIST } from "@/features/videos/episodes";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://stack2heap.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/arcade",
    "/arcade/window-catcher",
    "/arcade/twin-lasers",
    "/arcade/bracket-blaster",
    "/arcade/ticket-rush",
    "/arcade/treasure-halving",
    "/arcade/sort-duel",
    "/arcade/locker-heist",
    "/intro",
    "/why-dsa",
    "/videos",
    "/topics",
    "/visualizers",
    "/visualizers/compare",
    "/lessons",
    "/roadmap",
    "/problems",
    "/playground",
    "/quiz",
    "/dashboard",
    "/login",
    "/profile",
  ].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  const videoRoutes = DSA_VIDEO_PLAYLIST.map((ep) => ({
    url: `${BASE_URL}/videos/${ep.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const topicRoutes = getRoadmapNodes().map((t) => ({
    url: `${BASE_URL}/topics/${t.id}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const visualizerRoutes = ALL_VISUALIZER_CARDS.map((v) => ({
    url: `${BASE_URL}${v.href}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const lessonRoutes = getAllLessons().map((l) => ({
    url: `${BASE_URL}/lessons/${l.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const problemRoutes = getAllProblems().map((p) => ({
    url: `${BASE_URL}/problems/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [
    ...staticRoutes,
    ...videoRoutes,
    ...topicRoutes,
    ...visualizerRoutes,
    ...lessonRoutes,
    ...problemRoutes,
  ];
}
