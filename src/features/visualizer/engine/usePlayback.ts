"use client";

import * as React from "react";
import { useVisualizerStore } from "./store";

const BASE_INTERVAL_MS = 650;

/**
 * Runs the playback timer and binds keyboard shortcuts (Space, Left/Right arrows, R, End)
 * while ignoring inputs, textareas, and Monaco editor focus.
 */
export function useVisualizerPlayback() {
  const isPlaying = useVisualizerStore((s) => s.isPlaying);
  const currentIndex = useVisualizerStore((s) => s.currentIndex);
  const totalSteps = useVisualizerStore((s) => s.steps.length);
  const speedMultiplier = useVisualizerStore((s) => s.speedMultiplier);

  const pause = useVisualizerStore((s) => s.pause);
  const togglePlay = useVisualizerStore((s) => s.togglePlay);
  const stepForward = useVisualizerStore((s) => s.stepForward);
  const stepBack = useVisualizerStore((s) => s.stepBack);
  const reset = useVisualizerStore((s) => s.reset);
  const skipToEnd = useVisualizerStore((s) => s.skipToEnd);

  React.useEffect(() => {
    if (!isPlaying) return;
    if (currentIndex >= totalSteps - 1) {
      pause();
      return;
    }

    const delay = Math.max(80, Math.round(BASE_INTERVAL_MS / speedMultiplier));
    const timer = setTimeout(() => {
      useVisualizerStore.setState((state) => {
        const next = state.currentIndex + 1;
        if (next >= state.steps.length - 1) {
          return {
            currentIndex: Math.max(0, state.steps.length - 1),
            isPlaying: false,
          };
        }
        return { currentIndex: next };
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [isPlaying, currentIndex, totalSteps, speedMultiplier, pause]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        stepForward();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        stepBack();
      } else if (e.key.toLowerCase() === "r" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        reset();
      } else if (e.code === "End") {
        e.preventDefault();
        skipToEnd();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, stepForward, stepBack, reset, skipToEnd]);
}
