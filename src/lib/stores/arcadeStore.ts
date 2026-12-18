"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ClaimedReward {
  rewardId: string;
  name: string;
  costXp: number;
  claimCode: string;
  claimedAt: string;
}

interface ArcadeState {
  xp: number;
  lifetimeXp: number;
  streakDays: number;
  lastPlayedDate: string | null;
  dailyCompletedDate: string | null;
  bestMovesByLevel: Record<string, number>;
  starsByLevel: Record<string, number>; // e.g. "window-catcher:easy" -> 1..3
  bestCombos: Record<string, number>;
  completedLevels: string[];
  claimedRewards: ClaimedReward[];
  soundOn: boolean;
  setSoundOn: (on: boolean) => void;
  recordLevelWin: (params: {
    levelKey: string;
    movesUsed: number;
    xpEarned: number;
    stars?: number;
    combo?: number;
    isDaily?: boolean;
  }) => { newXpTotal: number; welcomeStreakNote: string };
  claimRealReward: (params: {
    rewardId: string;
    name: string;
    costXp: number;
  }) => ClaimedReward | null;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayIso(): string {
  return new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
}

export const useArcadeStore = create<ArcadeState>()(
  persist(
    (set, get) => ({
      xp: 150,
      lifetimeXp: 150,
      streakDays: 1,
      lastPlayedDate: null,
      dailyCompletedDate: null,
      bestMovesByLevel: {},
      starsByLevel: {},
      bestCombos: {},
      completedLevels: [],
      claimedRewards: [],
      soundOn: true,

      setSoundOn: (on) => set({ soundOn: on }),

      recordLevelWin: ({
        levelKey,
        movesUsed,
        xpEarned,
        stars = 3,
        combo = 1,
        isDaily,
      }) => {
        const state = get();
        const today = getTodayIso();
        const yesterday = getYesterdayIso();

        let nextStreak = state.streakDays;
        let welcomeStreakNote = "Streak active!";

        if (state.lastPlayedDate === today) {
          nextStreak = Math.max(1, state.streakDays);
        } else if (state.lastPlayedDate === yesterday) {
          nextStreak = state.streakDays + 1;
          welcomeStreakNote = `${nextStreak}-day streak!`;
        } else if (state.lastPlayedDate) {
          nextStreak = Math.max(1, state.streakDays);
          welcomeStreakNote = "Forgiving shield kept your streak safe!";
        } else {
          nextStreak = 1;
          welcomeStreakNote = "Day 1 started!";
        }

        const prevBest = state.bestMovesByLevel[levelKey];
        const nextBest =
          prevBest === undefined ? movesUsed : Math.min(prevBest, movesUsed);

        const prevStars = state.starsByLevel[levelKey] ?? 0;
        const nextStars = Math.max(prevStars, Math.min(3, Math.max(1, stars)));

        const gamePrefix = levelKey.split(":")[0];
        const prevCombo = state.bestCombos[gamePrefix] ?? 1;
        const nextCombo = Math.max(prevCombo, combo);

        const nextCompleted = state.completedLevels.includes(levelKey)
          ? state.completedLevels
          : [...state.completedLevels, levelKey];

        const nextXp = state.xp + xpEarned;

        set({
          xp: nextXp,
          lifetimeXp: state.lifetimeXp + xpEarned,
          streakDays: nextStreak,
          lastPlayedDate: today,
          dailyCompletedDate: isDaily ? today : state.dailyCompletedDate,
          bestMovesByLevel: {
            ...state.bestMovesByLevel,
            [levelKey]: nextBest,
          },
          starsByLevel: {
            ...state.starsByLevel,
            [levelKey]: nextStars,
          },
          bestCombos: {
            ...state.bestCombos,
            [gamePrefix]: nextCombo,
          },
          completedLevels: nextCompleted,
        });

        return { newXpTotal: nextXp, welcomeStreakNote };
      },

      claimRealReward: ({ rewardId, name, costXp }) => {
        const state = get();
        if (state.xp < costXp) return null;

        const code = `S2H-${rewardId.slice(0, 4).toUpperCase()}-${Math.random()
          .toString(36)
          .slice(2, 7)
          .toUpperCase()}`;

        const entry: ClaimedReward = {
          rewardId,
          name,
          costXp,
          claimCode: code,
          claimedAt: new Date().toISOString(),
        };

        set({
          xp: state.xp - costXp,
          claimedRewards: [entry, ...state.claimedRewards],
        });

        return entry;
      },
    }),
    { name: "stack2heap-arcade-v1" }
  )
);
