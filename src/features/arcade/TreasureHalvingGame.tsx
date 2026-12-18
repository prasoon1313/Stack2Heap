"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  Coins,
  Flame,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useArcadeStore } from "@/lib/stores/arcadeStore";
import {
  playChestFanfare,
  playChestMiss,
  playSliceSpark,
  playTorchOut,
} from "./sound";
import { cn } from "@/lib/utils";

interface LevelConfig {
  id: string;
  label: string;
  subtitle: string;
  count: number;
  sorted: boolean;
  maxTorch: number;
  xpReward: number;
  isBoss?: boolean;
  isDaily?: boolean;
}

const LEVELS: LevelConfig[] = [
  {
    id: "stage-1-cavern",
    label: "Stage 1 • Sunny Cavern",
    subtitle: "10 scrambled chests. Tap to find the gem!",
    count: 10,
    sorted: false,
    maxTorch: 8,
    xpReward: 100,
  },
  {
    id: "stage-2-crypt",
    label: "Stage 2 • Tangled Crypt",
    subtitle: "36 scrambled chests, only 6 torch swings...",
    count: 36,
    sorted: false,
    maxTorch: 6,
    xpReward: 120,
  },
  {
    id: "stage-3-vault",
    label: "Stage 3 • Sorted Vault",
    subtitle: "100 ordered chests. Use temperature clues!",
    count: 100,
    sorted: true,
    maxTorch: 7,
    xpReward: 250,
  },
  {
    id: "stage-4-boss",
    label: "Boss • Dragon Vault",
    subtitle: "1,000 ordered chests. Crack it in 10 swings!",
    count: 1000,
    sorted: true,
    maxTorch: 10,
    xpReward: 500,
    isBoss: true,
  },
];

function buildDailyLevel(): LevelConfig {
  return {
    id: `daily-${new Date().toISOString().slice(0, 10)}`,
    label: "Daily Vault Challenge",
    subtitle: "500 ordered chests. Today's seed • 9 swings!",
    count: 500,
    sorted: true,
    maxTorch: 9,
    xpReward: 300,
    isDaily: true,
  };
}

function seededPickTarget(seedStr: string, max: number): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const n = ((h >>> 0) % Math.max(1, max - 2)) + 2; // Avoid trivial 1
  return Math.min(max, Math.max(1, n));
}

function buildShuffledValues(count: number, seedNum: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i + 1);
  let s = seedNum >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}

interface MoveRecord {
  step: number;
  picked: number;
  verdict: "found" | "too-low" | "too-high" | "miss";
  eliminatedCount: number;
  rangeAfter: [number, number];
}

