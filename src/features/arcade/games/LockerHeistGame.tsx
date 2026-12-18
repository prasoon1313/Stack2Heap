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

type HeistMode = "direct" | "chaining" | "probing";
type HeistPhase = "stash" | "escape";

interface DiffCfg {
  lockerCount: number;
  mode: HeistMode;
  stashKeys: number[];
  escapeKeys: number[];
  alarmSeconds: number;
  baseXp: number;
}

const CONFIGS: Record<GameDifficulty, DiffCfg> = {
  easy: {
    lockerCount: 7,
    mode: "direct",
    // Distinct remainders mod 7: 15%7=1, 24%7=3, 12%7=5, 28%7=0, 20%7=6, 18%7=4
    stashKeys: [15, 24, 12, 28, 20, 18],
    escapeKeys: [24, 28, 18],
    alarmSeconds: 75,
    baseXp: 200,
  },
  medium: {
    lockerCount: 7,
    mode: "chaining",
    // Collisions on mod 7: 16%7=2 & 23%7=2 (chain!), 19%7=5 & 33%7=5 (chain!)
    stashKeys: [16, 19, 23, 29, 33, 21, 11],
    escapeKeys: [23, 33, 11],
    alarmSeconds: 80,
    baseXp: 310,
  },
  hard: {
    lockerCount: 8,
    mode: "probing",
    // Collisions on mod 8 with linear probing:
    // 18%8=2 -> slot 2
    // 26%8=2 (full!) -> probes to slot 3
    // 11%8=3 (full!) -> probes to slot 4
    // 32%8=0 -> slot 0
    // 21%8=5 -> slot 5
    // 34%8=2 (2,3,4,5 full!) -> wait keep chains <=2 steps for fun!
    // Let's craft crisp 1-2 hop linear probes:
    // 17%8=1 -> 1; 25%8=1 -> 2; 14%8=6 -> 6; 22%8=6 -> 7; 32%8=0 -> 0; 19%8=3 -> 3; 27%8=3 -> 4
    stashKeys: [17, 25, 14, 22, 32, 19, 27],
    escapeKeys: [25, 22, 27],
    alarmSeconds: 85,
    baseXp: 440,
  },
};

function resolveExpectedSlot(
  key: number,
  lockers: number[][],
  lockerCount: number,
  mode: HeistMode,
  phase: HeistPhase
): number {
  const home = key % lockerCount;
  if (mode !== "probing") {
    return home;
  }
  if (phase === "stash") {
    for (let step = 0; step < lockerCount; step++) {
      const idx = (home + step) % lockerCount;
      if (lockers[idx].length === 0) return idx;
    }
    return home;
  }
  for (let step = 0; step < lockerCount; step++) {
    const idx = (home + step) % lockerCount;
    if (lockers[idx].includes(key)) return idx;
  }
  return home;
}

