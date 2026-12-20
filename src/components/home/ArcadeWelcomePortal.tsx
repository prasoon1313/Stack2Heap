"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Flame,
  Gamepad2,
  Lightbulb,
  Play,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Terminal,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { useArcadeStore } from "@/lib/stores/arcadeStore";
import {
  playChestFanfare,
  playChestMiss,
  playComboPop,
  playSliceSpark,
  playTorchOut,
} from "@/features/arcade/sound";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STAGE_TABS = [
  { id: 0, badge: "STAGE 1", title: "Why DSA Matters", short: "Importance" },
  { id: 1, badge: "STAGE 2", title: "Why Solve Problems", short: "CSE Edge" },
  { id: 2, badge: "STAGE 3", title: "How to Relate It", short: "Real Life" },
  { id: 3, badge: "STAGE 4", title: "Play, Don't Cram", short: "Mini Game" },
] as const;

const LOAD_STEPS = [
  { n: 100, label: "100", slowOps: "10K ops", fastOps: "660 ops", slowMs: "1 ms", fastMs: "<1 ms", crashes: false },
  { n: 10_000, label: "10K", slowOps: "100M ops", fastOps: "130K ops", slowMs: "950 ms", fastMs: "2 ms", crashes: false },
  { n: 100_000, label: "100K", slowOps: "10B ops", fastOps: "1.6M ops", slowMs: "98 sec (TLE)", fastMs: "9 ms", crashes: true },
  { n: 1_000_000, label: "1M", slowOps: "1T ops", fastOps: "20M ops", slowMs: "2.7 hrs (CRASH)", fastMs: "18 ms", crashes: true },
];

const CSE_CARTRIDGES = [
  {
    id: "oa",
    title: "Crack OA & Tech Rounds",
    emoji: "🎯",
    syntaxTrap: "Stuck writing nested loops that hit Time Limit Exceeded on hidden tests (N = 10⁵).",
    dsaUnlock: "Constraint clue → Sliding Window / Hash Map passes all hidden cases in O(n).",
    boost: "+30% Interview Readiness",
  },
  {
    id: "speed",
    title: "Build Apps That Scale",
    emoji: "🚀",
    syntaxTrap: "App freezes searching 50,000 nearby riders on every tap.",
    dsaUnlock: "Min-Heap picks top-K closest riders in O(log n) — zero lag on phones.",
    boost: "+35% System Speed",
  },
  {
    id: "debug",
    title: "Stop Guessing, Start Thinking",
    emoji: "🧠",
    syntaxTrap: "Copying snippets without knowing why recursion crashes your Call Stack.",
    dsaUnlock: "Mental models make Memory, Stacks, Trees & APIs crystal clear from first principles.",
    boost: "+35% Problem Intuition",
  },
];

const XRAY_APPS = [
  {
    id: "maps",
    app: "Google Maps Route",
    icon: "🗺️",
    clue: "Finds fastest road around traffic",
    dsa: "Graph + Dijkstra",
    color: "from-cyan-500/20 to-sky-500/10 border-cyan-400/50 text-cyan-300",
    visual: ["Home", "→ 4m →", "Main Rd", "→ 6m →", "Campus"],
  },
  {
    id: "undo",
    app: "Ctrl + Z & Browser Back",
    icon: "↩️",
    clue: "Last action undone first",
    dsa: "Stack (LIFO)",
    color: "from-violet-500/20 to-fuchsia-500/10 border-violet-400/50 text-violet-300",
    visual: ["[Top] Edit #3", "Edit #2", "Edit #1"],
  },
  {
    id: "search",
    app: "Swiggy / Insta Search",
    icon: "🔍",
    clue: "Instant suggestions per keystroke",
    dsa: "Trie (Prefix Tree)",
    color: "from-emerald-500/20 to-teal-500/10 border-emerald-400/50 text-emerald-300",
    visual: ["s → t", "st → a", "stack / star"],
  },
  {
    id: "queue",
    app: "Canteen / Print Spooler",
    icon: "🎟️",
    clue: "First request in, first served",
    dsa: "Queue (FIFO)",
    color: "from-amber-500/20 to-orange-500/10 border-amber-400/50 text-amber-300",
    visual: ["Order #1 →", "Order #2 →", "Order #3"],
  },
];

