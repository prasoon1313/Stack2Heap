"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getLocalDateKey } from "@/lib/utils";
import type { SupportedLanguage } from "@/features/problems/languages";

export type { SupportedLanguage };
export type ContentKind = "lesson" | "problem" | "visualizer";

export interface BookmarkItem {
  kind: ContentKind;
  slug: string;
  title: string;
  createdAt: string;
}

export interface LastVisitedItem {
  kind: ContentKind;
  slug: string;
  title: string;
  href: string;
  visitedAt: string;
}

export interface ProgressSnapshot {
  solvedProblems: Record<string, { solvedAt: string; language: SupportedLanguage }>;
  completedLessons: Record<string, { completedAt: string; quizScore?: number }>;
  exploredVisualizers: string[];
  bookmarks: BookmarkItem[];
  notes: Record<string, string>;
  activityDates: Record<string, number>;
  lastVisited: LastVisitedItem | null;
  quizStats: {
    attempted: number;
    correct: number;
    streak: number;
    bestStreak: number;
  };
}

/**
 * Adapter seam so guest localStorage state can optionally sync to Supabase later.
 */
export interface ProgressSyncAdapter {
  loadRemote(): Promise<Partial<ProgressSnapshot> | null>;
  saveRemote(snapshot: ProgressSnapshot): Promise<void>;
}

interface ProgressActions {
  toggleProblemSolved: (problemId: string, language?: SupportedLanguage) => void;
  markProblemSolved: (problemId: string, language: SupportedLanguage) => void;
  markLessonCompleted: (slug: string, quizScore?: number) => void;
  markVisualizerExplored: (slug: string) => void;
  toggleBookmark: (item: Omit<BookmarkItem, "createdAt">) => void;
  saveNote: (key: string, content: string) => void;
  recordVisit: (item: Omit<LastVisitedItem, "visitedAt">) => void;
  recordQuizAttempt: (isCorrect: boolean) => void;
  logActivity: () => void;
  hydrateSnapshot: (snapshot: Partial<ProgressSnapshot>) => void;
  resetProgress: () => void;
}

export type ProgressStore = ProgressSnapshot & ProgressActions;

const INITIAL_SNAPSHOT: ProgressSnapshot = {
  solvedProblems: {},
  completedLessons: {},
  exploredVisualizers: [],
  bookmarks: [],
  notes: {},
  activityDates: {},
  lastVisited: null,
  quizStats: {
    attempted: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
  },
};

function bumpToday(activityDates: Record<string, number>): Record<string, number> {
  const key = getLocalDateKey();
  return {
    ...activityDates,
    [key]: (activityDates[key] ?? 0) + 1,
  };
}

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set) => ({
      ...INITIAL_SNAPSHOT,

      toggleProblemSolved: (problemId, language = "python") =>
        set((state) => {
          const next = { ...state.solvedProblems };
          if (next[problemId]) {
            delete next[problemId];
            return { solvedProblems: next };
          }
          next[problemId] = { solvedAt: new Date().toISOString(), language };
          return {
            solvedProblems: next,
            activityDates: bumpToday(state.activityDates),
          };
        }),

      markProblemSolved: (problemId, language) =>
        set((state) => ({
          solvedProblems: {
            ...state.solvedProblems,
            [problemId]: { solvedAt: new Date().toISOString(), language },
          },
          activityDates: bumpToday(state.activityDates),
        })),

      markLessonCompleted: (slug, quizScore) =>
        set((state) => ({
          completedLessons: {
            ...state.completedLessons,
            [slug]: { completedAt: new Date().toISOString(), quizScore },
          },
          activityDates: bumpToday(state.activityDates),
        })),

      markVisualizerExplored: (slug) =>
        set((state) => {
          if (state.exploredVisualizers.includes(slug)) return state;
          return {
            exploredVisualizers: [...state.exploredVisualizers, slug],
            activityDates: bumpToday(state.activityDates),
          };
        }),

      toggleBookmark: (item) =>
        set((state) => {
          const exists = state.bookmarks.some(
            (b) => b.kind === item.kind && b.slug === item.slug
          );
          const bookmarks = exists
            ? state.bookmarks.filter(
                (b) => !(b.kind === item.kind && b.slug === item.slug)
              )
            : [
                { ...item, createdAt: new Date().toISOString() },
                ...state.bookmarks,
              ];
          return { bookmarks };
        }),

      saveNote: (key, content) =>
        set((state) => ({
          notes: {
            ...state.notes,
            [key]: content,
          },
        })),

      recordVisit: (item) =>
        set(() => ({
          lastVisited: {
            ...item,
            visitedAt: new Date().toISOString(),
          },
        })),

      recordQuizAttempt: (isCorrect) =>
        set((state) => {
          const nextStreak = isCorrect ? state.quizStats.streak + 1 : 0;
          return {
            quizStats: {
              attempted: state.quizStats.attempted + 1,
              correct: state.quizStats.correct + (isCorrect ? 1 : 0),
              streak: nextStreak,
              bestStreak: Math.max(state.quizStats.bestStreak, nextStreak),
            },
            activityDates: bumpToday(state.activityDates),
          };
        }),

      logActivity: () =>
        set((state) => ({
          activityDates: bumpToday(state.activityDates),
        })),

      hydrateSnapshot: (snapshot) =>
        set((state) => ({
          solvedProblems: {
            ...state.solvedProblems,
            ...(snapshot.solvedProblems ?? {}),
          },
          completedLessons: {
            ...state.completedLessons,
            ...(snapshot.completedLessons ?? {}),
          },
          exploredVisualizers: Array.from(
            new Set([
              ...state.exploredVisualizers,
              ...(snapshot.exploredVisualizers ?? []),
            ])
          ),
          bookmarks:
            snapshot.bookmarks && snapshot.bookmarks.length > 0
              ? snapshot.bookmarks
              : state.bookmarks,
          notes: {
            ...state.notes,
            ...(snapshot.notes ?? {}),
          },
          activityDates: {
            ...state.activityDates,
            ...(snapshot.activityDates ?? {}),
          },
          lastVisited: snapshot.lastVisited ?? state.lastVisited,
          quizStats: snapshot.quizStats ?? state.quizStats,
        })),

      resetProgress: () => set(() => ({ ...INITIAL_SNAPSHOT })),
    }),
    {
      name: "stack2heap-progress-v1",
    }
  )
);
