"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  SharedGameShell,
  type GameDifficulty,
  type PostWinRevealData,
} from "../engine/SharedGameShell";
import { useArcadeStore } from "@/lib/stores/arcadeStore";
import { playChestMiss, playComboPop, playTorchOut, playChestFanfare } from "../sound";
import { cn } from "@/lib/utils";

interface StarCell {
  val: number;
  isStorm: boolean;
}

interface DiffCfg {
  fixedK: number | null; // Easy uses fixed size K=3; Medium/Hard use dynamic stretchable window
  maxStorms: number;
  targetSum: number;
  moveLimit: number;
  baseXp: number;
  strip: StarCell[];
}

const CONFIGS: Record<GameDifficulty, DiffCfg> = {
  easy: {
    fixedK: 3,
    maxStorms: 0,
    targetSum: 21,
    moveLimit: 10,
    baseXp: 150,
    strip: [
      { val: 4, isStorm: false },
      { val: 2, isStorm: false },
      { val: 6, isStorm: false },
      { val: 8, isStorm: false },
      { val: 9, isStorm: false },
      { val: 5, isStorm: false },
      { val: 3, isStorm: false },
      { val: 7, isStorm: false },
      { val: 4, isStorm: false },
      { val: 2, isStorm: false },
      { val: 6, isStorm: false },
      { val: 1, isStorm: false },
    ],
  },
  medium: {
    fixedK: null,
    maxStorms: 1,
    targetSum: 26,
    moveLimit: 14,
    baseXp: 240,
    strip: [
      { val: 5, isStorm: false },
      { val: -4, isStorm: true },
      { val: 7, isStorm: false },
      { val: 6, isStorm: false },
      { val: -3, isStorm: true },
      { val: 9, isStorm: false },
      { val: 8, isStorm: false },
      { val: 7, isStorm: false },
      { val: -5, isStorm: true },
      { val: 5, isStorm: false },
      { val: 6, isStorm: false },
      { val: -2, isStorm: true },
      { val: 4, isStorm: false },
      { val: 3, isStorm: false },
    ],
  },
  hard: {
    fixedK: null,
    maxStorms: 1,
    targetSum: 34,
    moveLimit: 16,
    baseXp: 360,
    strip: [
      { val: 4, isStorm: false },
      { val: -6, isStorm: true },
      { val: 8, isStorm: false },
      { val: -4, isStorm: true },
      { val: 7, isStorm: false },
      { val: 9, isStorm: false },
      { val: 6, isStorm: false },
      { val: -2, isStorm: true },
      { val: 8, isStorm: false },
      { val: 7, isStorm: false },
      { val: -7, isStorm: true },
      { val: 5, isStorm: false },
      { val: 9, isStorm: false },
      { val: -3, isStorm: true },
      { val: 6, isStorm: false },
      { val: 4, isStorm: false },
    ],
  },
};

const CODE_SNIPPETS = {
  python: `def max_star_window(stars, max_storms):
    l = best = cur_sum = storms = 0
    for r, cell in enumerate(stars):
        cur_sum += cell.val
        storms += 1 if cell.is_storm else 0
        while storms > max_storms:
            cur_sum -= stars[l].val
            storms -= 1 if stars[l].is_storm else 0
            l += 1
        best = max(best, cur_sum)
    return best`,
  javascript: `function maxStarWindow(stars, maxStorms) {
  let l = 0, best = 0, curSum = 0, storms = 0;
  for (let r = 0; r < stars.length; r++) {
    curSum += stars[r].val;
    if (stars[r].isStorm) storms++;
    while (storms > maxStorms) {
      curSum -= stars[l].val;
      if (stars[l].isStorm) storms--;
      l++;
    }
    best = Math.max(best, curSum);
  }
  return best;
}`,
  cpp: `int maxStarWindow(vector<int>& vals, int maxStorms) {
  int l = 0, best = 0, cur = 0, storms = 0;
  for (int r = 0; r < (int)vals.size(); r++) {
    cur += vals[r];
    if (vals[r] < 0) storms++;
    while (storms > maxStorms) {
      cur -= vals[l];
      if (vals[l++] < 0) storms--;
    }
    best = max(best, cur);
  }
  return best;
}`,
};

