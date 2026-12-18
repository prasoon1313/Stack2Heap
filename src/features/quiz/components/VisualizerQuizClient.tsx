"use client";

import * as React from "react";
import { RefreshCw, Sparkles, Trophy } from "lucide-react";
import { ARRAY_ALGORITHMS } from "@/features/visualizer/algorithms/registry";
import { collectSteps } from "@/features/visualizer/engine/runner";
import type { ArrayDataState } from "@/features/visualizer/engine/types";
import { ArraySvg } from "@/features/visualizer/components/ArraySvg";
import { QuizCard } from "@/components/shared/QuizCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useProgressStore } from "@/lib/stores/progressStore";

interface GeneratedQuestion {
  algoTitle: string;
  modeLabel: string;
  visualState: ArrayDataState;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUIZ_ALGOS = ["bubble-sort", "selection-sort", "insertion-sort"] as const;

function seededArray(seed: number, length = 6): number[] {
  let state = (seed + 1) * 1103515245 + 12345;
  const out: number[] = [];
  for (let i = 0; i < length; i++) {
    state = (state * 1664525 + 1013904223) >>> 0;
    out.push(12 + (state % 80));
  }
  return out;
}

function buildQuestion(roundSeed: number): GeneratedQuestion {
  const slug = QUIZ_ALGOS[roundSeed % QUIZ_ALGOS.length];
  const algo = ARRAY_ALGORITHMS[slug];
  const input = seededArray(roundSeed, 6);
  const steps = collectSteps(algo.generate(input));

  const passTwoIdx = steps.findIndex((s) => s.phaseTag === "pass-2");
  if (roundSeed % 2 === 1 && passTwoIdx > 0) {
    const targetValues = steps[passTwoIdx].dataState.items.map((x) => x.value);
    const correctStr = `[${targetValues.join(", ")}]`;

    const distractors = new Set<string>();
    const sorted = `[${[...input].sort((a, b) => a - b).join(", ")}]`;
    if (sorted !== correctStr) distractors.add(sorted);

    const swapNear = [...targetValues];
    [swapNear[0], swapNear[1]] = [swapNear[1], swapNear[0]];
    distractors.add(`[${swapNear.join(", ")}]`);

    const swapEnd = [...targetValues];
    [swapEnd[swapEnd.length - 1], swapEnd[swapEnd.length - 2]] = [
      swapEnd[swapEnd.length - 2],
      swapEnd[swapEnd.length - 1],
    ];
    distractors.add(`[${swapEnd.join(", ")}]`);

    const rev = `[${[...input].reverse().join(", ")}]`;
    distractors.add(rev);

    const options = [
      correctStr,
      ...Array.from(distractors)
        .filter((d) => d !== correctStr)
        .slice(0, 3),
    ];
    while (options.length < 4) {
      const rot = [
        ...targetValues.slice(options.length),
        ...targetValues.slice(0, options.length),
      ];
      options.push(`[${rot.join(", ")}]`);
    }

    const shift = roundSeed % options.length;
    const rotated = [...options.slice(shift), ...options.slice(0, shift)];

    return {
      algoTitle: algo.title,
      modeLabel: "Pass Prediction",
      visualState: steps[0].dataState,
      prompt: `Given the initial array [${input.join(", ")}] running ${algo.title}, what is the array state right after Pass 2 completes?`,
      options: rotated,
      correctIndex: rotated.indexOf(correctStr),
      explanation: steps[passTwoIdx].explanation,
    };
  }

  const compareIdx = Math.max(
    1,
    steps.findIndex(
      (s, idx) =>
        idx > 1 &&
        s.dataState.items.some((item) => item.state === "comparing")
    )
  );
  const current = steps[compareIdx];
  const next = steps[Math.min(compareIdx + 1, steps.length - 1)];

  const didSwap =
    next.complexityCounters.swaps > current.complexityCounters.swaps;
  const nextArr = `[${next.dataState.items.map((x) => x.value).join(", ")}]`;

  const correctOption = didSwap
    ? `Swap the highlighted elements -> ${nextArr}`
    : `Keep order (no swap) and advance -> ${nextArr}`;

  const altSwap = [...current.dataState.items.map((x) => x.value)];
  const [aIdx, bIdx] = current.activeIndices ?? [0, 1];
  if (aIdx !== undefined && bIdx !== undefined) {
    [altSwap[aIdx], altSwap[bIdx]] = [altSwap[bIdx], altSwap[aIdx]];
  }
  const wrongAction = didSwap
    ? `Keep order (no swap) -> [${current.dataState.items.map((x) => x.value).join(", ")}]`
    : `Swap the highlighted elements -> [${altSwap.join(", ")}]`;

  const options = [
    correctOption,
    wrongAction,
    "Terminate early because the entire array is sorted",
    "Reset all comparisons back to index 0",
  ];
  const shift = roundSeed % options.length;
  const rotated = [...options.slice(shift), ...options.slice(0, shift)];

  return {
    algoTitle: algo.title,
    modeLabel: "Next Step Prediction",
    visualState: current.dataState,
    prompt: `${algo.title}: ${current.explanation} What happens on the very next step?`,
    options: rotated,
    correctIndex: rotated.indexOf(correctOption),
    explanation: next.explanation,
  };
}

export function VisualizerQuizClient() {
  const [round, setRound] = React.useState(0);
  const [question, setQuestion] = React.useState<GeneratedQuestion>(() =>
    buildQuestion(0)
  );
  const [selectedIndex, setSelectedIndex] = React.useState<number | null>(null);

  const quizStats = useProgressStore((s) => s.quizStats);
  const recordQuizAttempt = useProgressStore((s) => s.recordQuizAttempt);

  const handleSelect = (idx: number) => {
    if (selectedIndex !== null) return;
    setSelectedIndex(idx);
    recordQuizAttempt(idx === question.correctIndex);
  };

  const handleNextChallenge = () => {
    const nextRound = round + 1;
    setRound(nextRound);
    setQuestion(buildQuestion(nextRound));
    setSelectedIndex(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">{question.algoTitle}</Badge>
          <Badge variant="cyan">{question.modeLabel}</Badge>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <Trophy className="h-3.5 w-3.5" />
            Score: {quizStats.correct}/{quizStats.attempted}
          </span>
          <span className="flex items-center gap-1.5 text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            Streak: {quizStats.streak}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <ArraySvg dataState={question.visualState} />
      </div>

      <QuizCard
        prompt={question.prompt}
        options={question.options}
        correctIndex={question.correctIndex}
        selectedIndex={selectedIndex}
        explanation={question.explanation}
        onSelect={handleSelect}
      />

      <div className="flex justify-end">
        <Button type="button" onClick={handleNextChallenge}>
          <RefreshCw className="h-4 w-4" />
          Next Challenge
        </Button>
      </div>
    </div>
  );
}
