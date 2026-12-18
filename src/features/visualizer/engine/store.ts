"use client";

import { create } from "zustand";
import type { Step } from "./types";

interface VisualizerPlayerState {
  steps: Step[];
  currentIndex: number;
  isPlaying: boolean;
  speedMultiplier: number;
  loadSteps: (steps: Step[], autoReset?: boolean) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  stepForward: () => void;
  stepBack: () => void;
  reset: () => void;
  skipToEnd: () => void;
  seekTo: (index: number) => void;
  setSpeed: (multiplier: number) => void;
}

export const useVisualizerStore = create<VisualizerPlayerState>((set, get) => ({
  steps: [],
  currentIndex: 0,
  isPlaying: false,
  speedMultiplier: 1,

  loadSteps: (steps, autoReset = true) =>
    set((state) => ({
      steps,
      currentIndex: autoReset
        ? 0
        : Math.min(state.currentIndex, Math.max(0, steps.length - 1)),
      isPlaying: false,
    })),

  play: () => {
    const { steps, currentIndex } = get();
    if (steps.length <= 1) return;
    if (currentIndex >= steps.length - 1) {
      set({ currentIndex: 0, isPlaying: true });
    } else {
      set({ isPlaying: true });
    }
  },

  pause: () => set({ isPlaying: false }),

  togglePlay: () => {
    if (get().isPlaying) {
      get().pause();
    } else {
      get().play();
    }
  },

  stepForward: () =>
    set((state) => ({
      isPlaying: false,
      currentIndex: Math.min(
        Math.max(0, state.steps.length - 1),
        state.currentIndex + 1
      ),
    })),

  stepBack: () =>
    set((state) => ({
      isPlaying: false,
      currentIndex: Math.max(0, state.currentIndex - 1),
    })),

  reset: () => set({ currentIndex: 0, isPlaying: false }),

  skipToEnd: () =>
    set((state) => ({
      isPlaying: false,
      currentIndex: Math.max(0, state.steps.length - 1),
    })),

  seekTo: (index) =>
    set((state) => ({
      isPlaying: false,
      currentIndex: Math.max(
        0,
        Math.min(Math.max(0, state.steps.length - 1), index)
      ),
    })),

  setSpeed: (speedMultiplier) => set({ speedMultiplier }),
}));