const BINARY_CODE_SNIPPETS: Record<"python" | "javascript" | "cpp", string> = {
  python: `def find_treasure(chests, target):
    lo, hi = 0, len(chests) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if chests[mid] == target:
            return mid
        elif chests[mid] < target:
            lo = mid + 1   # Cut left half!
        else:
            hi = mid - 1   # Cut right half!`,
  javascript: `function findTreasure(chests, target) {
  let lo = 0, hi = chests.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (chests[mid] === target) return mid;
    if (chests[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
}`,
  cpp: `int findTreasure(vector<int>& chests, int target) {
  int lo = 0, hi = (int)chests.size() - 1;
  while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (chests[mid] == target) return mid;
    if (chests[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
};

export function TreasureHalvingGame({
  startDaily = false,
}: {
  startDaily?: boolean;
}) {
  const xp = useArcadeStore((s) => s.xp);
  const streakDays = useArcadeStore((s) => s.streakDays);
  const soundOn = useArcadeStore((s) => s.soundOn);
  const setSoundOn = useArcadeStore((s) => s.setSoundOn);
  const recordLevelWin = useArcadeStore((s) => s.recordLevelWin);
  const completedLevels = useArcadeStore((s) => s.completedLevels);

  const [levelIdx, setLevelIdx] = React.useState(startDaily ? -1 : 0);
  const [runSeed, setRunSeed] = React.useState(1);

  const level: LevelConfig = React.useMemo(
    () => (levelIdx === -1 ? buildDailyLevel() : LEVELS[levelIdx] ?? LEVELS[0]),
    [levelIdx]
  );

  const target = React.useMemo(() => {
    if (level.isDaily) return seededPickTarget(level.id, level.count);
    return seededPickTarget(`${level.id}-${runSeed}`, level.count);
  }, [level, runSeed]);

  const shuffledOrder = React.useMemo(
    () =>
      level.sorted
        ? Array.from({ length: level.count }, (_, i) => i + 1)
        : buildShuffledValues(level.count, runSeed * 9176 + level.count),
    [level, runSeed]
  );

  const [lo, setLo] = React.useState(1);
  const [hi, setHi] = React.useState(level.count);
  const [torchLeft, setTorchLeft] = React.useState(level.maxTorch);
  const [openedMisses, setOpenedMisses] = React.useState<number[]>([]);
  const [moves, setMoves] = React.useState<MoveRecord[]>([]);
  const [status, setStatus] = React.useState<"playing" | "won" | "out">("playing");
  const [clueBanner, setClueBanner] = React.useState<string>(
    "Tap any chest before the torch burns out!"
  );
  const [sliderPick, setSliderPick] = React.useState<number>(
    Math.ceil(level.count / 2)
  );
  const [lastAwardedXp, setLastAwardedXp] = React.useState(0);
  const [streakMsg, setStreakMsg] = React.useState("");
  const [codeLang, setCodeLang] = React.useState<"python" | "javascript" | "cpp">(
    "python"
  );
  const [replayIdx, setReplayIdx] = React.useState<number | null>(null);

  const startLevel = React.useCallback((nextIdx: number, nextSeed = 1) => {
    const cfg = nextIdx === -1 ? buildDailyLevel() : LEVELS[nextIdx] ?? LEVELS[0];
    setLevelIdx(nextIdx);
    setRunSeed(nextSeed);
    setLo(1);
    setHi(cfg.count);
    setTorchLeft(cfg.maxTorch);
    setOpenedMisses([]);
    setMoves([]);
    setStatus("playing");
    setClueBanner(
      cfg.sorted
        ? "Chests are ordered! Open one and follow the temperature clue."
        : "Tap any chest to hunt for the hidden gem!"
    );
    setSliderPick(Math.ceil(cfg.count / 2));
    setLastAwardedXp(0);
    setStreakMsg("");
    setReplayIdx(null);
  }, []);

  // Live replay animation timer
  React.useEffect(() => {
    if (replayIdx === null) return;
    if (replayIdx >= moves.length) {
      const endTimer = setTimeout(() => setReplayIdx(null), 1200);
      return () => clearTimeout(endTimer);
    }
    const timer = setTimeout(() => {
      setReplayIdx((r) => (r === null ? null : r + 1));
    }, 850);
    return () => clearTimeout(timer);
  }, [replayIdx, moves.length]);

  const handleOpenChest = (chestNum: number) => {
    if (status !== "playing") return;
    if (level.sorted && (chestNum < lo || chestNum > hi)) return;
    if (!level.sorted && openedMisses.includes(chestNum)) return;

    const nextTorch = torchLeft - 1;
    const stepNum = moves.length + 1;

    if (chestNum === target) {
      const rec: MoveRecord = {
        step: stepNum,
        picked: chestNum,
        verdict: "found",
        eliminatedCount: hi - lo,
        rangeAfter: [chestNum, chestNum],
      };
      setMoves((m) => [...m, rec]);
      setTorchLeft(nextTorch);
      setStatus("won");
      setClueBanner(`💎 Treasure cracked on Chest #${chestNum}!`);
      playChestFanfare(soundOn);

      const bonus = nextTorch * 15;
      const totalXp = level.xpReward + bonus;
      const res = recordLevelWin({
        levelKey: level.id,
        movesUsed: stepNum,
        xpEarned: totalXp,
        isDaily: level.isDaily,
      });
      setLastAwardedXp(totalXp);
      setStreakMsg(res.welcomeStreakNote);
      return;
    }

    if (!level.sorted) {
      const rec: MoveRecord = {
        step: stepNum,
        picked: chestNum,
        verdict: "miss",
        eliminatedCount: 1,
        rangeAfter: [1, level.count],
      };
      setMoves((m) => [...m, rec]);
      setOpenedMisses((prev) => [...prev, chestNum]);
      setTorchLeft(nextTorch);

      if (nextTorch <= 0) {
        setStatus("out");
        setClueBanner("🔥 Torch burned out! Random guessing took too long.");
        playTorchOut(soundOn);
      } else {
        setClueBanner(
          level.count > 12
            ? `Empty chest #${chestNum}! Still ${level.count - stepNum} left...`
            : `Empty chest #${chestNum} — keep hunting!`
        );
        playChestMiss(soundOn);
      }
      return;
    }

    // Sorted mode: clue + halve range
    let nextLo = lo;
    let nextHi = hi;
    let eliminated = 0;
    let verdict: "too-low" | "too-high" = "too-low";

    if (chestNum < target) {
      verdict = "too-low";
      eliminated = chestNum - lo + 1;
      nextLo = chestNum + 1;
      setClueBanner(`🔥 #${chestNum} is TOO COLD — go HIGHER (${nextLo}..${nextHi})!`);
    } else {
      verdict = "too-high";
      eliminated = hi - chestNum + 1;
      nextHi = chestNum - 1;
      setClueBanner(`❄️ #${chestNum} is TOO HIGH — go LOWER (${nextLo}..${nextHi})!`);
    }

    const rec: MoveRecord = {
      step: stepNum,
      picked: chestNum,
      verdict,
      eliminatedCount: eliminated,
      rangeAfter: [nextLo, nextHi],
    };

    setMoves((m) => [...m, rec]);
    setLo(nextLo);
    setHi(nextHi);
    setSliderPick(Math.floor((nextLo + nextHi) / 2));
    setTorchLeft(nextTorch);

    if (nextTorch <= 0) {
      setStatus("out");
      setClueBanner("🔥 Out of torch fuel! Tip: aim right for the middle chest.");
      playTorchOut(soundOn);
    } else {
      playSliceSpark(soundOn, (nextHi - nextLo + 1) / level.count);
    }
  };

  const remaining = hi - lo + 1;
  const torchPct = Math.max(0, Math.round((torchLeft / level.maxTorch) * 100));
  const midSuggestion = Math.floor((lo + hi) / 2);

  // Active replay frame bounds
  const activeReplayRange: [number, number] =
    replayIdx !== null && replayIdx > 0 && moves[replayIdx - 1]
      ? moves[replayIdx - 1].rangeAfter
      : [1, level.count];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      {/* Top Arcade HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-slate-950 via-indigo-950/90 to-slate-950 p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            href="/arcade"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Arcade
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg">💎</span>
              <h1 className="text-base font-extrabold tracking-tight sm:text-lg">
                Treasure Halving
              </h1>
            </div>
            <p className="text-[11px] text-amber-200/80">{level.label}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/arcade#vault"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-400/15 px-3 py-1 font-mono text-xs font-bold text-amber-300 hover:bg-amber-400/25"
          >
            <Coins className="h-3.5 w-3.5" />
            {xp} XP
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-1 font-mono text-xs font-semibold text-cyan-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {streakDays}d Streak
          </span>
          <button
            type="button"
            onClick={() => setSoundOn(!soundOn)}
            className="rounded-full border border-white/15 bg-white/10 p-2 text-slate-200 hover:text-cyan-300 cursor-pointer"
            aria-label="Toggle sound effects"
          >
            {soundOn ? (
              <Volume2 className="h-4 w-4 text-cyan-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>
        </div>
      </div>

      {/* Stage Selector Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {LEVELS.map((lv, i) => {
          const done = completedLevels.includes(lv.id);
          const active = levelIdx === i;
          return (
            <button
              key={lv.id}
              type="button"
              onClick={() => startLevel(i, 1)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer",
                active
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-300 shadow-sm"
                  : done
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
              <span>{lv.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => startLevel(-1, 1)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer",
            levelIdx === -1
              ? "border-amber-400 bg-amber-500/20 text-amber-300"
              : "border-amber-500/30 bg-amber-500/5 text-amber-300/80 hover:border-amber-400"
          )}
        >
          <Trophy className="h-3.5 w-3.5" />
          Daily (+300 XP)
        </button>
      </div>

      {/* Main Arena Card */}
      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-500/30 bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 p-5 text-white shadow-2xl sm:p-7">
        {/* Torchlight Meter & Clue Banner */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-amber-300">
                {level.subtitle}
              </div>
              <div className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {clueBanner}
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-slate-950/75 px-3.5 py-2">
              <Flame
                className={cn(
                  "h-5 w-5",
                  torchLeft <= 2
                    ? "animate-bounce text-rose-400"
                    : "animate-pulse text-amber-400"
                )}
              />
              <div>
                <div className="font-mono text-xs font-bold text-amber-300">
                  Torch: {torchLeft} / {level.maxTorch}
                </div>
                <div className="mt-1 h-2 w-28 overflow-hidden rounded-full bg-slate-800">
                  <motion.div
                    animate={{ width: `${torchPct}%` }}
                    className={cn(
                      "h-full rounded-full",
                      torchLeft <= 2
                        ? "bg-gradient-to-r from-rose-500 to-orange-400"
                        : "bg-gradient-to-r from-amber-400 to-yellow-300"
                    )}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Live Heat Strip for Sorted Modes (Always Visible) */}
          {level.sorted && (
            <div className="space-y-1.5 rounded-2xl border border-cyan-500/25 bg-slate-950/60 p-3">
              <div className="flex items-center justify-between font-mono text-[11px] text-cyan-300">
                <span>
                  Active Range: #{lo} .. #{hi}
                </span>
                <span>{remaining} chests alive</span>
              </div>
              <div className="relative h-5 w-full overflow-hidden rounded-full bg-slate-800/90">
                <motion.div
                  animate={{
                    left: `${((lo - 1) / level.count) * 100}%`,
                    width: `${Math.max(1.5, (remaining / level.count) * 100)}%`,
                  }}
                  transition={{ type: "spring", stiffness: 220, damping: 24 }}
                  className="absolute inset-y-0 rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 shadow-[0_0_16px_rgba(34,211,238,0.65)]"
                />
              </div>
            </div>
          )}

          {/* Chest Board (Direct Taps for <= 100 chests OR Range <= 48 in Boss Mode) */}
          {status === "playing" && (
            <>
              {(!level.sorted || remaining <= 48 || level.count <= 100) ? (
                <div
                  className={cn(
                    "grid gap-2 pt-2",
                    level.count <= 10
                      ? "grid-cols-5"
                      : level.count <= 36
                      ? "grid-cols-6 sm:grid-cols-9"
                      : "grid-cols-5 sm:grid-cols-10"
                  )}
                >
                  {shuffledOrder
                    .filter((num) => !level.sorted || (num >= lo && num <= hi))
                    .map((chestNum) => {
                      const missed = openedMisses.includes(chestNum);
                      return (
                        <motion.button
                          key={chestNum}
                          layout
                          whileHover={missed ? undefined : { scale: 1.07, y: -2 }}
                          whileTap={missed ? undefined : { scale: 0.94 }}
                          disabled={missed}
                          onClick={() => handleOpenChest(chestNum)}
                          className={cn(
                            "flex flex-col items-center justify-center rounded-xl border-2 py-2.5 font-mono text-xs font-bold transition-colors cursor-pointer",
                            missed
                              ? "border-rose-500/30 bg-rose-950/30 text-rose-400/60 cursor-not-allowed"
                              : level.sorted
                              ? "border-cyan-400/50 bg-gradient-to-b from-sky-900/70 to-indigo-950 text-cyan-100 hover:border-amber-400 hover:from-amber-500/30"
                              : "border-amber-400/45 bg-gradient-to-b from-amber-900/40 to-slate-900 text-amber-200 hover:border-amber-300"
                          )}
                        >
                          <span className="text-base leading-none">
                            {missed ? "💨" : "🧰"}
                          </span>
                          <span className="mt-1">
                            {level.sorted
                              ? `#${chestNum}`
                              : missed
                              ? `#${chestNum}`
                              : "?"}
                          </span>
                        </motion.button>
                      );
                    })}
                </div>
              ) : (
                /* Mobile-Friendly Boss / 500-1000 Chest Tactile Control Dial */
                <div className="space-y-4 rounded-2xl border border-cyan-400/30 bg-slate-950/75 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-300">
                      Too many chests to list! Pick a chest number below:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenChest(midSuggestion)}
                      className="rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2 font-mono text-xs font-extrabold text-slate-950 shadow-lg hover:scale-105 transition-transform cursor-pointer"
                    >
                      ⚡ Open Exact Middle (#{midSuggestion})
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min={lo}
                      max={hi}
                      value={Math.min(hi, Math.max(lo, sliderPick))}
                      onChange={(e) => setSliderPick(Number(e.target.value))}
                      aria-label="Choose chest number"
                      className="h-3 flex-1 cursor-pointer accent-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenChest(Math.min(hi, Math.max(lo, sliderPick)))
                      }
                      className="min-w-[130px] rounded-xl border-2 border-amber-400 bg-amber-400/20 px-4 py-2.5 font-mono text-sm font-extrabold text-amber-200 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      Open #{Math.min(hi, Math.max(lo, sliderPick))}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Torch Burned Out (Struggle Moment -> Invite to Sorted Level!) */}
          <AnimatePresence>
            {status === "out" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-2xl border border-rose-400/40 bg-rose-950/40 p-6 text-center space-y-4"
              >
                <div className="text-3xl">💨🔥</div>
                <h2 className="text-xl font-extrabold text-white">
                  {level.sorted
                    ? "Close! Aim right for the middle next time."
                    : "Random searching feels impossible!"}
                </h2>
                <p className="mx-auto max-w-lg text-sm text-rose-100/90">
                  {level.sorted
                    ? `The gem was hiding in Chest #${target}. Clicking near the midpoint cuts the remaining chests in half every swing.`
                    : `With ${level.count} scrambled chests and ${level.maxTorch} swings, brute force depends purely on luck. What if the chests were SORTED?`}
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => startLevel(levelIdx, runSeed + 1)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry Stage
                  </button>
                  {!level.sorted && (
                    <button
                      type="button"
                      onClick={() => startLevel(2, 1)}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-2 text-xs font-extrabold text-slate-950 shadow-lg hover:scale-105 transition-transform cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4" />
                      Try Sorted Vault (Stage 3) →
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Victory Screen: Concept Reveal + Replay + Code + 1 Related Problem */}
          <AnimatePresence>
            {status === "won" && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5 rounded-2xl border border-emerald-400/40 bg-emerald-950/25 p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-emerald-400/20 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                      <Trophy className="h-3.5 w-3.5" />+{lastAwardedXp} XP Earned •{" "}
                      {streakMsg}
                    </div>
                    <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      {level.sorted
                        ? "You just used Binary Search!"
                        : "Nice luck! Ready for the real trick?"}
                    </h2>
                    <p className="mt-1 text-sm text-emerald-100/85">
                      {level.sorted
                        ? `You cracked #${target} out of ${level.count} chests in just ${moves.length} swings by throwing away half the search space each move!`
                        : `You found #${target} in ${moves.length} swings—now see what happens when 36 or 100 chests make random clicking fail.`}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startLevel(levelIdx, runSeed + 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Replay
                    </button>
                    {levelIdx >= 0 && levelIdx < LEVELS.length - 1 && (
                      <button
                        type="button"
                        onClick={() => startLevel(levelIdx + 1, 1)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-5 py-2 text-xs font-extrabold text-slate-950 shadow-lg hover:scale-105 transition-transform cursor-pointer"
                      >
                        Next: {LEVELS[levelIdx + 1].label} →
                      </button>
                    )}
                  </div>
                </div>

                {/* Sorted Discovery Deep Package: Replay + Code + 1 Problem */}
                {level.sorted && (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {/* Move Replay */}
                    <div className="space-y-3 rounded-xl border border-white/10 bg-slate-950/70 p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-cyan-300 uppercase">
                          Your Move Replay ({moves.length} moves)
                        </span>
                        <button
                          type="button"
                          onClick={() => setReplayIdx(0)}
                          className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/30 cursor-pointer"
                        >
                          <Play className="h-3 w-3" />
                          Play Replay
                        </button>
                      </div>

                      {/* Mini Replay Bar */}
                      <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <motion.div
                          animate={{
                            left: `${((activeReplayRange[0] - 1) / level.count) * 100}%`,
                            width: `${Math.max(
                              2,
                              ((activeReplayRange[1] - activeReplayRange[0] + 1) /
                                level.count) *
                                100
                            )}%`,
                          }}
                          className="absolute inset-y-0 rounded-full bg-cyan-400"
                        />
                      </div>

                      <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px]">
                        {moves.map((m, idx) => (
                          <div
                            key={m.step}
                            className={cn(
                              "flex items-center justify-between rounded-lg px-2.5 py-1.5",
                              replayIdx !== null && idx === replayIdx - 1
                                ? "bg-cyan-500/25 text-white ring-1 ring-cyan-400"
                                : "bg-white/5 text-slate-300"
                            )}
                          >
                            <span>
                              #{m.step}: Picked{" "}
                              <strong className="text-cyan-300">
                                {m.picked}
                              </strong>{" "}
                              (
                              {m.verdict === "found"
                                ? "FOUND 💎"
                                : m.verdict === "too-low"
                                ? "Too Low →"
                                : "← Too High"}
                              )
                            </span>
                            <span className="text-emerald-300">
                              -{m.eliminatedCount}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Clean Algorithm Code + 1 Related Problem */}
                    <div className="space-y-3 rounded-xl border border-white/10 bg-slate-950/70 p-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-300 uppercase">
                          <Code2 className="h-3.5 w-3.5" />
                          The Code Behind Your Moves
                        </span>
                        <div className="flex gap-1 font-mono text-[10px]">
                          {(["python", "javascript", "cpp"] as const).map(
                            (lg) => (
                              <button
                                key={lg}
                                type="button"
                                onClick={() => setCodeLang(lg)}
                                className={cn(
                                  "rounded px-2 py-0.5 cursor-pointer",
                                  codeLang === lg
                                    ? "bg-cyan-400 font-bold text-slate-950"
                                    : "bg-white/10 text-slate-300"
                                )}
                              >
                                {lg}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-cyan-100">
                        {BINARY_CODE_SNIPPETS[codeLang]}
                      </pre>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3">
                        <div className="text-xs">
                          <div className="font-bold text-white">
                            One Related Easy Problem
                          </div>
                          <div className="text-cyan-200/80">
                            Sorted Index Finder (Exact same rule!)
                          </div>
                        </div>
                        <Link
                          href="/problems/classic-binary-search"
                          className="rounded-lg bg-cyan-400 px-3.5 py-2 font-mono text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
                        >
                          Solve Now →
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