export function LockerHeistGame({ duelLabel }: { duelLabel?: string | null }) {
  const soundOn = useArcadeStore((s) => s.soundOn);
  const recordLevelWin = useArcadeStore((s) => s.recordLevelWin);

  const [difficulty, setDifficulty] = React.useState<GameDifficulty>("easy");
  const cfg = CONFIGS[difficulty];

  const [lockers, setLockers] = React.useState<number[][]>(() =>
    Array.from({ length: CONFIGS.easy.lockerCount }, () => [])
  );
  const [phase, setPhase] = React.useState<HeistPhase>("stash");
  const [queueIdx, setQueueIdx] = React.useState(0);
  const [timeLeft, setTimeLeft] = React.useState(CONFIGS.easy.alarmSeconds);
  const [moves, setMoves] = React.useState(0);
  const [mistakes, setMistakes] = React.useState(0);
  const [collisionsHandled, setCollisionsHandled] = React.useState(0);
  const [score, setScore] = React.useState(0);
  const [combo, setCombo] = React.useState(1);
  const [maxCombo, setMaxCombo] = React.useState(1);
  const [lastFlashSlot, setLastFlashSlot] = React.useState<{
    idx: number;
    ok: boolean;
  } | null>(null);
  const [feedback, setFeedback] = React.useState<string>(
    "Compute Key % 7 and click that exact locker in O(1)!"
  );
  const [wonData, setWonData] = React.useState<PostWinRevealData | null>(null);
  const [lostReason, setLostReason] = React.useState<string | null>(null);

  const wonRef = React.useRef(false);
  const lostRef = React.useRef(false);

  const resetGame = React.useCallback((nextDiff: GameDifficulty) => {
    const c = CONFIGS[nextDiff];
    wonRef.current = false;
    lostRef.current = false;
    setDifficulty(nextDiff);
    setLockers(Array.from({ length: c.lockerCount }, () => []));
    setPhase("stash");
    setQueueIdx(0);
    setTimeLeft(c.alarmSeconds);
    setMoves(0);
    setMistakes(0);
    setCollisionsHandled(0);
    setScore(0);
    setCombo(1);
    setMaxCombo(1);
    setLastFlashSlot(null);
    setWonData(null);
    setLostReason(null);
    setFeedback(
      c.mode === "probing"
        ? `Compute Key % ${c.lockerCount}. If full, probe forward (+1) to the next empty locker!`
        : c.mode === "chaining"
        ? `Compute Key % ${c.lockerCount}. If full, link it onto that locker's Chain Rack!`
        : `Compute Key % ${c.lockerCount} and tap that exact locker in 1 move!`
    );
  }, []);

  // Alarm countdown
  React.useEffect(() => {
    if (wonData || lostReason) return;
    const t = setInterval(() => {
      if (wonRef.current || lostRef.current) return;
      setTimeLeft((prev) => {
        if (prev <= 1) {
          lostRef.current = true;
          playTorchOut(soundOn);
          setLostReason(
            `Vault alarm tripped! Remember: Key % ${cfg.lockerCount} jumps straight to the bucket instead of scanning.`
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [cfg.lockerCount, lostReason, soundOn, wonData]);

  const activeKey =
    phase === "stash" ? cfg.stashKeys[queueIdx] : cfg.escapeKeys[queueIdx];

  const handleLockerClick = (slotIdx: number) => {
    if (wonData || lostReason || activeKey === undefined) return;
    const home = activeKey % cfg.lockerCount;
    const expected = resolveExpectedSlot(
      activeKey,
      lockers,
      cfg.lockerCount,
      cfg.mode,
      phase
    );

    const nextMoves = moves + 1;
    setMoves(nextMoves);

    if (slotIdx !== expected) {
      playChestMiss(soundOn);
      setMistakes((m) => m + 1);
      setCombo(1);
      setTimeLeft((t) => Math.max(1, t - 4));
      setLastFlashSlot({ idx: slotIdx, ok: false });
      setFeedback(
        cfg.mode === "probing" && slotIdx === home
          ? `Locker #${home} is occupied! Probe forward (+1) to the next free slot!`
          : `Security buzz! ${activeKey} % ${cfg.lockerCount} = ${home}. ${
              cfg.mode === "probing" && home !== expected
                ? `Since #${home} was full, probe forward!`
                : ""
            } (-4s)`
      );
      return;
    }

    const nextCombo = combo + 1;
    const nextMax = Math.max(maxCombo, nextCombo);
    const isCollision =
      phase === "stash" &&
      (lockers[home].length > 0 || slotIdx !== home);
    const nextCollisions = collisionsHandled + (isCollision ? 1 : 0);
    const nextScore = score + (isCollision ? 85 : 55) * Math.min(4, nextCombo);

    setCombo(nextCombo);
    setMaxCombo(nextMax);
    setCollisionsHandled(nextCollisions);
    setScore(nextScore);
    setLastFlashSlot({ idx: slotIdx, ok: true });

    if (phase === "stash") {
      const updated = lockers.map((bucket, idx) =>
        idx === slotIdx ? [...bucket, activeKey] : bucket
      );
      setLockers(updated);

      if (isCollision) {
        playSliceSpark(soundOn, 0.35);
      } else {
        playComboPop(soundOn, nextCombo);
      }

      if (queueIdx + 1 < cfg.stashKeys.length) {
        const nextKey = cfg.stashKeys[queueIdx + 1];
        setQueueIdx(queueIdx + 1);
        setFeedback(
          isCollision
            ? cfg.mode === "chaining"
              ? `Collision handled! Key #${activeKey} chained inside Locker #${slotIdx}. Next: #${nextKey}`
              : `Linear probe landed #${activeKey} into #${slotIdx}! Next: #${nextKey}`
            : `Zapped #${activeKey} straight into Locker #${slotIdx}! Next: #${nextKey}`
        );
      } else {
        setPhase("escape");
        setQueueIdx(0);
        setFeedback(
          `Stash complete! ESCAPE PHASE: Grab Key #${cfg.escapeKeys[0]} in O(1) before the alarm trips!`
        );
      }
      return;
    }

    // Escape retrieval phase
    const updated = lockers.map((bucket, idx) =>
      idx === slotIdx ? bucket.filter((k) => k !== activeKey) : bucket
    );
    setLockers(updated);
    playComboPop(soundOn, nextCombo);

    if (queueIdx + 1 < cfg.escapeKeys.length) {
      const nextEsc = cfg.escapeKeys[queueIdx + 1];
      setQueueIdx(queueIdx + 1);
      setFeedback(
        `Snatched #${activeKey} from Locker #${slotIdx}! Grab #${nextEsc} next!`
      );
    } else {
      wonRef.current = true;
      playChestFanfare(soundOn);
      const stars: 1 | 2 | 3 =
        mistakes === 0 && timeLeft >= 25 ? 3 : mistakes <= 2 ? 2 : 1;
      const xpEarned = cfg.baseXp + stars * 45 + timeLeft * 2;

      const { welcomeStreakNote } = recordLevelWin({
        levelKey: `locker-heist:${difficulty}`,
        movesUsed: nextMoves,
        xpEarned,
        stars,
        combo: nextMax,
      });

      setWonData({
        stars,
        xpEarned,
        streakNote: `${welcomeStreakNote} (${timeLeft}s alarm left)`,
        conceptName:
          cfg.mode === "chaining"
            ? "Hash Table + Separate Chaining"
            : cfg.mode === "probing"
            ? "Hash Table + Open Addressing (Linear Probing)"
            : "Hashing (O(1) Modulo Bucket Mapping)",
        whyItWorked:
          cfg.mode === "direct"
            ? `Instead of checking lockers 0, 1, 2... linearly, Key % ${cfg.lockerCount} calculated the exact slot mathematically in O(1) constant time.`
            : cfg.mode === "chaining"
            ? `Even when two keys hashed to the same remainder (% ${cfg.lockerCount}), Separate Chaining linked them cleanly in one bucket list so lookups still jump directly there!`
            : `When home slot Key % ${cfg.lockerCount} was full, Linear Probing stepped forward ((slot + 1) % ${cfg.lockerCount}) consistently on both stash and escape!`,
        replaySummary: [
          `Hash Rule Used: slot = key % ${cfg.lockerCount} (${cfg.mode})`,
          `Stash: ${cfg.stashKeys.length} keys • Escape Lookups: ${cfg.escapeKeys.length} keys`,
          `Collisions Resolved: ${nextCollisions} • Accuracy: ${mistakes} misses (max x${nextMax})`,
        ],
        codeSnippets: {
          python: `class HashLockers:
    def __init__(self, size=7):
        self.size = size
        self.buckets = [[] for _ in range(size)]

    def put(self, key):
        slot = key % self.size
        if key not in self.buckets[slot]:
            self.buckets[slot].append(key)

    def get(self, key):
        slot = key % self.size
        return key in self.buckets[slot]`,
          javascript: `class LinearProbeVault {
  constructor(size = 8) {
    this.table = Array(size).fill(null);
  }
  put(key) {
    let idx = key % this.table.length;
    while (this.table[idx] !== null && this.table[idx] !== key) {
      idx = (idx + 1) % this.table.length;
    }
    this.table[idx] = key;
  }
}`,
          cpp: `int putLinearProbe(vector<int>& table, int key) {
  int n = table.size();
  int idx = key % n;
  while (table[idx] != -1 && table[idx] != key) {
    idx = (idx + 1) % n;
  }
  table[idx] = key;
  return idx;
}`,
        },
        relatedProblem: {
          slug: "pair-sum-indices",
          title: "Pair Sum Indices",
          difficulty: "Easy",
        },
      });
    }
  };

  return (
    <SharedGameShell
      gameId="locker-heist"
      title="Locker Heist"
      emoji="🔐"
      accentGradient="from-teal-600 via-emerald-600 to-cyan-600"
      tutorialShort={
        cfg.mode === "direct"
          ? `1) Take each golden Key and compute Key % ${cfg.lockerCount}. 2) Tap that exact locker to stash it in O(1), then snatch requested keys during Escape!`
          : cfg.mode === "chaining"
          ? `Compute Key % ${cfg.lockerCount}. Two keys may hit the SAME locker—tap it anyway to hook them onto its Chain Rack!`
          : `Compute Key % ${cfg.lockerCount}. Each steel locker holds ONLY 1 key—if full, probe forward (+1, wrapping around) to the next open slot!`
      }
      controlsHint={`Vault Formula: Locker = Key % ${cfg.lockerCount} (${
        cfg.mode === "direct"
          ? "Direct O(1)"
          : cfg.mode === "chaining"
          ? "Chaining on Collision"
          : "Linear Probe +1 if Full"
      })`}
      difficulty={difficulty}
      onDifficultyChange={resetGame}
      onRetry={() => resetGame(difficulty)}
      score={score}
      combo={combo}
      maxCombo={maxCombo}
      hudMetricLabel={`🚨 ${timeLeft}s alarm • mod ${cfg.lockerCount}`}
      wonData={wonData}
      lostReason={lostReason}
      duelLabel={duelLabel}
    >
      <div className="space-y-5 rounded-3xl border border-emerald-500/30 bg-slate-950/90 p-5 shadow-2xl sm:p-6">
        {/* Top Vault Status + Active Key Card */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/80 p-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-black uppercase">
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5",
                  phase === "stash"
                    ? "bg-teal-500/20 text-teal-300"
                    : "animate-pulse bg-rose-500/25 text-rose-300"
                )}
              >
                {phase === "stash" ? "Phase 1 • Stash Keys" : "Phase 2 • Escape Lookup!"}
              </span>
              <span className="text-slate-400">
                {phase === "stash"
                  ? `${queueIdx + 1}/${cfg.stashKeys.length}`
                  : `${queueIdx + 1}/${cfg.escapeKeys.length}`}
              </span>
            </div>
            <p className="text-sm font-medium text-slate-200">{feedback}</p>
          </div>

          {activeKey !== undefined && !wonData && !lostReason && (
            <motion.div
              key={`${phase}-${activeKey}`}
              initial={{ scale: 0.85, rotate: -4 }}
              animate={{ scale: 1, rotate: 0 }}
              className={cn(
                "flex items-center gap-3 rounded-2xl border-2 px-4 py-2.5 shadow-lg",
                phase === "stash"
                  ? "border-amber-400/70 bg-amber-500/15"
                  : "border-rose-400/70 bg-rose-500/15"
              )}
            >
              <span className="text-2xl">{phase === "stash" ? "🔑" : "💰"}</span>
              <div>
                <div className="font-mono text-[10px] uppercase text-slate-300">
                  {phase === "stash" ? "Incoming Key" : "Grab Key Now"}
                </div>
                <div className="font-mono text-2xl font-black text-white">
                  #{activeKey}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/80 px-2.5 py-1 font-mono text-[11px] text-cyan-300">
                % {cfg.lockerCount} = ?
              </div>
            </motion.div>
          )}
        </div>

        {/* Locker Bank Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {lockers.map((bucket, idx) => {
            const flashed = lastFlashSlot?.idx === idx;
            const hasActiveInEscape =
              phase === "escape" &&
              activeKey !== undefined &&
              bucket.includes(activeKey);
            return (
              <motion.button
                key={idx}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => handleLockerClick(idx)}
                className={cn(
                  "relative flex min-h-[112px] cursor-pointer flex-col justify-between rounded-2xl border-2 p-3 text-left transition-colors",
                  flashed && lastFlashSlot?.ok
                    ? "border-emerald-400 bg-emerald-500/20"
                    : flashed && !lastFlashSlot?.ok
                    ? "border-rose-500 bg-rose-500/20"
                    : bucket.length > 1
                    ? "border-amber-400/60 bg-amber-500/10 hover:border-amber-300"
                    : bucket.length === 1
                    ? "border-cyan-400/45 bg-cyan-500/10 hover:border-cyan-300"
                    : "border-slate-700 bg-slate-900/75 hover:border-emerald-400/60"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-slate-950 px-2 py-0.5 font-mono text-xs font-black text-emerald-300">
                    Locker [{idx}]
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {bucket.length === 0
                      ? "OPEN"
                      : bucket.length === 1
                      ? "1 KEY"
                      : `${bucket.length} CHAIN`}
                  </span>
                </div>

                {/* Keys stored inside this bucket */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <AnimatePresence>
                    {bucket.map((k, kIdx) => (
                      <React.Fragment key={k}>
                        {kIdx > 0 && (
                          <span className="font-mono text-xs font-bold text-amber-300">
                            →
                          </span>
                        )}
                        <motion.span
                          initial={{ scale: 0.6, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.5, opacity: 0 }}
                          className={cn(
                            "rounded-lg px-2 py-1 font-mono text-xs font-black",
                            hasActiveInEscape && k === activeKey
                              ? "border border-rose-300 bg-rose-500/30 text-white"
                              : "bg-slate-800 text-amber-300"
                          )}
                        >
                          #{k}
                        </motion.span>
                      </React.Fragment>
                    ))}
                  </AnimatePresence>
                  {bucket.length === 0 && (
                    <span className="font-mono text-xs text-slate-600">
                      — empty —
                    </span>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </SharedGameShell>
  );
}
