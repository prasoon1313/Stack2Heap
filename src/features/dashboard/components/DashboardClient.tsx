"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Flame,
  PlayCircle,
  Sparkles,
  StickyNote,
  Trash2,
} from "lucide-react";
import type { Problem, RoadmapNode } from "@/features/problems/types";
import { useAuthStore } from "@/lib/stores/authStore";
import { useProgressStore } from "@/lib/stores/progressStore";
import { getLocalDateKey, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { CourseCard } from "@/components/shared/CourseCard";
import { DashboardVerificationCard } from "./DashboardVerificationCard";

interface DashboardClientProps {
  problems: Problem[];
  topics: RoadmapNode[];
  totalLessons: number;
  totalVisualizers: number;
}

function buildRecentDays(days = 84): { key: string; label: string }[] {
  const result: { key: string; label: string }[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    result.push({
      key: getLocalDateKey(d),
      label: d.toDateString(),
    });
  }
  return result;
}

function computeCurrentStreak(activityDates: Record<string, number>): number {
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const key = getLocalDateKey(cursor);
    if ((activityDates[key] ?? 0) > 0) {
      streak++;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function DashboardClient({
  problems,
  topics,
  totalLessons,
  totalVisualizers,
}: DashboardClientProps) {
  const currentUser = useAuthStore((s) => s.currentUser);
  const profiles = useAuthStore((s) => s.profiles);
  const activeProfile = currentUser ? profiles[currentUser.id] : null;
  const solvedProblems = useProgressStore((s) => s.solvedProblems);
  const completedLessons = useProgressStore((s) => s.completedLessons);
  const exploredVisualizers = useProgressStore((s) => s.exploredVisualizers);
  const bookmarks = useProgressStore((s) => s.bookmarks);
  const notes = useProgressStore((s) => s.notes);
  const activityDates = useProgressStore((s) => s.activityDates);
  const lastVisited = useProgressStore((s) => s.lastVisited);
  const quizStats = useProgressStore((s) => s.quizStats);
  const toggleBookmark = useProgressStore((s) => s.toggleBookmark);
  const saveNote = useProgressStore((s) => s.saveNote);

  const solvedCount = Object.keys(solvedProblems).length;
  const lessonsCount = Object.keys(completedLessons).length;
  const visCount = exploredVisualizers.length;
  const activeStreak = React.useMemo(
    () => computeCurrentStreak(activityDates),
    [activityDates]
  );

  const recentDays = React.useMemo(() => buildRecentDays(84), []);
  const noteEntries = Object.entries(notes).filter(([, v]) => v.trim().length > 0);

  return (
    <div className="space-y-8">
      <DashboardVerificationCard />

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
              Problems Solved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-3xl font-bold text-foreground">
              {solvedCount}
              <span className="text-base text-muted-foreground">
                /{problems.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Pattern-based roadmap challenges
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
              Active Streak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 font-mono text-3xl font-bold text-amber-400">
              <Flame className="h-6 w-6" />
              {activeStreak}d
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Consecutive active learning days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
              Lessons & Visualizers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-3xl font-bold text-cyan-400">
              {lessonsCount + visCount}
              <span className="text-base text-muted-foreground">
                /{totalLessons + totalVisualizers}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {lessonsCount} lessons • {visCount} visualizers explored
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
              Quiz Accuracy
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-3xl font-bold text-violet-400">
              {quizStats.attempted
                ? `${Math.round((quizStats.correct / quizStats.attempted) * 100)}%`
                : "—"}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {quizStats.correct}/{quizStats.attempted} correct • Best streak{" "}
              {quizStats.bestStreak}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Continue Where You Left Off + Streak Calendar */}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between">
              <Badge variant="cyan">Resume Learning</Badge>
              {activeProfile ? (
                <Link href="/profile">
                  <Badge variant="success">@{activeProfile.handle}</Badge>
                </Link>
              ) : (
                <Link href="/login">
                  <Badge variant="secondary">Guest • Sign In OTP →</Badge>
                </Link>
              )}
            </div>
            <CardTitle className="mt-2">Continue Where You Left Off</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {lastVisited ? (
              <div className="rounded-xl border border-border bg-muted/40 p-4">
                <div className="text-[11px] font-mono uppercase text-cyan-400">
                  {lastVisited.kind}
                </div>
                <div className="mt-1 text-base font-semibold">
                  {lastVisited.title}
                </div>
                <Link
                  href={lastVisited.href}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 hover:text-cyan-400"
                >
                  Jump back in
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Open any visualizer, lesson, or problem to track your most
                recent activity automatically.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Link href="/visualizers/memory-visualizer">
                <Button variant="secondary" className="w-full" size="sm">
                  <PlayCircle className="h-3.5 w-3.5 text-cyan-400" />
                  Memory Lab
                </Button>
              </Link>
              <Link href="/quiz">
                <Button variant="secondary" className="w-full" size="sm">
                  <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                  Quiz Mode
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* 12-Week Streak Calendar */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              12-Week Activity Calendar
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div
              className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto pb-1"
              role="img"
              aria-label="84-day learning activity heatmap"
            >
              {recentDays.map((day) => {
                const count = activityDates[day.key] ?? 0;
                return (
                  <div
                    key={day.key}
                    title={`${day.label}: ${count} actions`}
                    className={cn(
                      "h-4 w-4 rounded-sm border border-border/50 transition-colors",
                      count === 0 && "bg-muted/50",
                      count === 1 && "bg-violet-500/35 border-violet-500/40",
                      count >= 2 &&
                        count <= 3 &&
                        "bg-violet-500/65 border-violet-400/60",
                      count >= 4 && "bg-cyan-400 border-cyan-300"
                    )}
                  />
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Last 84 days (localStorage)</span>
              <span>More activity → brighter cyan</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Topic Mastery Bars + Course Progress */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Topic Mastery</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {topics.map((topic) => {
              const topicProbs = problems.filter((p) =>
                p.topics.includes(topic.id)
              );
              const done = topicProbs.filter((p) =>
                Boolean(solvedProblems[p.id])
              ).length;
              return (
                <ProgressBar
                  key={topic.id}
                  value={done}
                  max={topicProbs.length}
                  label={`${topic.title} (${done}/${topicProbs.length})`}
                  showPercentage
                />
              );
            })}
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <CourseCard
            title="Visual Lessons Track"
            description="Read Big-O, Pointers, Arrays in Memory, and Linked Lists with checkpoint quizzes."
            category="Curriculum"
            badge="MDX"
            completedCount={lessonsCount}
            totalCount={totalLessons}
            href="/lessons"
            ctaLabel="Browse Lessons"
          />
          <CourseCard
            title="Visualizer Explorations"
            description="Hands-on play across Sorting, Linear, Trees, Graphs, and C Stack/Heap Memory."
            category="Playgrounds"
            badge="Phases A–E"
            completedCount={visCount}
            totalCount={totalVisualizers}
            href="/visualizers"
            ctaLabel="Explore Visualizers"
          />
        </div>
      </div>

      {/* Bookmarks & Personal Notes */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bookmark className="h-4 w-4 text-amber-400" />
              Bookmarks ({bookmarks.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {bookmarks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Bookmark lessons or problems to pin them here for quick review.
              </p>
            ) : (
              <ul className="space-y-2">
                {bookmarks.map((b) => {
                  const href =
                    b.kind === "lesson"
                      ? `/lessons/${b.slug}`
                      : b.kind === "problem"
                      ? `/problems/${b.slug}`
                      : `/visualizers/${b.slug}`;
                  return (
                    <li
                      key={`${b.kind}-${b.slug}`}
                      className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 text-sm"
                    >
                      <Link
                        href={href}
                        className="flex items-center gap-2 font-medium hover:text-cyan-400"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-violet-400" />
                        <span>{b.title}</span>
                        <Badge variant="secondary">{b.kind}</Badge>
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(b)}
                        aria-label={`Remove bookmark ${b.title}`}
                        className="rounded-lg p-1 text-muted-foreground hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <StickyNote className="h-4 w-4 text-cyan-400" />
              Personal Notes ({noteEntries.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {noteEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Add personal notes inside any lesson or problem workspace—they
                will appear here automatically.
              </p>
            ) : (
              <div className="space-y-3">
                {noteEntries.map(([key, text]) => (
                  <div
                    key={key}
                    className="rounded-xl border border-border bg-muted/30 p-3 text-xs"
                  >
                    <div className="mb-1 flex items-center justify-between font-mono text-[11px] text-cyan-400">
                      <span>{key}</span>
                      <button
                        type="button"
                        onClick={() => saveNote(key, "")}
                        className="text-muted-foreground hover:text-rose-400"
                        aria-label={`Clear note ${key}`}
                      >
                        Clear
                      </button>
                    </div>
                    <p className="whitespace-pre-wrap text-foreground">{text}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
