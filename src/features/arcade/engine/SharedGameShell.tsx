"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Code2,
  Coins,
  Copy,
  Flame,
  HelpCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Swords,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useArcadeStore } from "@/lib/stores/arcadeStore";
import { cn } from "@/lib/utils";

export type GameDifficulty = "easy" | "medium" | "hard";

export interface PostWinRevealData {
  stars: 1 | 2 | 3;
  xpEarned: number;
  streakNote: string;
  conceptName: string;
  whyItWorked: string;
  replaySummary: string[];
  codeSnippets: {
    python: string;
    javascript: string;
    cpp: string;
  };
  relatedProblem: {
    slug: string;
    title: string;
    difficulty: string;
  };
}

interface SharedGameShellProps {
  gameId: string;
  title: string;
  emoji: string;
  accentGradient: string;
  tutorialShort: string;
  controlsHint: string;
  difficulty: GameDifficulty;
  onDifficultyChange: (d: GameDifficulty) => void;
  onRetry: () => void;
  score: number;
  combo: number;
  maxCombo: number;
  hudMetricLabel: string; // e.g. "⏱ 62s" or "⚡ 5 moves"
  wonData: PostWinRevealData | null;
  lostReason: string | null;
  duelLabel?: string | null;
  children: React.ReactNode;
}

