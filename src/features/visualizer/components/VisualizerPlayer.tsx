"use client";

import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  StepBack,
  StepForward,
} from "lucide-react";
import { useVisualizerStore } from "../engine/store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 4];

export function VisualizerPlayer() {
  const steps = useVisualizerStore((s) => s.steps);
  const currentIndex = useVisualizerStore((s) => s.currentIndex);
  const isPlaying = useVisualizerStore((s) => s.isPlaying);
  const speedMultiplier = useVisualizerStore((s) => s.speedMultiplier);

  const togglePlay = useVisualizerStore((s) => s.togglePlay);
  const stepForward = useVisualizerStore((s) => s.stepForward);
  const stepBack = useVisualizerStore((s) => s.stepBack);
  const reset = useVisualizerStore((s) => s.reset);
  const skipToEnd = useVisualizerStore((s) => s.skipToEnd);
  const seekTo = useVisualizerStore((s) => s.seekTo);
  const setSpeed = useVisualizerStore((s) => s.setSpeed);

  const maxIndex = Math.max(0, steps.length - 1);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/90 p-4">
      {/* Scrubbable progress bar */}
      <div className="flex items-center gap-3">
        <span className="w-14 font-mono text-xs text-muted-foreground">
          {steps.length ? currentIndex + 1 : 0}/{steps.length}
        </span>
        <input
          type="range"
          min={0}
          max={maxIndex}
          value={currentIndex}
          disabled={steps.length <= 1}
          onChange={(e) => seekTo(Number(e.target.value))}
          aria-label="Scrub visualization timeline"
          className="h-2 flex-1 cursor-pointer accent-violet-500"
        />
      </div>

      {/* Transport + Speed */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={reset}
            disabled={currentIndex === 0}
            aria-label="Reset visualization (R)"
            title="Reset (R)"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => seekTo(0)}
            disabled={currentIndex === 0}
            aria-label="Jump to start"
            title="Jump to start"
          >
            <SkipBack className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={stepBack}
            disabled={currentIndex === 0}
            aria-label="Step back (Left arrow)"
            title="Step Back (←)"
          >
            <StepBack className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            size="default"
            onClick={togglePlay}
            disabled={steps.length <= 1}
            aria-label={isPlaying ? "Pause (Space)" : "Play (Space)"}
            title="Play / Pause (Space)"
            className="min-w-[100px]"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Play
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={stepForward}
            disabled={currentIndex >= maxIndex}
            aria-label="Step forward (Right arrow)"
            title="Step Forward (→)"
          >
            <StepForward className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={skipToEnd}
            disabled={currentIndex >= maxIndex}
            aria-label="Skip to end (End)"
            title="Skip to End (End)"
          >
            <SkipForward className="h-4 w-4" />
          </Button>
        </div>

        {/* Speed Controls */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Speed:</span>
          <div className="flex items-center rounded-xl border border-border bg-background/60 p-0.5">
            {SPEEDS.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setSpeed(spd)}
                className={cn(
                  "rounded-lg px-2 py-1 font-mono text-xs transition-colors",
                  speedMultiplier === spd
                    ? "bg-violet-500/20 font-semibold text-violet-400"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="text-[11px] text-muted-foreground">
        Shortcuts: <kbd className="rounded bg-muted px-1 font-mono">Space</kbd>{" "}
        play/pause • <kbd className="rounded bg-muted px-1 font-mono">←</kbd>{" "}
        <kbd className="rounded bg-muted px-1 font-mono">→</kbd> step •{" "}
        <kbd className="rounded bg-muted px-1 font-mono">R</kbd> reset
      </div>
    </div>
  );
}
