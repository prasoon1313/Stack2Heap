"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import type { LessonMeta } from "../types";
import { useProgressStore } from "@/lib/stores/progressStore";
import { cn } from "@/lib/utils";

interface LessonSidebarProps {
  lessons: LessonMeta[];
  activeSlug: string;
  activeTitle: string;
}

export function LessonSidebar({
  lessons,
  activeSlug,
  activeTitle,
}: LessonSidebarProps) {
  const completedLessons = useProgressStore((s) => s.completedLessons);
  const recordVisit = useProgressStore((s) => s.recordVisit);

  React.useEffect(() => {
    recordVisit({
      kind: "lesson",
      slug: activeSlug,
      title: activeTitle,
      href: `/lessons/${activeSlug}`,
    });
  }, [activeSlug, activeTitle, recordVisit]);

  const chapters = React.useMemo(() => {
    const map = new Map<string, LessonMeta[]>();
    for (const lesson of lessons) {
      const group = map.get(lesson.chapter) ?? [];
      group.push(lesson);
      map.set(lesson.chapter, group);
    }
    return Array.from(map.entries());
  }, [lessons]);

  return (
    <aside
      aria-label="Lesson chapters"
      className="space-y-5 rounded-2xl border border-border bg-card/60 p-4"
    >
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Curriculum Chapters
      </div>

      {chapters.map(([chapter, items]) => (
        <div key={chapter} className="space-y-1.5">
          <div className="px-2 text-xs font-semibold text-foreground">
            {chapter}
          </div>
          <ul className="space-y-1">
            {items.map((item) => {
              const active = item.slug === activeSlug;
              const done = Boolean(completedLessons[item.slug]);
              return (
                <li key={item.slug}>
                  <Link
                    href={`/lessons/${item.slug}`}
                    className={cn(
                      "flex items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors",
                      active
                        ? "bg-violet-500/15 font-medium text-violet-300 ring-1 ring-violet-500/30"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <span className="leading-snug">{item.title}</span>
                    <span className="flex shrink-0 items-center gap-1 pt-0.5">
                      {done && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                      <span className="inline-flex items-center gap-0.5 font-mono text-[10px] opacity-75">
                        <Clock className="h-2.5 w-2.5" />
                        {item.readingTimeMinutes}m
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </aside>
  );
}