export function WindowCatcherGame({ duelLabel }: { duelLabel?: string | null }) {
  const soundOn = useArcadeStore((s) => s.soundOn);
  const recordLevelWin = useArcadeStore((s) => s.recordLevelWin);

  const [difficulty, setDifficulty] = React.useState<GameDifficulty>("easy");
  const cfg = CONFIGS[difficulty];

  const [l, setL] = React.useState(0);
  const [r, setR] = React.useState(cfg.fixedK ? cfg.fixedK - 1 : 1);
  const [movesLeft, setMovesLeft] = React.useState(cfg.moveLimit);
  const [score, setScore] = React.useState(0);
  const [combo, setCombo] = React.useState(1);
  const [maxCombo, setMaxCombo] = React.useState(1);
  const [bestSeen, setBestSeen] = React.useState(0);
  const [history, setHistory] = React.useState<string[]>([]);
  const [wonData, setWonData] = React.useState<PostWinRevealData | null>(null);
  const [lostReason, setLostReason] = React.useState<string | null>(null);

  const resetRound = React.useCallback((nextDiff: GameDifficulty) => {
    const nextCfg = CONFIGS[nextDiff];
    setDifficulty(nextDiff);
    setL(0);
    setR(nextCfg.fixedK ? nextCfg.fixedK - 1 : 0);
    setMovesLeft(nextCfg.moveLimit);
    setScore(0);
    setCombo(1);
    setMaxCombo(1);
    setBestSeen(0);
    setHistory([]);
    setWonData(null);
    setLostReason(null);
  }, []);

  const currentSlice = cfg.strip.slice(l, r + 1);
  const windowSum = currentSlice.reduce((acc, s) => acc + s.val, 0);
  const stormsCount = currentSlice.filter((s) => s.isStorm).length;
  const validWindow = stormsCount <= cfg.maxStorms;

  const commitMove = (nl: number, nr: number, actionLabel: string) => {
    if (wonData || lostReason) return;
    if (nl < 0 || nr >= cfg.strip.length || nl > nr) return;

    const nextSlice = cfg.strip.slice(nl, nr + 1);
    const nextSum = nextSlice.reduce((a, b) => a + b.val, 0);
    const nextStorms = nextSlice.filter((b) => b.isStorm).length;
    const isOk = nextStorms <= cfg.maxStorms;
    const nextMovesLeft = movesLeft - 1;

    setL(nl);
    setR(nr);
    setMovesLeft(nextMovesLeft);

    const improved = isOk && nextSum > bestSeen;
    const nextCombo = isOk ? (improved ? combo + 1 : combo) : 1;
    const nextMaxCombo = Math.max(maxCombo, nextCombo);
    const gained = isOk ? Math.max(10, nextSum * nextCombo) : 0;
    const nextScore = score + gained;

    if (isOk) {
      setBestSeen((b) => Math.max(b, nextSum));
      setScore(nextScore);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      playComboPop(soundOn, nextCombo);
    } else {
      setCombo(1);
      playChestMiss(soundOn);
    }

    setHistory((h) => [
      ...h.slice(-5),
      `${actionLabel}: [${nl}..${nr}] = ${nextSum} (${nextStorms} storms)`,
    ]);

    if (isOk && nextSum >= cfg.targetSum) {
      const stars: 1 | 2 | 3 =
        nextMovesLeft >= Math.floor(cfg.moveLimit * 0.45)
          ? 3
          : nextMovesLeft >= 2
          ? 2
          : 1;
      const totalXp = cfg.baseXp + stars * 30 + nextMaxCombo * 15;
      const res = recordLevelWin({
        levelKey: `window-catcher:${difficulty}`,
        movesUsed: cfg.moveLimit - nextMovesLeft,
        xpEarned: totalXp,
        stars,
        combo: nextMaxCombo,
      });
      playChestFanfare(soundOn);
      setWonData({
        stars,
        xpEarned: totalXp,
        streakNote: res.welcomeStreakNote,
        conceptName: "Sliding Window",
        whyItWorked:
          "Instead of recounting every star from index 0, you slid the Right edge forward to add stars and slid the Left edge right whenever a storm overloaded your basket!",
        replaySummary: [
          ...history.slice(-4),
          `Final Winning Streak [${nl}..${nr}] = ${nextSum} pts ✓`,
        ],
        codeSnippets: CODE_SNIPPETS,
        relatedProblem: {
          slug: "max-sum-k-window",
          title: "Maximum Sum Fixed Window",
          difficulty: "Easy",
        },
      });
      return;
    }

    if (nextMovesLeft <= 0) {
      setLostReason(
        `Out of moves! Highest valid basket was ${Math.max(
          bestSeen,
          isOk ? nextSum : 0
        )} / ${cfg.targetSum}.`
      );
      playTorchOut(soundOn);
    }
  };

  return (
    <SharedGameShell
      gameId="window-catcher"
      title="Window Catcher"
      emoji="🌠"
      accentGradient="from-cyan-600 via-sky-700 to-indigo-800"
      tutorialShort={
        cfg.fixedK
          ? `Slide your ${cfg.fixedK}-star basket across the sky to hit ${cfg.targetSum} points!`
          : `Stretch R right to scoop stars, and shrink L right whenever storms exceed ${cfg.maxStorms}! Hit ${cfg.targetSum} pts.`
      }
      controlsHint="Tap Expand / Shrink / Slide controls below the star belt."
      difficulty={difficulty}
      onDifficultyChange={resetRound}
      onRetry={() => resetRound(difficulty)}
      score={score}
      combo={combo}
      maxCombo={maxCombo}
      hudMetricLabel={`Moves: ${movesLeft} • Goal: ${cfg.targetSum}`}
      wonData={wonData}
      lostReason={lostReason}
      duelLabel={duelLabel}
    >
      <div className="space-y-6">
        {/* Live Basket Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "rounded-2xl border px-4 py-2 font-mono text-sm font-black",
                validWindow
                  ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                  : "border-rose-500 bg-rose-500/20 text-rose-200 animate-pulse"
              )}
            >
              Basket Power: {windowSum} / {cfg.targetSum}
            </div>
            <div
              className={cn(
                "rounded-2xl border px-3 py-2 font-mono text-xs font-bold",
                validWindow
                  ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                  : "border-rose-400 bg-rose-500/20 text-rose-300"
              )}
            >
              ⚡ Storms: {stormsCount} / {cfg.maxStorms}
            </div>
          </div>
          <div className="font-mono text-xs text-slate-400">
            Span: L={l} .. R={r}
          </div>
        </div>

        {/* Star Conveyor Belt */}
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max items-end justify-center gap-2 px-2 pt-5">
            {cfg.strip.map((cell, idx) => {
              const inside = idx >= l && idx <= r;
              const isLeft = idx === l;
              const isRight = idx === r;
              return (
                <div key={idx} className="flex flex-col items-center gap-1.5">
                  <div className="h-5 font-mono text-[10px] font-bold">
                    {isLeft && isRight ? (
                      <span className="rounded bg-cyan-400 px-1.5 py-0.5 text-slate-950">
                        L,R
                      </span>
                    ) : isLeft ? (
                      <span className="rounded bg-cyan-400 px-1.5 py-0.5 text-slate-950">
                        L
                      </span>
                    ) : isRight ? (
                      <span className="rounded bg-emerald-400 px-1.5 py-0.5 text-slate-950">
                        R
                      </span>
                    ) : null}
                  </div>

                  <motion.div
                    animate={
                      inside
                        ? { scale: 1.06, y: -4 }
                        : { scale: 0.94, opacity: 0.45 }
                    }
                    className={cn(
                      "flex h-16 w-12 sm:w-14 flex-col items-center justify-center rounded-xl border-2 font-mono text-sm font-black transition-colors",
                      inside && cell.isStorm
                        ? "border-rose-400 bg-rose-500/25 text-rose-200"
                        : inside
                        ? "border-cyan-400 bg-cyan-400/20 text-white shadow-[0_0_18px_rgba(34,211,238,0.35)]"
                        : cell.isStorm
                        ? "border-rose-900 bg-slate-900 text-rose-400"
                        : "border-slate-800 bg-slate-900 text-slate-300"
                    )}
                  >
                    <span className="text-base leading-none">
                      {cell.isStorm ? "🌩️" : "⭐"}
                    </span>
                    <span className="mt-1 text-xs">
                      {cell.val > 0 ? `+${cell.val}` : cell.val}
                    </span>
                  </motion.div>

                  <span className="font-mono text-[10px] text-slate-500">
                    [{idx}]
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Basket Controls */}
        {!wonData && !lostReason && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {cfg.fixedK ? (
              <>
                <button
                  type="button"
                  disabled={l === 0}
                  onClick={() => commitMove(l - 1, r - 1, "Slide Left")}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-3 font-mono text-xs font-bold text-white hover:border-cyan-400 disabled:opacity-40 cursor-pointer"
                >
                  ← Slide Basket Left
                </button>
                <button
                  type="button"
                  disabled={r >= cfg.strip.length - 1}
                  onClick={() => commitMove(l + 1, r + 1, "Slide Right")}
                  className="rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-6 py-3 font-mono text-xs font-extrabold text-slate-950 shadow-lg hover:scale-105 disabled:opacity-40 transition-transform cursor-pointer"
                >
                  Slide Basket Right →
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={l >= r}
                  onClick={() => commitMove(l + 1, r, "Shrink Left (L+1)")}
                  className="rounded-xl border border-amber-400/60 bg-amber-500/20 px-5 py-3 font-mono text-xs font-extrabold text-amber-200 hover:bg-amber-400 hover:text-slate-950 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  ✂️ Drop Left Edge (L →)
                </button>
                <button
                  type="button"
                  disabled={r >= cfg.strip.length - 1}
                  onClick={() => commitMove(l, r + 1, "Expand Right (R+1)")}
                  className="rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-3 font-mono text-xs font-extrabold text-slate-950 shadow-lg hover:scale-105 disabled:opacity-40 transition-transform cursor-pointer"
                >
                  🧺 Catch Next Star (R →)
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </SharedGameShell>
  );
}
