"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { OtpChannel } from "@/lib/auth/otpSession";
import {
  useProgressStore,
  type ProgressSnapshot,
} from "@/lib/stores/progressStore";
import type { SupportedLanguage } from "@/features/problems/languages";

export type AvatarTheme =
  | "cyan-orbit"
  | "violet-pulse"
  | "emerald-matrix"
  | "amber-nova"
  | "crimson-node"
  | "gold-crown";

export interface UserProfile {
  id: string;
  channel: OtpChannel;
  displayName: string;
  handle: string;
  bio: string;
  collegeOrRole: string;
  targetGoal: string;
  dailyGoal: number;
  preferredLang: SupportedLanguage;
  avatarTheme: AvatarTheme;
  githubUrl: string;
  linkedinUrl: string;
  websiteUrl: string;
  joinedAt: string;
  verifiedAt: string;
  savedProgress?: ProgressSnapshot;
}

export interface AuthUserSession {
  id: string;
  channel: OtpChannel;
  verifiedAt: string;
}

interface AuthState {
  currentUser: AuthUserSession | null;
  profiles: Record<string, UserProfile>;
  loginWithOtpUser: (params: {
    id: string;
    channel: OtpChannel;
    name: string;
    verifiedAt?: string;
  }) => UserProfile;
  updateProfile: (patch: Partial<Omit<UserProfile, "id" | "channel">>) => void;
  saveCurrentProgressSnapshot: () => void;
  logout: () => void;
}

export const AVATAR_THEMES: {
  id: AvatarTheme;
  label: string;
  gradient: string;
  ring: string;
}[] = [
  {
    id: "cyan-orbit",
    label: "Cyan Orbit",
    gradient: "from-cyan-400 via-sky-500 to-blue-600",
    ring: "ring-cyan-400/60",
  },
  {
    id: "violet-pulse",
    label: "Violet Pulse",
    gradient: "from-violet-500 via-fuchsia-500 to-indigo-600",
    ring: "ring-violet-400/60",
  },
  {
    id: "emerald-matrix",
    label: "Emerald Matrix",
    gradient: "from-emerald-400 via-teal-500 to-cyan-600",
    ring: "ring-emerald-400/60",
  },
  {
    id: "amber-nova",
    label: "Amber Nova",
    gradient: "from-amber-400 via-orange-500 to-rose-500",
    ring: "ring-amber-400/60",
  },
  {
    id: "crimson-node",
    label: "Crimson Node",
    gradient: "from-rose-500 via-red-500 to-pink-600",
    ring: "ring-rose-400/60",
  },
  {
    id: "gold-crown",
    label: "Legend Gold",
    gradient: "from-yellow-300 via-amber-400 to-orange-500",
    ring: "ring-yellow-300/70",
  },
];

function sanitizeHandle(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20);
  return cleaned || "coder";
}

function captureProgressSnapshot(): ProgressSnapshot {
  const s = useProgressStore.getState();
  return {
    solvedProblems: s.solvedProblems,
    completedLessons: s.completedLessons,
    exploredVisualizers: s.exploredVisualizers,
    bookmarks: s.bookmarks,
    notes: s.notes,
    activityDates: s.activityDates,
    lastVisited: s.lastVisited,
    quizStats: s.quizStats,
  };
}

function mergeSnapshots(
  existing: ProgressSnapshot | undefined,
  guest: ProgressSnapshot
): ProgressSnapshot {
  if (!existing) return guest;
  const mergedActivity: Record<string, number> = { ...existing.activityDates };
  for (const [k, v] of Object.entries(guest.activityDates)) {
    mergedActivity[k] = Math.max(mergedActivity[k] ?? 0, v);
  }
  return {
    solvedProblems: { ...guest.solvedProblems, ...existing.solvedProblems },
    completedLessons: { ...guest.completedLessons, ...existing.completedLessons },
    exploredVisualizers: Array.from(
      new Set([...existing.exploredVisualizers, ...guest.exploredVisualizers])
    ),
    bookmarks:
      existing.bookmarks.length >= guest.bookmarks.length
        ? existing.bookmarks
        : guest.bookmarks,
    notes: { ...guest.notes, ...existing.notes },
    activityDates: mergedActivity,
    lastVisited: existing.lastVisited ?? guest.lastVisited,
    quizStats:
      existing.quizStats.attempted >= guest.quizStats.attempted
        ? existing.quizStats
        : guest.quizStats,
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      profiles: {},

      loginWithOtpUser: ({ id, channel, name, verifiedAt }) => {
        const now = verifiedAt ?? new Date().toISOString();
        const existing = get().profiles[id];
        const guestProgress = captureProgressSnapshot();
        const mergedProgress = mergeSnapshots(existing?.savedProgress, guestProgress);

        useProgressStore.getState().hydrateSnapshot(mergedProgress);
        useProgressStore.getState().logActivity();

        const nextProfile: UserProfile = existing
          ? {
              ...existing,
              verifiedAt: now,
              savedProgress: mergedProgress,
            }
          : {
              id,
              channel,
              displayName: name || "DSA Learner",
              handle: sanitizeHandle(
                channel === "email" ? id.split("@")[0] || name : `coder_${id.slice(-4)}`
              ),
              bio: "Building algorithmic intuition from Stack to Heap.",
              collegeOrRole: "BTech CSE",
              targetGoal: "Crack Placements & Top Interviews",
              dailyGoal: 2,
              preferredLang: "python",
              avatarTheme: "cyan-orbit",
              githubUrl: "",
              linkedinUrl: "",
              websiteUrl: "",
              joinedAt: now,
              verifiedAt: now,
              savedProgress: mergedProgress,
            };

        set((state) => ({
          currentUser: { id, channel, verifiedAt: now },
          profiles: {
            ...state.profiles,
            [id]: nextProfile,
          },
        }));

        return nextProfile;
      },

      updateProfile: (patch) =>
        set((state) => {
          const uid = state.currentUser?.id;
          if (!uid || !state.profiles[uid]) return state;
          const nextHandle =
            patch.handle !== undefined
              ? sanitizeHandle(patch.handle)
              : state.profiles[uid].handle;
          return {
            profiles: {
              ...state.profiles,
              [uid]: {
                ...state.profiles[uid],
                ...patch,
                handle: nextHandle,
              },
            },
          };
        }),

      saveCurrentProgressSnapshot: () =>
        set((state) => {
          const uid = state.currentUser?.id;
          if (!uid || !state.profiles[uid]) return state;
          return {
            profiles: {
              ...state.profiles,
              [uid]: {
                ...state.profiles[uid],
                savedProgress: captureProgressSnapshot(),
              },
            },
          };
        }),

      logout: () => {
        const uid = get().currentUser?.id;
        if (uid && get().profiles[uid]) {
          get().saveCurrentProgressSnapshot();
        }
        set({ currentUser: null });
      },
    }),
    {
      name: "stack2heap-auth-v1",
    }
  )
);