const CHEST_COUNT = 16;
const TARGET_CHEST = 11;
const MAX_CHEST_TRIES = 4;

export function ArcadeWelcomePortal() {
  const prefersReducedMotion = useReducedMotion();
  const recordLevelWin = useArcadeStore((s) => s.recordLevelWin);

  // Open automatically every time someone visits `/`
  const [open, setOpen] = React.useState(true);
  const [stage, setStage] = React.useState(0);
  const [soundOn, setSoundOn] = React.useState(false);

  // Stage 1: Lag Boss Race state
  const [loadIdx, setLoadIdx] = React.useState(2); // Default 100K to show dramatic win
  const [raceRunId, setRaceRunId] = React.useState(0);
  const [raceActive, setRaceActive] = React.useState(false);
  const [stage1Cleared, setStage1Cleared] = React.useState(false);

  // Stage 2: CSE Cartridges state
  const [activeCartridges, setActiveCartridges] = React.useState<string[]>(["oa"]);

  // Stage 3: Real-Life X-Ray state
  const [xrayOpened, setXrayOpened] = React.useState<string[]>(["maps"]);

  // Stage 4: Playable 16-Chest Binary Search Duel
  const [targetChest, setTargetChest] = React.useState(TARGET_CHEST);
  const [lo, setLo] = React.useState(1);
  const [hi, setHi] = React.useState(CHEST_COUNT);
  const [triedChests, setTriedChests] = React.useState<number[]>([]);
  const [chestFeedback, setChestFeedback] = React.useState<string>(
    `Pick a chest! Hint: look right in the middle (${Math.floor((1 + CHEST_COUNT) / 2)}).`
  );
  const [stage4Won, setStage4Won] = React.useState(false);
  const [stage4Lost, setStage4Lost] = React.useState(false);
  const [syncedArcadeXp, setSyncedArcadeXp] = React.useState(false);

  // Listen for hero "Replay Opening Arcade" button event
  React.useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("s2h:open-welcome-arcade", onOpen);
    return () => window.removeEventListener("s2h:open-welcome-arcade", onOpen);
  }, []);

  // Keyboard shortcuts: Escape to enter site, Left/Right arrows between stages
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      } else if (e.key === "ArrowRight") {
        setStage((s) => Math.min(3, s + 1));
      } else if (e.key === "ArrowLeft") {
        setStage((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const xp =
    (stage1Cleared ? 50 : 25) +
    Math.min(50, activeCartridges.length * 20) +
    Math.min(50, xrayOpened.length * 15) +
    (stage4Won ? 50 : 0);

  const loadSpec = LOAD_STEPS[loadIdx];

  const triggerRace = () => {
    setRaceActive(true);
    setRaceRunId((r) => r + 1);
    setStage1Cleared(true);
    playComboPop(soundOn, loadIdx + 1);
  };

  const toggleCartridge = (id: string) => {
    playComboPop(soundOn, 2);
    setActiveCartridges((prev) =>
      prev.includes(id) ? prev : [...prev, id]
    );
  };

  const scanApp = (id: string) => {
    playSliceSpark(soundOn, 0.5);
    setXrayOpened((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const resetMiniGame = () => {
    const candidates = [5, 6, 7, 10, 11, 12, 13, 14];
    const nextTarget =
      candidates[Math.floor(Math.random() * candidates.length)] ?? 11;
    setTargetChest(nextTarget);
    setLo(1);
    setHi(CHEST_COUNT);
    setTriedChests([]);
    setStage4Won(false);
    setStage4Lost(false);
    setChestFeedback(`Fresh dungeon! Find Gold Chest #? in ${MAX_CHEST_TRIES} clicks or less.`);
  };

  const pickChest = (num: number) => {
    if (stage4Won || stage4Lost || num < lo || num > hi) return;
    const nextTries = [...triedChests, num];
    setTriedChests(nextTries);

    if (num === targetChest) {
      setStage4Won(true);
      setLo(num);
      setHi(num);
      setChestFeedback(
        `GOLD FOUND in ${nextTries.length} click${nextTries.length > 1 ? "s" : ""}! Half-elimination just turned 16 doors into ${nextTries.length}!`
      );
      playChestFanfare(soundOn);
      if (!syncedArcadeXp) {
        setSyncedArcadeXp(true);
        recordLevelWin({
          levelKey: "welcome-quest:starter",
          movesUsed: nextTries.length,
          xpEarned: 50,
          stars: 3,
          combo: nextTries.length,
        });
      }
      return;
    }

    if (nextTries.length >= MAX_CHEST_TRIES) {
      setStage4Lost(true);
      setChestFeedback(
        `Torch burned out! Secret chest was #${targetChest}. Tip: always click the exact middle chest!`
      );
      playTorchOut(soundOn);
      return;
    }

    if (num < targetChest) {
      const nextLo = num + 1;
      setLo(nextLo);
      setChestFeedback(
        `Chest #${num} is too LOW! Eliminated 1..${num}. Search [${nextLo}..${hi}]!`
      );
      playSliceSpark(soundOn, (hi - nextLo + 1) / CHEST_COUNT);
    } else {
      const nextHi = num - 1;
      setHi(nextHi);
      setChestFeedback(
        `Chest #${num} is too HIGH! Eliminated ${num}..${CHEST_COUNT}. Search [${lo}..${nextHi}]!`
      );
      playSliceSpark(soundOn, (nextHi - lo + 1) / CHEST_COUNT);
    }
    if (nextTries.length === 1 && num !== Math.floor((1 + CHEST_COUNT) / 2)) {
      playChestMiss(soundOn);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stack2Heap Interactive DSA Welcome Arcade"
      className="fixed inset-0 z-50 overflow-y-auto bg-[#050816]/98 text-slate-100 backdrop-blur-md"
    >
      {/* Animated Neon Arcade Grid Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute -bottom-32 right-1/4 h-96 w-96 rounded-full bg-violet-600/15 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #8b5cf6 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
      </div>

      <div className="relative mx-auto flex min-h-full max-w-5xl flex-col justify-between px-4 py-5 sm:px-6 lg:py-8">
        {/* Top Arcade Cabinet HUD */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/30 bg-slate-950/85 px-4 py-3 shadow-lg shadow-cyan-500/10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-slate-950 shadow-md shadow-cyan-500/25">
              <Gamepad2 className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold tracking-widest text-cyan-300 uppercase">
                  STACK2HEAP ARCADE • CSE START QUEST
                </span>
              </div>
              <p className="text-xs text-slate-400">
                4 quick interactive rounds to see why DSA matters &amp; feel how fun it is
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live XP Bar */}
            <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 font-mono text-xs text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>{xp} / 200 XP</span>
            </div>

            {/* Sound Toggle (off by default) */}
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              className={cn(
                "flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-xs transition-colors cursor-pointer",
                soundOn
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200"
              )}
              aria-label={soundOn ? "Mute arcade sound effects" : "Enable arcade sound effects"}
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{soundOn ? "SFX On" : "SFX Off"}</span>
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              Enter Full Site
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* Stage Selector Pills */}
        <nav
          aria-label="Welcome Arcade Stages"
          className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {STAGE_TABS.map((tab) => {
            const active = stage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playComboPop(soundOn, tab.id + 1);
                  setStage(tab.id);
                }}
                className={cn(
                  "rounded-2xl border px-3 py-2.5 text-left transition-all cursor-pointer",
                  active
                    ? "border-cyan-400 bg-gradient-to-br from-cyan-500/20 to-violet-500/20 shadow-md shadow-cyan-500/15"
                    : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                )}
              >
                <div className="font-mono text-[10px] font-bold tracking-wider text-cyan-400">
                  {tab.badge}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-white sm:text-sm">
                  {tab.title}
                </div>
              </button>
            );
          })}
        </nav>

        {/* Main Interactive Arcade Screen */}
        <main className="flex-1 rounded-3xl border border-violet-500/35 bg-slate-950/90 p-5 shadow-2xl sm:p-7">
          <AnimatePresence mode="wait">
            {/* STAGE 1: IMPORTANCE OF DSA (Lag Boss O(n²) vs O(n log n)) */}
            {stage === 0 && (
              <motion.section
                key="stage-1"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-rose-300">
                      <Flame className="h-3.5 w-3.5" />
                      QUEST 1 • WHY IS DSA SO IMPORTANT?
                    </span>
                    <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                      Beat the Lag Boss: Why Brute Force Crashes at Scale
                    </h1>
                    <p className="max-w-2xl text-sm text-slate-300">
                      Slide user traffic from <strong className="text-cyan-300">100</strong> to{" "}
                      <strong className="text-rose-300">1,000,000</strong> and hit{" "}
                      <strong>Launch Race</strong>. Both codes compile fine—only one survives production.
                    </p>
                  </div>
                </div>

                {/* User Scale Selector */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-300">
                      ACTIVE APP USERS (N):{" "}
                      <strong className="text-base text-cyan-300">
                        {loadSpec.label}
                      </strong>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {LOAD_STEPS.map((step, i) => (
                        <button
                          key={step.label}
                          type="button"
                          onClick={() => {
                            setLoadIdx(i);
                            setRaceActive(true);
                            setRaceRunId((r) => r + 1);
                            setStage1Cleared(true);
                            playComboPop(soundOn, i + 1);
                          }}
                          className={cn(
                            "rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors cursor-pointer",
                            loadIdx === i
                              ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                              : "border-slate-700 bg-slate-950 text-slate-400 hover:text-white"
                          )}
                        >
                          {step.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Race Tracks */}
                  <div className="space-y-4">
                    {/* Track A: Brute Force */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-xs">
                        <span className="text-rose-300">
                          🐢 Brute Force Nested Loop — O(n²) ({loadSpec.slowOps})
                        </span>
                        <span
                          className={cn(
                            "font-bold",
                            loadSpec.crashes ? "text-rose-400" : "text-amber-300"
                          )}
                        >
                          {loadSpec.slowMs}
                        </span>
                      </div>
                      <div className="h-4 overflow-hidden rounded-full bg-slate-950 p-0.5 ring-1 ring-rose-500/30">
                        <motion.div
                          key={`slow-${raceRunId}-${loadIdx}`}
                          initial={{ width: "6%" }}
                          animate={{
                            width: loadSpec.crashes ? "32%" : "100%",
                          }}
                          transition={{
                            duration: raceActive
                              ? loadSpec.crashes
                                ? 1.1
                                : 0.7
                              : 0.4,
                          }}
                          className={cn(
                            "h-full rounded-full",
                            loadSpec.crashes
                              ? "bg-gradient-to-r from-rose-600 to-orange-500"
                              : "bg-amber-400"
                          )}
                        />
                      </div>
                    </div>

                    {/* Track B: Smart DSA */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-xs">
                        <span className="text-emerald-300">
                          ⚡ Smart DSA (Hash Map / O(n log n)) ({loadSpec.fastOps})
                        </span>
                        <span className="font-bold text-emerald-400">
                          {loadSpec.fastMs} • PASSED
                        </span>
                      </div>
                      <div className="h-4 overflow-hidden rounded-full bg-slate-950 p-0.5 ring-1 ring-emerald-500/35">
                        <motion.div
                          key={`fast-${raceRunId}-${loadIdx}`}
                          initial={{ width: "6%" }}
                          animate={{ width: "100%" }}
                          transition={{ duration: raceActive ? 0.35 : 0.25 }}
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
                    <p className="text-xs text-slate-300">
                      <strong className="text-white">Verdict:</strong> Same C++/Python syntax. Only the algorithm determines whether your code crashes at 100K users or flies in 18 ms.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={triggerRace}
                      className="bg-cyan-400 font-bold text-slate-950 hover:bg-cyan-300"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      Launch Race (+50 XP)
                    </Button>
                  </div>
                </div>
              </motion.section>
            )}

            {/* STAGE 2: WHY SOLVE DSA AS A CSE STUDENT */}
            {stage === 1 && (
              <motion.section
                key="stage-2"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-violet-300">
                    <Cpu className="h-3.5 w-3.5" />
                    QUEST 2 • WHY SOLVE PROBLEMS (NOT JUST LEARN SYNTAX)?
                  </span>
                  <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    Activate All 3 CSE Superpowers
                  </h2>
                  <p className="max-w-2xl text-sm text-slate-300">
                    Every BTech student asks: <em>&ldquo;I already know C++ / Python syntax—why grind DSA?&rdquo;</em> Tap each cartridge below to see what happens when you switch from syntax-only to pattern thinking.
                  </p>
                </div>

                {/* Power-up Progress Bar */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
                  <div className="mb-2 flex items-center justify-between font-mono text-xs">
                    <span className="text-slate-400">
                      CSE ENGINEERING POWER LEVEL
                    </span>
                    <span className="font-bold text-cyan-300">
                      {Math.min(100, activeCartridges.length * 33 + 1)}% UNLOCKED
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-950">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 transition-all duration-300"
                      style={{
                        width: `${Math.min(100, activeCartridges.length * 33 + 1)}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="grid gap-3.5 md:grid-cols-3">
                  {CSE_CARTRIDGES.map((c) => {
                    const active = activeCartridges.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleCartridge(c.id)}
                        className={cn(
                          "flex flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer",
                          active
                            ? "border-emerald-400/60 bg-gradient-to-br from-emerald-500/15 to-cyan-500/10 shadow-md"
                            : "border-slate-800 bg-slate-900/70 hover:border-violet-400/50"
                        )}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-2xl">{c.emoji}</span>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold",
                                active
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : "bg-slate-800 text-slate-400"
                              )}
                            >
                              {active ? "EQUIPPED" : "TAP TO EQUIP"}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-white">
                            {c.title}
                          </h3>
                          <p className="rounded-lg bg-rose-500/10 p-2 text-xs text-rose-200/90">
                            <strong className="text-rose-300">Without DSA:</strong>{" "}
                            {c.syntaxTrap}
                          </p>
                          <p className="rounded-lg bg-emerald-500/10 p-2 text-xs text-emerald-200">
                            <strong className="text-emerald-300">With DSA:</strong>{" "}
                            {c.dsaUnlock}
                          </p>
                        </div>
                        <div className="mt-3 font-mono text-[11px] font-semibold text-cyan-300">
                          {c.boost}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.section>
            )}

            {/* STAGE 3: HOW TO RELATE TO DSA PROBLEMS */}
            {stage === 2 && (
              <motion.section
                key="stage-3"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-cyan-300">
                    <Lightbulb className="h-3.5 w-3.5" />
                    QUEST 3 • HOW TO RELATE ABSTRACT DSA TO REAL LIFE
                  </span>
                  <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    App X-Ray: You Already Use DSA Every Single Day
                  </h2>
                  <p className="max-w-2xl text-sm text-slate-300">
                    Click any everyday feature below to X-Ray scan the exact Data Structure powering it under the hood ({xrayOpened.length}/4 scanned).
                  </p>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  {XRAY_APPS.map((item) => {
                    const scanned = xrayOpened.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => scanApp(item.id)}
                        className={cn(
                          "rounded-2xl border p-4 text-left transition-all cursor-pointer",
                          scanned
                            ? `bg-gradient-to-br ${item.color}`
                            : "border-slate-800 bg-slate-900/75 hover:border-cyan-400/50"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="text-2xl">{item.icon}</span>
                            <div>
                              <div className="text-sm font-bold text-white">
                                {item.app}
                              </div>
                              <div className="text-xs text-slate-400">
                                {item.clue}
                              </div>
                            </div>
                          </div>
                          <span className="rounded-lg border border-current/30 px-2 py-0.5 font-mono text-[10px] font-bold">
                            {scanned ? item.dsa : "X-RAY SCAN"}
                          </span>
                        </div>

                        {scanned && (
                          <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-950/75 p-2.5 font-mono text-[11px] text-slate-200">
                            {item.visual.map((token) => (
                              <span
                                key={token}
                                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5"
                              >
                                {token}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </motion.section>
            )}

            {/* STAGE 4: HOW TO GET INTEREST AS A CSE STUDENT (Playable Mini-Game) */}
            {stage === 3 && (
              <motion.section
                key="stage-4"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      FINAL QUEST • DON&apos;T CRAM—PLAY FIRST!
                    </span>
                    <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                      Beat This 16-Chest Dungeon in {MAX_CHEST_TRIES} Clicks
                    </h2>
                    <p className="text-sm text-slate-300">
                      One sorted chest hides the Gold. Each wrong click locks out an entire half. Try clicking the middle!
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 font-mono text-xs font-bold text-amber-300">
                      Tries left: {Math.max(0, MAX_CHEST_TRIES - triedChests.length)} / {MAX_CHEST_TRIES}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={resetMiniGame}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retry
                    </Button>
                  </div>
                </div>

                {/* Live Dungeon Feedback Banner */}
                <div
                  className={cn(
                    "rounded-2xl border px-4 py-3 font-mono text-xs sm:text-sm",
                    stage4Won
                      ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                      : stage4Lost
                      ? "border-rose-400/60 bg-rose-500/15 text-rose-200"
                      : "border-cyan-500/40 bg-cyan-500/10 text-cyan-200"
                  )}
                >
                  {chestFeedback}
                </div>

                {/* 16 Sorted Chests Grid */}
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {Array.from({ length: CHEST_COUNT }, (_, idx) => idx + 1).map(
                    (num) => {
                      const eliminated = num < lo || num > hi;
                      const picked = triedChests.includes(num);
                      const isWinChest = stage4Won && num === targetChest;
                      const isRevealTarget = stage4Lost && num === targetChest;
                      return (
                        <button
                          key={num}
                          type="button"
                          disabled={eliminated || picked || stage4Won || stage4Lost}
                          onClick={() => pickChest(num)}
                          className={cn(
                            "flex h-14 flex-col items-center justify-center rounded-xl border font-mono text-xs font-bold transition-all",
                            isWinChest || isRevealTarget
                              ? "scale-105 border-amber-300 bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/30"
                              : eliminated
                              ? "border-slate-900 bg-slate-950/50 text-slate-700 opacity-35"
                              : picked
                              ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                              : "border-slate-700 bg-slate-900 text-slate-100 hover:-translate-y-0.5 hover:border-cyan-400 hover:bg-cyan-500/15 cursor-pointer"
                          )}
                        >
                          <span className="text-base leading-none">
                            {isWinChest || isRevealTarget
                              ? "💎"
                              : eliminated
                              ? "✖"
                              : "🧰"}
                          </span>
                          <span className="mt-1">#{num}</span>
                        </button>
                      );
                    }
                  )}
                </div>

                {/* Victory / Exploration Launchpad */}
                <div className="rounded-2xl border border-violet-500/40 bg-gradient-to-r from-violet-950/60 via-slate-900 to-cyan-950/60 p-4">
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                      <div className="font-mono text-xs font-bold text-cyan-300 uppercase">
                        {stage4Won
                          ? "YOU JUST PLAYED BINARY SEARCH — ZERO THEORY NEEDED!"
                          : "HOW TO STAY HOOKED ON DSA AS A CSE STUDENT"}
                      </div>
                      <p className="mt-1 text-xs text-slate-300">
                        Learn every topic as a 2-minute game first, watch visual RAM animations, then solve 1 easy problem in your favorite language.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link href="/arcade" onClick={() => setOpen(false)}>
                        <Button
                          size="sm"
                          className="bg-gradient-to-r from-cyan-400 to-emerald-400 font-bold text-slate-950"
                        >
                          <Gamepad2 className="h-3.5 w-3.5" />
                          Play Full Arcade
                        </Button>
                      </Link>
                      <Link href="/problems/pair-sum-indices" onClick={() => setOpen(false)}>
                        <Button variant="secondary" size="sm">
                          <Terminal className="h-3.5 w-3.5 text-cyan-400" />
                          First Easy Problem
                        </Button>
                      </Link>
                      <Link href="/videos" onClick={() => setOpen(false)}>
                        <Button variant="outline" size="sm">
                          <PlayCircle className="h-3.5 w-3.5 text-violet-400" />
                          Video Course
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </main>

        {/* Bottom Arcade Navigation Bar */}
        <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/90 px-4 py-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={stage === 0}
              onClick={() => {
                playComboPop(soundOn, stage);
                setStage((s) => Math.max(0, s - 1));
              }}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            {stage < 3 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  playComboPop(soundOn, stage + 2);
                  setStage((s) => Math.min(3, s + 1));
                }}
                className="bg-gradient-to-r from-cyan-400 to-violet-500 font-bold text-slate-950"
              >
                Next Quest
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Link href="/arcade" onClick={() => setOpen(false)}>
                <Button
                  type="button"
                  size="sm"
                  className="bg-gradient-to-r from-cyan-400 to-emerald-400 font-bold text-slate-950"
                >
                  <Play className="h-3.5 w-3.5" />
                  Open 4-Zone Arcade World
                </Button>
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-400 hover:text-white cursor-pointer"
            >
              Skip &amp; Explore All Tools (Visualizers, IDE, 300 Problems)
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
