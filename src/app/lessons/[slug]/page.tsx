import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { ArrowLeft, ArrowRight, Clock, PlayCircle } from "lucide-react";
import { getAllLessons, getLessonBySlug } from "@/features/lessons/loader";
import { mdxComponents } from "@/features/lessons/components/mdxComponents";
import { LessonSidebar } from "@/features/lessons/components/LessonSidebar";
import { LessonQuizCard } from "@/features/lessons/components/LessonQuizCard";
import {
  BookmarkButton,
  PersonalNotesBox,
} from "@/components/shared/BookmarkAndNotes";
import { Badge } from "@/components/ui/badge";

interface LessonPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getAllLessons().map((lesson) => ({ slug: lesson.slug }));
}

export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { slug } = await params;
  const lesson = getLessonBySlug(slug);
  if (!lesson) return { title: "Lesson Not Found" };
  return {
    title: lesson.title,
    description: lesson.description,
  };
}

export default async function LessonSlugPage({ params }: LessonPageProps) {
  const { slug } = await params;
  const lesson = getLessonBySlug(slug);
  if (!lesson) notFound();

  const allLessons = getAllLessons();
  const currentIdx = allLessons.findIndex((l) => l.slug === slug);
  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < allLessons.length - 1
      ? allLessons[currentIdx + 1]
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)_220px]">
        {/* Left: Chapter Sidebar */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <LessonSidebar
            lessons={allLessons}
            activeSlug={lesson.slug}
            activeTitle={lesson.title}
          />
        </div>

        {/* Center: MDX Lesson Article + Quiz + Prev/Next */}
        <article className="min-w-0">
          <div className="border-b border-border pb-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">{lesson.chapter}</Badge>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  {lesson.readingTimeMinutes} min read
                </span>
              </div>
              <BookmarkButton
                kind="lesson"
                slug={lesson.slug}
                title={lesson.title}
              />
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {lesson.title}
            </h1>
            <p className="mt-2 text-base text-muted-foreground">
              {lesson.description}
            </p>
          </div>

          <div className="mt-6">
            <MDXRemote
              source={lesson.content}
              components={mdxComponents}
              options={{ blockJS: false, blockDangerousJS: true }}
            />
          </div>

          <LessonQuizCard lessonSlug={lesson.slug} questions={lesson.quiz} />

          {/* Prev / Next Navigation */}
          <nav
            aria-label="Lesson pagination"
            className="mt-8 grid gap-4 border-t border-border pt-6 sm:grid-cols-2"
          >
            {prevLesson ? (
              <Link
                href={`/lessons/${prevLesson.slug}`}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-violet-500/40"
              >
                <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Previous Lesson
                  </div>
                  <div className="truncate text-sm font-semibold">
                    {prevLesson.title}
                  </div>
                </div>
              </Link>
            ) : (
              <div />
            )}

            {nextLesson && (
              <Link
                href={`/lessons/${nextLesson.slug}`}
                className="flex items-center justify-end gap-3 rounded-2xl border border-border bg-card p-4 text-right transition-colors hover:border-violet-500/40"
              >
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Next Lesson
                  </div>
                  <div className="truncate text-sm font-semibold">
                    {nextLesson.title}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            )}
          </nav>
        </article>

        {/* Right: On this page Outline + Notes + Visualizer Link */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {lesson.headings.length > 0 && (
            <div className="rounded-2xl border border-border bg-card/60 p-4">
              <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                On this page
              </div>
              <ul className="space-y-2 text-xs">
                {lesson.headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? "pl-3" : ""}>
                    <a
                      href={`#${h.id}`}
                      className="block text-muted-foreground transition-colors hover:text-cyan-400"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {lesson.relatedVisualizer && (
            <Link
              href={`/visualizers/${lesson.relatedVisualizer}`}
              className="flex items-center justify-between rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-xs font-semibold text-cyan-400 transition-colors hover:bg-cyan-500/15"
            >
              <span className="flex items-center gap-2">
                <PlayCircle className="h-4 w-4" />
                Open Related Visualizer
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}

          <PersonalNotesBox noteKey={`lesson:${lesson.slug}`} />
        </aside>
      </div>
    </div>
  );
}
