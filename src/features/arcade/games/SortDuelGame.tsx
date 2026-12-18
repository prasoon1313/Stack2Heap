"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  SharedGameShell,
  type GameDifficulty,
  type PostWinRevealData,
} from "../engine/SharedGameShell";
import { useArcadeStore } from "@/lib/stores/arcadeStore";
import {
  playChestFanfare,
  playChestMiss,
  playComboPop,
  playSliceSpark,
  playTorchOut,
} from "../sound";
import { cn } from "@/lib/utils";

type DuelPhase = "pivot-pick" | "partition" | "merge";

interface CardItem {
  id: string;
  val: number;
}

interface DiffCfg {
  label: string;
  hasPartition: boolean;
  deck: number[];
  rivalStepMs: number;
  baseXp: number;
}

const CONFIGS: Record<GameDifficulty, DiffCfg> = {
  easy: {
    label: "Speed Merge Duel (12 cards)",
    hasPartition: false,
    deck: [42, 11, 29, 7, 54, 18, 63, 25, 49, 8, 36, 15],
    rivalStepMs: 920,
    baseXp: 190,
  },
  medium: {
    label: "Pivot Split + Merge (14 cards)",
    hasPartition: true,
    deck: [58, 14, 41, 72, 23, 9, 64, 35, 19, 81, 47, 28, 53, 12],
    rivalStepMs: 820,
    baseXp: 290,
  },
  hard: {
    label: "Turbo Quick-Merge Arena (18 cards)",
    hasPartition: true,
    deck: [77, 16, 52, 91, 34, 8, 68, 44, 21, 85, 39, 13, 61, 27, 95, 48, 31, 5],
    rivalStepMs: 700,
    baseXp: 420,
  },
};

function makeCards(nums: number[]): CardItem[] {
  return nums.map((val, idx) => ({ id: `card-${idx}-${val}`, val }));
}

function buildInitialState(diff: GameDifficulty) {
  const cfg = CONFIGS[diff];
  const all = makeCards(cfg.deck);

  if (!cfg.hasPartition) {
    const mid = Math.floor(all.length / 2);
    const leftHand = [...all.slice(0, mid)].sort((a, b) => a.val - b.val);
    const rightHand = [...all.length ? all.slice(mid) : []].sort(
      (a, b) => a.val - b.val
    );
    return {
      phase: "merge" as DuelPhase,
      unsorted: [] as CardItem[],
      pivot: null as CardItem | null,
      leftPile: leftHand,
      rightPile: rightHand,
      merged: [] as CardItem[],
      pivotChoices: [] as CardItem[],
      pivotQuality: "Optimal",
    };
  }

  // Pick 3 candidate cards for pivot selection (user chooses the most balanced middle one!)
  const sortedVals = [...all].sort((a, b) => a.val - b.val);
  const lowCand = sortedVals[1];
  const midCand = sortedVals[Math.floor(sortedVals.length / 2)];
  const highCand = sortedVals[sortedVals.length - 2];

  return {
    phase: "pivot-pick" as DuelPhase,
    unsorted: all,
    pivot: null as CardItem | null,
    leftPile: [] as CardItem[],
    rightPile: [] as CardItem[],
    merged: [] as CardItem[],
    pivotChoices: [lowCand, midCand, highCand].sort((a, b) => a.val - b.val),
    pivotQuality: "Pending",
  };
}

