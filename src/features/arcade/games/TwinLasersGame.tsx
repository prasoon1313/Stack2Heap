"use client";

import * as React from "react";
import { motion } from "framer-motion";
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
  playTorchOut,
} from "../sound";
import { cn } from "@/lib/utils";

interface WavePuzzle {
  crystals: number[];
  target: number;
}

const PUZZLES: Record<
  GameDifficulty,
  { waves: WavePuzzle[]; maxMistakes: number; baseXp: number }
> = {
  easy: {
    maxMistakes: 4,
    baseXp: 160,
    waves: [
      { crystals: [2, 4, 7, 11, 15, 20], target: 18 },
      { crystals: [1, 3, 6, 8, 12, 16, 21], target: 19 },
      { crystals: [3, 5, 9, 14, 19, 25], target: 23 },
    ],
  },
  medium: {
    maxMistakes: 3,
    baseXp: 260,
    waves: [
      { crystals: [1, 4, 6, 9, 13, 17, 22, 28], target: 26 },
      { crystals: [2, 5, 8, 12, 15, 19, 24, 30, 35], target: 32 },
      { crystals: [3, 7, 11, 14, 18, 21, 27, 33, 40], target: 35 },
      { crystals: [4, 6, 10, 15, 20, 26, 31, 38], target: 41 },
    ],
  },
  hard: {
    maxMistakes: 2,
    baseXp: 380,
    waves: [
      { crystals: [-9, -4, 0, 3, 7, 12, 16, 21, 29], target: 12 },
      { crystals: [-12, -5, -1, 4, 8, 13, 19, 25, 31, 38], target: 20 },
      { crystals: [-8, -2, 2, 6, 11, 15, 22, 27, 34, 41], target: 29 },
      { crystals: [-15, -7, 1, 5, 9, 14, 20, 26, 33, 45], target: 19 },
    ],
  },
};

const CODE_SNIPPETS = {
  python: `def twin_lasers(crystals, target):
    l, r = 0, len(crystals) - 1
    while l < r:
        total = crystals[l] + crystals[r]
        if total == target:
            return [l, r]
        elif total < target:
            l += 1  # Need stronger left crystal
        else:
            r -= 1  # Need weaker right crystal`,
  javascript: `function twinLasers(crystals, target) {
  let l = 0, r = crystals.length - 1;
  while (l < r) {
    const total = crystals[l] + crystals[r];
    if (total === target) return [l, r];
    if (total < target) l++;
    else r--;
  }
}`,
  cpp: `vector<int> twinLasers(vector<int>& c, int target) {
  int l = 0, r = (int)c.size() - 1;
  while (l < r) {
    int sum = c[l] + c[r];
    if (sum == target) return {l, r};
    if (sum < target) l++;
    else r--;
  }
  return {};
}`,
};