export function SharedGameShell({
  gameId,
  title,
  emoji,
  accentGradient,
  tutorialShort,
  controlsHint,
  difficulty,
  onDifficultyChange,
  onRetry,
  score,
  combo,
  maxCombo,
  hudMetricLabel,
  wonData,
  lostReason,
  duelLabel,
  children,
}: SharedGameShellProps) {
  const xp = useArcadeStore((s) => s.xp);
  const streakDays = useArcadeStore((s) => s.streakDays);
  const soundOn = useArcadeStore((s) => s.soundOn);
  const setSoundOn = useArcadeStore((s) => s.setSoundOn);

  const [showTutorial, setShowTutorial] = React.useState(true);
  const [codeLang, setCodeLang] = React.useState<"python" | "javascript" | "cpp">(
    "python"
  );
  const [revealSec, setRevealSec] = React.useState(20);
  const [duelCopied, setDuelCopied] = React.useState(false);

  // 20-second animated reveal timer on win
  React.useEffect(() => {
    if (!wonData) return;
    let remaining = 20;
    const t = setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      setRevealSec(remaining);
      if (remaining === 0) clearInterval(t);
    }, 1000);
    return () => clearInterval(t);
  }, [wonData]);

  const handleCopyDuel = () => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/arcade/${gameId}?duel=Friend-${score}&diff=${difficulty}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setDuelCopied(true);
    setTimeout(() => setDuelCopied(false), 2400);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
      {/* Shared Top Arcade HUD */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-gradient-to-r p-3.5 text-white shadow-xl sm:p-4",
          accentGradient
        )}
      >
        <div className="flex items-center gap-3">
          <Link
            href="/arcade"
            className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-slate-950/60 px-3 py-1.5 text-xs font-bold hover:bg-slate-950/90"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Map
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-2xl leading-none">{emoji}</span>
            <div>
              <h1 className="text-base font-black tracking-tight sm:text-lg">
                {title}
              </h1>
              <div className="font-mono text-[11px] text-white/85">
                {hudMetricLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Live Score, Combo, XP & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl bg-slate-950/65 px-3 py-1.5 font-mono text-xs font-bold">
            Score: <span className="text-cyan-300">{score}</span>
          </div>

          <motion.div
            key={combo}
            animate={combo > 1 ? { scale: [1, 1.18, 1] } : undefined}
            className={cn(
              "inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-mono text-xs font-extrabold",
              combo >= 3
                ? "bg-amber-400 text-slate-950 shadow-md"
                : combo === 2
                ? "bg-cyan-400/25 text-cyan-200 border border-cyan-300/40"
                : "bg-slate-950/65 text-slate-300"
            )}
          >
            <Flame className="h-3.5 w-3.5" />
            x{combo}
          </motion.div>

          <Link
            href="/arcade#vault"
            className="hidden sm:inline-flex items-center gap-1 rounded-full bg-slate-950/65 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300"
          >
            <Coins className="h-3.5 w-3.5" />
            {xp} XP
          </Link>

          <button
            type="button"
            onClick={() => setShowTutorial((v) => !v)}
            title="10-second tutorial"
            aria-label="Toggle how to play"
            className="rounded-full bg-slate-950/60 p-2 text-white hover:bg-slate-950/90 cursor-pointer"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSoundOn(!soundOn)}
            aria-label="Toggle sound"
            className="rounded-full bg-slate-950/60 p-2 text-white hover:bg-slate-950/90 cursor-pointer"
          >
            {soundOn ? (
              <Volume2 className="h-4 w-4 text-cyan-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setRevealSec(20);
              onRetry();
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-950/75 px-3 py-1.5 font-mono text-xs font-bold hover:bg-slate-950 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      </div>

      {/* Difficulty Bar + Optional Friend Duel Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-border bg-card p-1">
          {(["easy", "medium", "hard"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setRevealSec(20);
                onDifficultyChange(d);
              }}
              className={cn(
                "rounded-lg px-3.5 py-1.5 font-mono text-xs font-bold capitalize transition-colors cursor-pointer",
                difficulty === d
                  ? "bg-cyan-400 text-slate-950"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {duelLabel && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/50 bg-rose-500/15 px-3 py-1 font-mono text-xs font-bold text-rose-300">
              <Swords className="h-3.5 w-3.5" />
              {duelLabel}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] text-cyan-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {streakDays}d safe streak
          </span>
        </div>
      </div>

      {/* 10-Second Tutorial Banner (Dismissible, Concise) */}
      <AnimatePresence>
        {showTutorial && !wonData && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/40 bg-cyan-950/30 px-4 py-3 text-xs sm:text-sm">
              <div className="space-y-0.5">
                <div className="font-mono text-[11px] font-bold text-cyan-300 uppercase">
                  10-Second How-To
                </div>
                <p className="font-medium text-foreground">{tutorialShort}</p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {controlsHint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTutorial(false)}
                className="rounded-xl bg-cyan-400 px-3.5 py-1.5 font-mono text-xs font-extrabold text-slate-950 hover:bg-cyan-300 cursor-pointer"
              >
                Got it!
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Game Arena */}
      <div className="rounded-3xl border-2 border-border bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-4 text-white shadow-2xl sm:p-6">
        {children}

        {/* Instant Loss Recovery */}
        {lostReason && !wonData && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-5 rounded-2xl border border-rose-400/40 bg-rose-950/35 p-5 text-center space-y-3"
          >
            <div className="text-base font-bold text-rose-200">
              {lostReason}
            </div>
            <button
              type="button"
              onClick={() => {
                setRevealSec(20);
                onRetry();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2 font-mono text-xs font-extrabold text-slate-950 hover:bg-cyan-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Instant Retry →
            </button>
          </motion.div>
        )}
      </div>

      {/* 20-Second Post-Win Concept, Code & Coding Problem Reveal */}
      <AnimatePresence>
        {wonData && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5 rounded-3xl border-2 border-emerald-400/50 bg-gradient-to-br from-emerald-950/40 via-card to-cyan-950/30 p-5 shadow-2xl sm:p-7"
          >
            {/* Header: Animated Stars + Concept Reveal */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {[1, 2, 3].map((st) => (
                    <motion.div
                      key={st}
                      initial={{ scale: 0, rotate: -30 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ delay: st * 0.14, type: "spring" }}
                    >
                      <Star
                        className={cn(
                          "h-7 w-7",
                          st <= wonData.stars
                            ? "fill-amber-400 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]"
                            : "text-slate-600"
                        )}
                      />
                    </motion.div>
                  ))}
                  <span className="ml-2 rounded-full bg-emerald-400/20 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                    +{wonData.xpEarned} XP • Best Combo x{maxCombo}
                  </span>
                </div>

                <h2 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                  You just used{" "}
                  <span className="text-cyan-400">{wonData.conceptName}</span>!
                </h2>
                <p className="max-w-2xl text-sm text-muted-foreground">
                  {wonData.whyItWorked}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <span className="font-mono text-[11px] text-cyan-400">
                  Concept Reveal • {revealSec}s
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyDuel}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background/70 px-3.5 py-2 font-mono text-xs font-bold hover:border-cyan-400 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5 text-cyan-400" />
                    {duelCopied ? "Duel Link Copied!" : "Duel a Friend"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRevealSec(20);
                      onRetry();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background/70 px-3.5 py-2 font-mono text-xs font-bold hover:border-cyan-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Play Again
                  </button>
                </div>
              </div>
            </div>

            {/* Strategy Breakdown + Real Code + 1 Problem */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-border bg-background/70 p-4">
                <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-cyan-400 uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  How Your Strategy Won
                </div>
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  {wonData.replaySummary.map((line, i) => (
                    <li
                      key={i}
                      className="rounded-lg bg-muted/40 px-3 py-1.5 font-mono"
                    >
                      {line}
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-3">
                  <div className="text-xs">
                    <div className="font-bold text-foreground">
                      1 Matching Problem ({wonData.relatedProblem.difficulty})
                    </div>
                    <div className="text-muted-foreground">
                      {wonData.relatedProblem.title}
                    </div>
                  </div>
                  <Link
                    href={`/problems/${wonData.relatedProblem.slug}`}
                    className="rounded-lg bg-cyan-400 px-3.5 py-2 font-mono text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
                  >
                    Try Code →
                  </Link>
                </div>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-border bg-background/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-400 uppercase">
                    <Code2 className="h-3.5 w-3.5" />
                    The Algorithm Code
                  </span>
                  <div className="flex gap-1 font-mono text-[10px]">
                    {(["python", "javascript", "cpp"] as const).map((lg) => (
                      <button
                        key={lg}
                        type="button"
                        onClick={() => setCodeLang(lg)}
                        className={cn(
                          "rounded px-2 py-0.5 cursor-pointer",
                          codeLang === lg
                            ? "bg-cyan-400 font-bold text-slate-950"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {lg}
                      </button>
                    ))}
                  </div>
                </div>
                <pre className="overflow-x-auto rounded-xl bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-cyan-100">
                  {wonData.codeSnippets[codeLang]}
                </pre>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
