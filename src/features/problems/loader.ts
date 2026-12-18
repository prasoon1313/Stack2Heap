import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  ProblemSchema,
  RoadmapNodeSchema,
  type Problem,
  type RoadmapNode,
} from "./types";

const PROBLEMS_PATH = path.join(
  process.cwd(),
  "content",
  "problems",
  "problems.json"
);
const ROADMAP_PATH = path.join(
  process.cwd(),
  "content",
  "problems",
  "roadmap.json"
);

export function getAllProblems(): Problem[] {
  if (!fs.existsSync(PROBLEMS_PATH)) return [];
  const raw = JSON.parse(fs.readFileSync(PROBLEMS_PATH, "utf8"));
  return z.array(ProblemSchema).parse(raw);
}

export function getProblemBySlug(slug: string): Problem | null {
  return getAllProblems().find((p) => p.slug === slug) ?? null;
}

export function getRoadmapNodes(): RoadmapNode[] {
  if (!fs.existsSync(ROADMAP_PATH)) return [];
  const raw = JSON.parse(fs.readFileSync(ROADMAP_PATH, "utf8"));
  return z.array(RoadmapNodeSchema).parse(raw);
}