export function TwinLasersGame({ duelLabel }: { duelLabel?: string | null }) {
  const soundOn = useArcadeStore((s) => s.soundOn);
  const recordLevelWin = useArcadeStore((s) => s.recordLevelWin);

  const [difficulty, setDifficulty] = React.useState<GameDifficulty>("easy");
  const cfg = PUZZLES[difficulty];

  const [waveIdx, setWaveIdx] = React.useState(0);
  const currentWave = cfg.waves[waveIdx] ?? cfg.waves[0];

  const [l, setL] = React.useState(0);
  const [r, setR] = React.useState(currentWave.crystals.length - 1);
  const [mistakes, setMistakes] = React.useState(0);
  const [moves, setMoves] = React.useState(0);
  const [score, setScore] = React.useState(0);
  const [combo, setCombo] = React.useState(1);
  const [maxCombo, setMaxCombo] = React.useState(1);
  const [feedback, setFeedback] = React.useState("Match the target energy!");
  const [replayLog, setReplayLog] = React.useState<string[]>([]);
  const [wonData, setWonData] = React.useState<PostWinRevealData | null>(null);
  const [lostReason, setLostReason] = React.useState<string | null>(null);

  const resetRound = React.useCallback((nextDiff: GameDifficulty) => {
    const first = PUZZLES[nextDiff].waves[0];
    setDifficulty(nextDiff);
    setWaveIdx(0);
    setL(0);
    setR(first.crystals.length - 1);
    setMistakes(0);
    setMoves(0);
    setScore(0);
    setCombo(1);
    setMaxCombo(1);
    setFeedback("Match the target energy!");
    setReplayLog([]);
    setWonData(null);
    setLostReason(null);
  }, []);

  const crystals = currentWave.crystals;
  const beamSum = crystals[l] + crystals[r];
  const target = currentWave.target;

  const handleAction = (kind: "left" | "right" | "fire") => {
    if (wonData || lostReason || l >= r) return;
    const nextMoves = moves + 1;
    setMoves(nextMoves);

    if (kind === "fire") {
      if (beamSum === target) {
        const nextCombo = combo + 1;
        const nextMax = Math.max(maxCombo, nextCombo);
        const gained = 100 * nextCombo;
        const nextScore = score + gained;
        setScore(nextScore);
        setCombo(nextCombo);
        setMaxCombo(nextMax);
        const logLine = `Wave ${waveIdx + 1}: Locked ${crystals[l]} + ${crystals[r]} = ${target} ⚡`;

        if (waveIdx + 1 >= cfg.waves.length) {
          const stars: 1 | 2 | 3 =
            mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
          const totalXp = cfg.baseXp + stars * 35 + nextMax * 15;
          const res = recordLevelWin({
            levelKey: `twin-lasers:${difficulty}`,
            movesUsed: nextMoves,
            xpEarned: totalXp,
            stars,
            combo: nextMax,
          });
          playChestFanfare(soundOn);
          setWonData({
            stars,
            xpEarned: totalXp,
            streakNote: res.welcomeStreakNote,
            conceptName: "Two Pointers",
            whyItWorked:
              "Because the crystals sit in sorted order, whenever L + R was too weak you stepped Left inward, and whenever L + R was too strong you stepped Right inward—finishing in O(n)!",
            replaySummary: [...replayLog.slice(-4), logLine],
            codeSnippets: CODE_SNIPPETS,
            relatedProblem: {
              slug: "sorted-pair-target",
              title: "Sorted Pair Target",
              difficulty: "Easy",
            },
          });
        } else {
          const nextW = cfg.waves[waveIdx + 1];
          setWaveIdx(waveIdx + 1);
          setL(0);
          setR(nextW.crystals.length - 1);
          setReplayLog((p) => [...p, logLine]);
          setFeedback(`BOOM! Next Reactor Target: ${nextW.target}`);
          playComboPop(soundOn, nextCombo);
        }
        return;
      }

      // Fired at wrong sum
      const nm = mistakes + 1;
      setMistakes(nm);
      setCombo(1);
      playChestMiss(soundOn);
      setFeedback("Beam misfired! Sums didn't equal target yet.");
      if (nm >= cfg.maxMistakes) {
        setLostReason("Reactor overloaded from beam misfires!");
        playTorchOut(soundOn);
      }
      return;
    }

    // Moving L or R inward
    const correctMove =
      (kind === "left" && beamSum < target) ||
      (kind === "right" && beamSum > target);

    if (!correctMove) {
      const nm = mistakes + 1;
      setMistakes(nm);
      setCombo(1);
      playChestMiss(soundOn);
      setFeedback(
        beamSum < target
          ? `Sum ${beamSum} < ${target}: moving Right weakens it further!`
          : `Sum ${beamSum} > ${target}: moving Left boosts it higher!`
      );
      if (nm >= cfg.maxMistakes) {
        setLostReason("Shield broke after wrong-direction laser shifts!");
        playTorchOut(soundOn);
      }
      return;
    }

    const nl = kind === "left" ? l + 1 : l;
    const nr = kind === "right" ? r - 1 : r;
    if (nl >= nr) return;

    const nextCombo = combo + 1;
    setL(nl);
    setR(nr);
    setCombo(nextCombo);
    setMaxCombo((m) => Math.max(m, nextCombo));
    setScore((s) => s + 25 * nextCombo);
    playComboPop(soundOn, nextCombo);
    setFeedback(
      crystals[nl] + crystals[nr] === target
        ? `TARGET LOCKED (${crystals[nl]} + ${crystals[nr]} = ${target})! Fire!`
        : `Shifted! Now check ${crystals[nl]} + ${crystals[nr]} vs ${target}.`
    );
  };

  return (
    <SharedGameShell
      gameId="twin-lasers"
      title="Twin Lasers"
      emoji="⚡"
      accentGradient="from-fuchsia-600 via-purple-700 to-cyan-700"
      tutorialShort="Crystals are sorted! Move Left beam inward when sum is too low, or Right beam inward when sum is too high. Lock & Fire on exact match!"
      controlsHint="Tap Step Left (L →), Step Right (← R), or Fire Match!"
      difficulty={difficulty}
      onDifficultyChange={resetRound}
      onRetry={() => resetRound(difficulty)}
      score={score}
      combo={combo}
      maxCombo={maxCombo}
      hudMetricLabel={`Wave ${waveIdx + 1}/${cfg.waves.length} • Shield: ${
        cfg.maxMistakes - mistakes
      }❤️`}
      wonData={wonData}
      lostReason={lostReason}
      duelLabel={duelLabel}
    >
      <div className="space-y-6">
        {/* Target vs Live Beam Power */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-amber-400/50 bg-amber-400/15 px-4 py-2 font-mono text-sm font-black text-amber-300">
              Reactor Target: {target}
            </div>
            <div
              className={cn(
                "rounded-2xl border px-4 py-2 font-mono text-sm font-black",
                beamSum === target
                  ? "border-emerald-400 bg-emerald-500/25 text-emerald-200 animate-pulse"
                  : beamSum < target
                  ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                  : "border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-200"
              )}
            >
              Beam Sum: {crystals[l]} + {crystals[r]} = {beamSum}
            </div>
          </div>

          <div className="font-mono text-xs text-slate-300">{feedback}</div>
        </div>

        {/* Sorted Crystals Row */}
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max items-end justify-center gap-2 px-2 pt-4">
            {crystals.map((val, idx) => {
              const isL = idx === l;
              const isR = idx === r;
              const out = idx < l || idx > r;
              return (
                <div key={idx} className="flex flex-col items-center gap-1.5">
                  <div className="h-5 font-mono text-[10px] font-extrabold">
                    {isL && (
                      <span className="rounded bg-cyan-400 px-1.5 py-0.5 text-slate-950">
                        L⚡
                      </span>
                    )}
                    {isR && (
                      <span className="rounded bg-fuchsia-400 px-1.5 py-0.5 text-slate-950">
                        ⚡R
                      </span>
                    )}
                  </div>
                  <motion.div
                    animate={
                      isL || isR
                        ? { scale: 1.08, y: -4 }
                        : out
                        ? { scale: 0.85, opacity: 0.25 }
                        : { scale: 1, opacity: 0.85 }
                    }
                    className={cn(
                      "flex h-14 w-12 sm:w-14 items-center justify-center rounded-xl border-2 font-mono text-sm font-black",
                      isL
                        ? "border-cyan-400 bg-cyan-500/25 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.45)]"
                        : isR
                        ? "border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-100 shadow-[0_0_16px_rgba(232,121,249,0.45)]"
                        : "border-slate-700 bg-slate-900 text-slate-300"
                    )}
                  >
                    {val}
                  </motion.div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Laser Action Controls */}
        {!wonData && !lostReason && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleAction("left")}
              className="rounded-xl border-2 border-cyan-400 bg-cyan-500/20 px-5 py-3 font-mono text-xs font-extrabold text-cyan-200 hover:bg-cyan-400 hover:text-slate-950 transition-colors cursor-pointer"
            >
              ⚡ Move Left Laser Right (L →)
            </button>
            <button
              type="button"
              onClick={() => handleAction("fire")}
              className={cn(
                "rounded-xl px-6 py-3 font-mono text-xs font-extrabold transition-transform cursor-pointer",
                beamSum === target
                  ? "bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.5)] scale-105"
                  : "border border-slate-700 bg-slate-800 text-slate-300 hover:border-amber-400"
              )}
            >
              💥 Lock &amp; Fire Match!
            </button>
            <button
              type="button"
              onClick={() => handleAction("right")}
              className="rounded-xl border-2 border-fuchsia-400 bg-fuchsia-500/20 px-5 py-3 font-mono text-xs font-extrabold text-fuchsia-200 hover:bg-fuchsia-400 hover:text-slate-950 transition-colors cursor-pointer"
            >
              Move Right Laser Left (← R) ⚡
            </button>
          </div>
        )}
      </div>
    </SharedGameShell>
  );
}
