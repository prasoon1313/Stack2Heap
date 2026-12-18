import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import readingTime from "reading-time";
import type {
  LessonDocument,
  LessonHeading,
  LessonMeta,
  LessonQuizQuestion,
} from "./types";

const LESSONS_DIR = path.join(process.cwd(), "content", "lessons");

/**
 * Generates a deterministic anchor slug from a markdown heading string.
 */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[`*_~()[\]{}]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function extractHeadings(markdown: string): LessonHeading[] {
  const headings: LessonHeading[] = [];
  const lines = markdown.split("\n");
  let insideFence = false;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      insideFence = !insideFence;
      continue;
    }
    if (insideFence) continue;

    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (match) {
      const level = match[1].length as 2 | 3;
      const text = match[2].trim();
      headings.push({
        id: slugifyHeading(text),
        text,
        level,
      });
    }
  }
  return headings;
}

function fileNameToSlug(filename: string): string {
  return filename.replace(/^\d+-/, "").replace(/\.mdx$/, "");
}

export function getAllLessons(): LessonMeta[] {
  if (!fs.existsSync(LESSONS_DIR)) return [];
  const files = fs
    .readdirSync(LESSONS_DIR)
    .filter((file) => file.endsWith(".mdx"))
    .sort();

  const lessons = files.map((file) => {
    const raw = fs.readFileSync(path.join(LESSONS_DIR, file), "utf8");
    const { data, content } = matter(raw);
    const stats = readingTime(content);

    return {
      slug: fileNameToSlug(file),
      title: String(data.title ?? file),
      description: String(data.description ?? ""),
      chapter: String(data.chapter ?? "Foundations"),
      order: Number(data.order ?? 99),
      readingTimeMinutes: Math.max(1, Math.ceil(stats.minutes)),
      relatedVisualizer: data.relatedVisualizer
        ? String(data.relatedVisualizer)
        : undefined,
      relatedProblems: Array.isArray(data.relatedProblems)
        ? data.relatedProblems.map(String)
        : [],
      quiz: Array.isArray(data.quiz)
        ? (data.quiz as LessonQuizQuestion[])
        : [],
    } satisfies LessonMeta;
  });

  return lessons.sort((a, b) => a.order - b.order);
}

export function getLessonBySlug(slug: string): LessonDocument | null {
  if (!fs.existsSync(LESSONS_DIR)) return null;
  const files = fs
    .readdirSync(LESSONS_DIR)
    .filter((file) => file.endsWith(".mdx"));

  const matchedFile = files.find((f) => fileNameToSlug(f) === slug);
  if (!matchedFile) return null;

  const raw = fs.readFileSync(path.join(LESSONS_DIR, matchedFile), "utf8");
  const { data, content } = matter(raw);
  const stats = readingTime(content);

  return {
    slug,
    title: String(data.title ?? slug),
    description: String(data.description ?? ""),
    chapter: String(data.chapter ?? "Foundations"),
    order: Number(data.order ?? 99),
    readingTimeMinutes: Math.max(1, Math.ceil(stats.minutes)),
    relatedVisualizer: data.relatedVisualizer
      ? String(data.relatedVisualizer)
      : undefined,
    relatedProblems: Array.isArray(data.relatedProblems)
      ? data.relatedProblems.map(String)
      : [],
    quiz: Array.isArray(data.quiz)
      ? (data.quiz as LessonQuizQuestion[])
      : [],
    headings: extractHeadings(content),
    content,
  };
}