export function SortDuelGame({ duelLabel }: { duelLabel?: string | null }) {
  const soundOn = useArcadeStore((s) => s.soundOn);
  const recordLevelWin = useArcadeStore((s) => s.recordLevelWin);

  const [difficulty, setDifficulty] = React.useState<GameDifficulty>("easy");
  const [phase, setPhase] = React.useState<DuelPhase>(() =>
    buildInitialState("easy").phase
  );
  const [unsorted, setUnsorted] = React.useState<CardItem[]>(
    () => buildInitialState("easy").unsorted
  );
  const [pivotChoices, setPivotChoices] = React.useState<CardItem[]>(
    () => buildInitialState("easy").pivotChoices
  );
  const [pivot, setPivot] = React.useState<CardItem | null>(null);
  const [leftPile, setLeftPile] = React.useState<CardItem[]>(
    () => buildInitialState("easy").leftPile
  );
  const [rightPile, setRightPile] = React.useState<CardItem[]>(
    () => buildInitialState("easy").rightPile
  );
  const [merged, setMerged] = React.useState<CardItem[]>([]);
  const [pivotQuality, setPivotQuality] = React.useState<string>("Direct Merge");

  const [moves, setMoves] = React.useState(0);
  const [mistakes, setMistakes] = React.useState(0);
  const [score, setScore] = React.useState(0);
  const [combo, setCombo] = React.useState(1);
  const [maxCombo, setMaxCombo] = React.useState(1);
  const [rivalPct, setRivalPct] = React.useState(0);
  const [feedback, setFeedback] = React.useState<string>(
    "Tap the SMALLER front card from Left or Right to merge faster than SlowBot!"
  );
  const [wonData, setWonData] = React.useState<PostWinRevealData | null>(null);
  const [lostReason, setLostReason] = React.useState<string | null>(null);

  const cfg = CONFIGS[difficulty];
  const wonRef = React.useRef(false);
  const lostRef = React.useRef(false);

  const resetGame = React.useCallback((nextDiff: GameDifficulty) => {
    const init = buildInitialState(nextDiff);
    wonRef.current = false;
    lostRef.current = false;
    setDifficulty(nextDiff);
    setPhase(init.phase);
    setUnsorted(init.unsorted);
    setPivotChoices(init.pivotChoices);
    setPivot(null);
    setLeftPile(init.leftPile);
    setRightPile(init.rightPile);
    setMerged([]);
    setPivotQuality(nextDiff === "easy" ? "Sorted Hands" : "Pending");
    setMoves(0);
    setMistakes(0);
    setScore(0);
    setCombo(1);
    setMaxCombo(1);
    setRivalPct(0);
    setWonData(null);
    setLostReason(null);
    setFeedback(
      init.phase === "merge"
        ? "Tap whichever front card is SMALLER (Left or Right) to merge in 1 fast pass!"
        : "Pick the middle-value Pivot card so both split piles stay balanced!"
    );
  }, []);

  // Rival O(n^2) SlowBot progress bar
  React.useEffect(() => {
    if (wonData || lostReason) return;
    const totalRivalTicks = cfg.deck.length * 2.2;
    const timer = setInterval(() => {
      if (wonRef.current || lostRef.current) return;
      setRivalPct((prev) => {
        const next = Math.min(100, prev + 100 / totalRivalTicks);
        if (next >= 100) {
          lostRef.current = true;
          playTorchOut(soundOn);
          setLostReason(
            "SlowBot finished its clunky O(n²) adjacent swaps before your deck merged! Keep combos unbroken and pick smaller front cards quickly."
          );
        }
        return next;
      });
    }, cfg.rivalStepMs);
    return () => clearInterval(timer);
  }, [cfg.deck.length, cfg.rivalStepMs, lostReason, soundOn, wonData]);

  const triggerWin = React.useCallback(
    (
      finalScore: number,
      totalMoves: number,
      totalMistakes: number,
      peakCombo: number,
      finalRivalPct: number,
      pivNote: string
    ) => {
      if (wonRef.current || lostRef.current) return;
      wonRef.current = true;
      playChestFanfare(soundOn);
      const stars: 1 | 2 | 3 =
        totalMistakes === 0 && finalRivalPct < 75
          ? 3
          : totalMistakes <= 2
          ? 2
          : 1;
      const xpEarned = cfg.baseXp + stars * 40 + peakCombo * 12;

      const { welcomeStreakNote } = recordLevelWin({
        levelKey: `sort-duel:${difficulty}`,
        movesUsed: totalMoves,
        xpEarned,
        stars,
        combo: peakCombo,
      });

      setWonData({
        stars,
        xpEarned,
        streakNote: `${welcomeStreakNote} (${Math.round(finalRivalPct)}% rival pace)`,
        conceptName: cfg.hasPartition
          ? "Quick Sort Partition + Merge Sort"
          : "Merge Sort (Two-Way Merge)",
        whyItWorked: cfg.hasPartition
          ? "Picking a near-median pivot split one messy deck into two smaller halves in O(n). Sorting smaller halves then zipping them together beats SlowBot's O(n²) swaps!"
          : "Because both Left and Right hands were already sorted, the global smallest card ALWAYS sat at the very front of one hand—merging in O(n) single comparisons!",
        replaySummary: [
          `Deck Size: ${cfg.deck.length} cards • Rival at ${Math.round(finalRivalPct)}%`,
          `Pivot Strategy: ${pivNote}`,
          `Total Smart Decisions: ${totalMoves} (${totalMistakes} mistakes, max x${peakCombo})`,
        ],
        codeSnippets: {
          python: `def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    res, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            res.append(left[i]); i += 1
        else:
            res.append(right[j]); j += 1
    return res + left[i:] + right[j:]`,
          javascript: `function quickPartition(arr, low, high) {
  const pivot = arr[Math.floor((low + high) / 2)];
  let i = low, j = high;
  while (i <= j) {
    while (arr[i] < pivot) i++;
    while (arr[j] > pivot) j--;
    if (i <= j) {
      [arr[i], arr[j]] = [arr[j], arr[i]];
      i++; j--;
    }
  }
  return i;
}`,
          cpp: `vector<int> mergeHalves(const vector<int>& a, const vector<int>& b) {
  vector<int> out;
  size_t i = 0, j = 0;
  while (i < a.size() && j < b.size()) {
    if (a[i] <= b[j]) out.push_back(a[i++]);
    else out.push_back(b[j++]);
  }
  while (i < a.size()) out.push_back(a[i++]);
  while (j < b.size()) out.push_back(b[j++]);
  return out;
}`,
        },
        relatedProblem: {
          slug: "merge-sorted-lists",
          title: "Merge Two Sorted Lists",
          difficulty: "Easy",
        },
      });
    },
    [cfg.baseXp, cfg.deck.length, cfg.hasPartition, difficulty, recordLevelWin, soundOn]
  );

  const handleChoosePivot = (choice: CardItem) => {
    if (phase !== "pivot-pick" || wonData || lostReason) return;
    const medianChoice = pivotChoices[1];
    const isOptimal = choice.id === medianChoice.id;
    const remaining = unsorted.filter((c) => c.id !== choice.id);
    const nextCombo = isOptimal ? combo + 1 : 1;
    const nextMax = Math.max(maxCombo, nextCombo);
    const pts = isOptimal ? 60 * nextCombo : 20;

    if (isOptimal) {
      playSliceSpark(soundOn, 0.5);
      setPivotQuality("Balanced Median Pivot!");
      setFeedback(
        `Awesome median Pivot (${choice.val})! Send smaller cards LEFT and larger cards RIGHT.`
      );
    } else {
      playChestMiss(soundOn);
      setMistakes((m) => m + 1);
      setPivotQuality(`Skewed Pivot (${choice.val})`);
      setFeedback(
        `Pivot ${choice.val} is lopsided—still works! Split cards < ${choice.val} Left, > ${choice.val} Right.`
      );
    }

    setPivot(choice);
    setUnsorted(remaining);
    setMoves((m) => m + 1);
    setCombo(nextCombo);
    setMaxCombo(nextMax);
    setScore((s) => s + pts);
    setPhase("partition");
  };

  const handlePartitionSide = React.useCallback(
    (side: "left" | "right") => {
      if (phase !== "partition" || !pivot || unsorted.length === 0 || wonData || lostReason)
        return;

      const current = unsorted[0];
      const shouldBeLeft = current.val <= pivot.val;
      const correct = (side === "left" && shouldBeLeft) || (side === "right" && !shouldBeLeft);

      if (!correct) {
        playChestMiss(soundOn);
        setMistakes((m) => m + 1);
        setCombo(1);
        setFeedback(
          `${current.val} belongs ${shouldBeLeft ? "LEFT (< " + pivot.val + ")" : "RIGHT (> " + pivot.val + ")"}!`
        );
        return;
      }

      const nextMoves = moves + 1;
      const nextCombo = combo + 1;
      const nextMax = Math.max(maxCombo, nextCombo);
      const nextScore = score + 30 * Math.min(4, nextCombo);
      const nextUnsorted = unsorted.slice(1);
      const nextLeft = side === "left" ? [...leftPile, current] : leftPile;
      const nextRight = side === "right" ? [...rightPile, current] : rightPile;

      playComboPop(soundOn, nextCombo);
      setMoves(nextMoves);
      setCombo(nextCombo);
      setMaxCombo(nextMax);
      setScore(nextScore);
      setUnsorted(nextUnsorted);

      if (nextUnsorted.length === 0) {
        // Sub-piles get conquered & sorted, pivot sits at start of rightPile so merging includes everything!
        const sortedLeft = [...nextLeft].sort((a, b) => a.val - b.val);
        const sortedRight = [pivot, ...nextRight].sort((a, b) => a.val - b.val);
        setLeftPile(sortedLeft);
        setRightPile(sortedRight);
        setPhase("merge");
        setFeedback(
          "Sub-decks conquered! Now tap the SMALLER front card (Left or Right) to merge in 1 pass!"
        );
      } else {
        setLeftPile(nextLeft);
        setRightPile(nextRight);
        setFeedback(
          `${current.val} → ${side === "left" ? "Left (< Pivot)" : "Right (> Pivot)"}! Keep going!`
        );
      }
    },
    [combo, leftPile, lostReason, maxCombo, moves, phase, pivot, rightPile, score, soundOn, unsorted, wonData]
  );

  const handleMergePick = React.useCallback(
    (side: "left" | "right") => {
      if (phase !== "merge" || wonData || lostReason) return;
      const topL = leftPile[0];
      const topR = rightPile[0];
      if (!topL && !topR) return;

      // Determine whether chosen side is actually smaller (or the only non-empty hand)
      let isCorrect = false;
      if (side === "left" && topL) {
        isCorrect = !topR || topL.val <= topR.val;
      } else if (side === "right" && topR) {
        isCorrect = !topL || topR.val <= topL.val;
      }

      if (!isCorrect) {
        playChestMiss(soundOn);
        setMistakes((m) => m + 1);
        setCombo(1);
        setFeedback(
          `Hold up! ${topL && topR ? Math.min(topL.val, topR.val) : ""} is smaller — always pull the smaller front card!`
        );
        return;
      }

      const picked = side === "left" ? topL! : topR!;
      const nextLeft = side === "left" ? leftPile.slice(1) : leftPile;
      const nextRight = side === "right" ? rightPile.slice(1) : rightPile;
      const nextMerged = [...merged, picked];
      const nextMoves = moves + 1;
      const nextCombo = combo + 1;
      const nextMax = Math.max(maxCombo, nextCombo);
      const nextScore = score + 35 * Math.min(5, nextCombo);

      playComboPop(soundOn, nextCombo);
      setLeftPile(nextLeft);
      setRightPile(nextRight);
      setMerged(nextMerged);
      setMoves(nextMoves);
      setCombo(nextCombo);
      setMaxCombo(nextMax);
      setScore(nextScore);

      if (nextLeft.length === 0 && nextRight.length === 0) {
        triggerWin(
          nextScore,
          nextMoves,
          mistakes,
          nextMax,
          rivalPct,
          pivotQuality
        );
      } else {
        setFeedback(
          `Zipped ${picked.val} into sorted deck! (${nextLeft.length + nextRight.length} left)`
        );
      }
    },
    [
      combo,
      leftPile,
      lostReason,
      maxCombo,
      merged,
      mistakes,
      moves,
      phase,
      pivotQuality,
      rightPile,
      rivalPct,
      score,
      soundOn,
      triggerWin,
      wonData,
    ]
  );

  // Keyboard shortcuts: Left/A and Right/D
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (wonData || lostReason) return;
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
        e.preventDefault();
        if (phase === "partition") handlePartitionSide("left");
        else if (phase === "merge") handleMergePick("left");
      } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
        e.preventDefault();
        if (phase === "partition") handlePartitionSide("right");
        else if (phase === "merge") handleMergePick("right");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleMergePick, handlePartitionSide, lostReason, phase, wonData]);

  return (
    <SharedGameShell
      gameId="sort-duel"
      title="Sort Duel"
      emoji="🃏"
      accentGradient="from-violet-600 via-purple-600 to-fuchsia-600"
      tutorialShort={
        cfg.hasPartition
          ? "1) Pick the middle Pivot card. 2) Send smaller cards Left (< Pivot) & larger Right (> Pivot). 3) Zip sorted halves by tapping the SMALLER front card before SlowBot finishes!"
          : "Both hands are already sorted! Tap whichever front card is SMALLER (Left or Right) to merge the whole deck faster than SlowBot!"
      }
      controlsHint="Tap Left/Right cards or press ← / → (A / D)"
      difficulty={difficulty}
      onDifficultyChange={resetGame}
      onRetry={() => resetGame(difficulty)}
      score={score}
      combo={combo}
      maxCombo={maxCombo}
      hudMetricLabel={`🃏 ${moves} moves • SlowBot ${Math.round(rivalPct)}%`}
      wonData={wonData}
      lostReason={lostReason}
      duelLabel={duelLabel}
    >
      <div className="space-y-5 rounded-3xl border border-violet-500/30 bg-slate-950/90 p-5 shadow-2xl sm:p-6">
        {/* Rival SlowBot Race Bar */}
        <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-900/80 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-bold text-violet-300">
              ⚡ Your Smart Sort ({merged.length}/{cfg.deck.length} placed)
            </span>
            <span className="font-bold text-rose-400">
              🐢 SlowBot (O(n²) swaps): {Math.round(rivalPct)}%
            </span>
          </div>
          <div className="grid gap-1.5">
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-400 transition-all"
                style={{
                  width: `${Math.round(
                    phase === "merge"
                      ? (merged.length / cfg.deck.length) * 100
                      : ((cfg.deck.length - unsorted.length) / cfg.deck.length) * 45
                  )}%`,
                }}
              />
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-300"
                style={{ width: `${rivalPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Live Guidance Banner */}
        <div className="rounded-xl border border-violet-400/30 bg-violet-500/10 px-4 py-2.5 text-center text-sm font-semibold text-violet-100">
          {feedback}
        </div>

        {/* PHASE 1: PIVOT PICK (Medium/Hard) */}
        {phase === "pivot-pick" && (
          <div className="space-y-4 py-4 text-center">
            <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
              Step 1 • Pick a balanced middle Pivot to split {unsorted.length} cards evenly
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              {pivotChoices.map((cand) => (
                <motion.button
                  key={cand.id}
                  type="button"
                  whileHover={{ y: -4, scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleChoosePivot(cand)}
                  className="flex h-28 w-24 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-amber-400/60 bg-gradient-to-b from-amber-400/20 to-slate-900 shadow-lg hover:border-amber-300"
                >
                  <span className="font-mono text-[10px] uppercase text-amber-300">
                    Candidate
                  </span>
                  <span className="font-mono text-3xl font-black text-white">
                    {cand.val}
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* PHASE 2: QUICK PARTITION (Medium/Hard) */}
        {phase === "partition" && pivot && unsorted[0] && (
          <div className="space-y-5 py-2">
            <div className="flex flex-col items-center gap-2">
              <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 font-mono text-xs font-bold text-amber-300">
                Pivot Anchor = {pivot.val} • {unsorted.length} cards left to split
              </span>
              <motion.div
                key={unsorted[0].id}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex h-28 w-24 flex-col items-center justify-center rounded-2xl border-2 border-cyan-400 bg-slate-900 shadow-xl"
              >
                <span className="font-mono text-[10px] text-cyan-300">DEAL</span>
                <span className="font-mono text-3xl font-black text-white">
                  {unsorted[0].val}
                </span>
              </motion.div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handlePartitionSide("left")}
                className="cursor-pointer rounded-2xl border-2 border-sky-400/50 bg-sky-500/10 p-4 text-left transition hover:bg-sky-500/20"
              >
                <div className="font-mono text-xs font-black text-sky-300">
                  ← SMALLER (≤ {pivot.val})
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {leftPile.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-md bg-sky-500/25 px-2 py-0.5 font-mono text-xs font-bold text-sky-100"
                    >
                      {c.val}
                    </span>
                  ))}
                  {leftPile.length === 0 && (
                    <span className="font-mono text-xs text-slate-500">Empty</span>
                  )}
                </div>
              </button>

              <button
                type="button"
                onClick={() => handlePartitionSide("right")}
                className="cursor-pointer rounded-2xl border-2 border-fuchsia-400/50 bg-fuchsia-500/10 p-4 text-left transition hover:bg-fuchsia-500/20"
              >
                <div className="font-mono text-xs font-black text-fuchsia-300">
                  LARGER (&gt; {pivot.val}) →
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {rightPile.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-md bg-fuchsia-500/25 px-2 py-0.5 font-mono text-xs font-bold text-fuchsia-100"
                    >
                      {c.val}
                    </span>
                  ))}
                  {rightPile.length === 0 && (
                    <span className="font-mono text-xs text-slate-500">Empty</span>
                  )}
                </div>
              </button>
            </div>
          </div>
        )}

        {/* PHASE 3: TWO-HAND SPEED MERGE */}
        {phase === "merge" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Left Hand */}
              <button
                type="button"
                disabled={leftPile.length === 0 || !!wonData || !!lostReason}
                onClick={() => handleMergePick("left")}
                className={cn(
                  "group relative flex flex-col items-center rounded-2xl border-2 p-4 transition cursor-pointer",
                  leftPile.length > 0
                    ? "border-cyan-400/60 bg-cyan-500/10 hover:bg-cyan-500/20"
                    : "border-slate-800 bg-slate-900/40 opacity-45 cursor-not-allowed"
                )}
              >
                <span className="font-mono text-xs font-bold uppercase text-cyan-300">
                  ← Left Sorted Hand ({leftPile.length})
                </span>
                {leftPile[0] ? (
                  <motion.div
                    key={leftPile[0].id}
                    initial={{ y: -8, opacity: 0.7 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="mt-3 flex h-24 w-20 flex-col items-center justify-center rounded-xl border-2 border-cyan-300 bg-slate-900 shadow-lg"
                  >
                    <span className="font-mono text-[10px] text-cyan-400">FRONT</span>
                    <span className="font-mono text-3xl font-black text-white">
                      {leftPile[0].val}
                    </span>
                  </motion.div>
                ) : (
                  <div className="mt-3 flex h-24 w-20 items-center justify-center rounded-xl border border-dashed border-slate-700 font-mono text-xs text-slate-500">
                    DONE
                  </div>
                )}
                <div className="mt-3 flex flex-wrap justify-center gap-1">
                  {leftPile.slice(1, 6).map((c) => (
                    <span
                      key={c.id}
                      className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-300"
                    >
                      {c.val}
                    </span>
                  ))}
                  {leftPile.length > 6 && (
                    <span className="font-mono text-[11px] text-slate-500">
                      +{leftPile.length - 6}
                    </span>
                  )}
                </div>
              </button>

              {/* Right Hand */}
              <button
                type="button"
                disabled={rightPile.length === 0 || !!wonData || !!lostReason}
                onClick={() => handleMergePick("right")}
                className={cn(
                  "group relative flex flex-col items-center rounded-2xl border-2 p-4 transition cursor-pointer",
                  rightPile.length > 0
                    ? "border-amber-400/60 bg-amber-500/10 hover:bg-amber-500/20"
                    : "border-slate-800 bg-slate-900/40 opacity-45 cursor-not-allowed"
                )}
              >
                <span className="font-mono text-xs font-bold uppercase text-amber-300">
                  Right Sorted Hand ({rightPile.length}) →
                </span>
                {rightPile[0] ? (
                  <motion.div
                    key={rightPile[0].id}
                    initial={{ y: -8, opacity: 0.7 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="mt-3 flex h-24 w-20 flex-col items-center justify-center rounded-xl border-2 border-amber-300 bg-slate-900 shadow-lg"
                  >
                    <span className="font-mono text-[10px] text-amber-400">FRONT</span>
                    <span className="font-mono text-3xl font-black text-white">
                      {rightPile[0].val}
                    </span>
                  </motion.div>
                ) : (
                  <div className="mt-3 flex h-24 w-20 items-center justify-center rounded-xl border border-dashed border-slate-700 font-mono text-xs text-slate-500">
                    DONE
                  </div>
                )}
                <div className="mt-3 flex flex-wrap justify-center gap-1">
                  {rightPile.slice(1, 6).map((c) => (
                    <span
                      key={c.id}
                      className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-300"
                    >
                      {c.val}
                    </span>
                  ))}
                  {rightPile.length > 6 && (
                    <span className="font-mono text-[11px] text-slate-500">
                      +{rightPile.length - 6}
                    </span>
                  )}
                </div>
              </button>
            </div>

            {/* Sorted Output Strip */}
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <div className="mb-2 font-mono text-[11px] font-bold uppercase text-emerald-300">
                Merged Sorted Deck ({merged.length}/{cfg.deck.length})
              </div>
              <div className="flex min-h-[2.25rem] flex-wrap items-center gap-1.5">
                <AnimatePresence initial={false}>
                  {merged.map((c) => (
                    <motion.span
                      key={c.id}
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 font-mono text-xs font-black text-emerald-200"
                    >
                      {c.val}
                    </motion.span>
                  ))}
                </AnimatePresence>
                {merged.length === 0 && (
                  <span className="font-mono text-xs text-slate-500">
                    Tap the smaller front card above to build the sorted output...
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </SharedGameShell>
  );
}
