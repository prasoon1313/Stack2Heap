"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Flame,
  Gamepad2,
  Gift,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Swords,
  Trophy,
} from "lucide-react";
import {
  ARCADE_GAMES,
  ARCADE_ZONES,
  FRIENDLY_LEADERBOARD,
  REAL_REWARD_VAULT,
} from "./arcadeData";
import { useArcadeStore } from "@/lib/stores/arcadeStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ArcadeHubClient() {
  const xp = useArcadeStore((s) => s.xp);
  const lifetimeXp = useArcadeStore((s) => s.lifetimeXp);
  const streakDays = useArcadeStore((s) => s.streakDays);
  const dailyCompletedDate = useArcadeStore((s) => s.dailyCompletedDate);
  const completedLevels = useArcadeStore((s) => s.completedLevels);
  const starsByLevel = useArcadeStore((s) => s.starsByLevel);
  const claimedRewards = useArcadeStore((s) => s.claimedRewards);
  const claimRealReward = useArcadeStore((s) => s.claimRealReward);

  const [justClaimedMsg, setJustClaimedMsg] = React.useState<string | null>(
    null
  );
  const [duelGameId, setDuelGameId] = React.useState("window-catcher");
  const [duelCopied, setDuelCopied] = React.useState(false);

  const totalStars = React.useMemo(
    () => Object.values(starsByLevel).reduce((acc, s) => acc + s, 0),
    [starsByLevel]
  );

  const today = new Date().toISOString().slice(0, 10);
  const dailyDone = dailyCompletedDate === today;

  const leaderboard = React.useMemo(() => {
    const entries = [
      ...FRIENDLY_LEADERBOARD.map((r) => ({ ...r, isYou: false })),
      {
        name: "You (Hero)",
        xp: lifetimeXp,
        badge: `${totalStars}★ Earned`,
        isYou: true,
      },
    ];
    return entries.sort((a, b) => b.xp - a.xp);
  }, [lifetimeXp, totalStars]);

  const playableGames = React.useMemo(
    () => ARCADE_GAMES.filter((g) => g.playable && g.href),
    []
  );

  const handleCopyFriendDuel = () => {
    if (typeof window === "undefined") return;
    const tag = `HERO-${Math.max(100, lifetimeXp)}`;
    const url = `${window.location.origin}/arcade/${duelGameId}?duel=${tag}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setDuelCopied(true);
    setTimeout(() => setDuelCopied(false), 2500);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Colourful World Map Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-cyan-500/35 bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 p-6 text-white shadow-2xl sm:p-9">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-3 py-1 font-mono text-xs font-bold text-cyan-300">
              <Gamepad2 className="h-4 w-4" />
              Play-First Game World • Zones 1 &amp; 2 Complete (7 Playable Games)
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
              DSA Arcade World Map
            </h1>
            <p className="max-w-2xl text-sm text-slate-200/90 sm:text-base">
              Master concepts by playing first—learn controls in 10 seconds, earn
              stars &amp; combos, challenge friends, and spend XP on real rewards!
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/arcade/window-catcher">
                <Button className="bg-gradient-to-r from-cyan-400 to-emerald-400 font-extrabold text-slate-950 shadow-lg hover:scale-105 transition-transform">
                  <Play className="h-4 w-4" />
                  Start Zone 1 (Window Catcher)
                </Button>
              </Link>
              <Link href="/arcade/treasure-halving?daily=1">
                <Button
                  variant="secondary"
                  className="border border-amber-400/40 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25"
                >
                  <Trophy className="h-4 w-4 text-amber-300" />
                  {dailyDone
                    ? "Daily Challenge Cleared ✓"
                    : "Daily Challenge (+300 XP)"}
                </Button>
              </Link>
            </div>
          </div>

          {/* Live Wallet, Stars & Forgiving Streak */}
          <div className="grid grid-cols-3 gap-2.5 sm:min-w-[340px]">
            <div className="rounded-2xl border border-amber-400/35 bg-slate-950/75 p-3.5 text-center">
              <Coins className="mx-auto h-4 w-4 text-amber-300" />
              <div className="mt-1 font-mono text-lg font-black text-amber-300 sm:text-xl">
                {xp}
              </div>
              <div className="font-mono text-[10px] text-slate-400 uppercase">
                XP Wallet
              </div>
            </div>

            <div className="rounded-2xl border border-yellow-400/35 bg-slate-950/75 p-3.5 text-center">
              <Star className="mx-auto h-4 w-4 fill-yellow-400 text-yellow-300" />
              <div className="mt-1 font-mono text-lg font-black text-yellow-300 sm:text-xl">
                {totalStars}★
              </div>
              <div className="font-mono text-[10px] text-slate-400 uppercase">
                World Stars
              </div>
            </div>

            <div className="rounded-2xl border border-cyan-400/35 bg-slate-950/75 p-3.5 text-center">
              <ShieldCheck className="mx-auto h-4 w-4 text-cyan-300" />
              <div className="mt-1 flex items-center justify-center gap-1 font-mono text-lg font-black text-cyan-300 sm:text-xl">
                <Flame className="h-4 w-4 text-orange-400" />
                {streakDays}d
              </div>
              <div className="font-mono text-[10px] text-slate-400 uppercase">
                Safe Streak
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Connected 4-Zone Game World Map */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
          <div>
            <Badge variant="cyan">4 Connected Zones • 16 Arcade Games</Badge>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">
              Explore the Worlds
            </h2>
          </div>
          <span className="font-mono text-xs text-muted-foreground">
            Earn ★ stars in Zone 1 to unlock deeper worlds!
          </span>
        </div>

        <div className="space-y-0">
          {ARCADE_ZONES.map((zone, zIdx) => {
            const zoneGames = ARCADE_GAMES.filter((g) => g.zoneId === zone.id);
            const unlocked = totalStars >= zone.starsRequired;

            return (
              <React.Fragment key={zone.id}>
                {/* Illustrated Winding Path Connector between Zones */}
                {zIdx > 0 && (
                  <div className="flex justify-center py-1" aria-hidden="true">
                    <svg viewBox="0 0 120 44" className="h-11 w-32">
                      <path
                        d="M 60 0 C 25 14, 95 30, 60 44"
                        fill="none"
                        stroke={unlocked ? "#22d3ee" : "#334155"}
                        strokeWidth="3"
                        strokeDasharray="6 5"
                      />
                      <circle
                        cx="60"
                        cy="22"
                        r="5"
                        fill={unlocked ? "#22d3ee" : "#475569"}
                      />
                    </svg>
                  </div>
                )}

                <div
                  className={cn(
                    "relative overflow-hidden rounded-3xl border-2 bg-gradient-to-br p-5 sm:p-6",
                    zone.gradient,
                    zone.accentBorder
                  )}
                >
                  {/* Zone Header */}
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "font-mono text-xs font-extrabold uppercase tracking-wider",
                            zone.badgeColor
                          )}
                        >
                          {zone.title}
                        </span>
                        {unlocked ? (
                          <Badge variant="success">Zone Unlocked</Badge>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background/70 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                            <Lock className="h-3 w-3" />
                            Unlocks at {zone.starsRequired}★
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                        {zone.subtitle}
                      </p>
                    </div>
                  </div>

                  {/* Zone Game Nodes Grid */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {zoneGames.map((game) => {
                      const gameStars = (["easy", "medium", "hard"] as const)
                        .map((d) => starsByLevel[`${game.id}:${d}`] ?? 0)
                        .reduce((a, b) => Math.max(a, b), 0);

                      const legacyTreasureDone =
                        game.id === "treasure-halving" &&
                        completedLevels.some((k) => k.startsWith("stage-"))
                          ? 3
                          : 0;

                      const bestStars = Math.max(gameStars, legacyTreasureDone);
                      const isLive = game.playable && Boolean(game.href);

                      return (
                        <motion.div
                          key={game.id}
                          whileHover={isLive ? { y: -4 } : undefined}
                          className={cn(
                            "flex flex-col justify-between rounded-2xl border p-4 transition-all",
                            isLive
                              ? "border-cyan-400/60 bg-slate-950/85 text-white shadow-xl"
                              : "border-border/60 bg-background/55 text-muted-foreground"
                          )}
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span
                                className={cn(
                                  "flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-2xl shadow-md",
                                  game.colorFrom,
                                  game.colorTo,
                                  !isLive && "opacity-60 grayscale-[35%]"
                                )}
                              >
                                {game.emoji}
                              </span>

                              {isLive ? (
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3].map((st) => (
                                    <Star
                                      key={st}
                                      className={cn(
                                        "h-4 w-4",
                                        st <= bestStars
                                          ? "fill-amber-400 text-amber-300"
                                          : "text-slate-700"
                                      )}
                                    />
                                  ))}
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px]">
                                  <Clock className="h-3 w-3" />
                                  Coming soon
                                </span>
                              )}
                            </div>

                            <div>
                              <div className="font-mono text-[10px] font-bold opacity-70">
                                GAME {String(game.order).padStart(2, "0")}
                              </div>
                              <h3
                                className={cn(
                                  "text-sm font-extrabold",
                                  isLive ? "text-white" : "text-foreground/80"
                                )}
                              >
                                {game.title}
                              </h3>
                              <p className="mt-1 text-xs leading-relaxed opacity-80">
                                {game.tagline}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 border-t border-white/10 pt-3">
                            {isLive && game.href ? (
                              <Link href={game.href} className="block">
                                <Button
                                  size="sm"
                                  className="w-full bg-gradient-to-r from-cyan-400 to-emerald-400 font-extrabold text-slate-950 hover:opacity-95"
                                >
                                  <Play className="h-3.5 w-3.5" />
                                  Play Now
                                </Button>
                              </Link>
                            ) : (
                              <div className="flex items-center justify-center rounded-lg border border-border/70 bg-muted/40 py-1.5 font-mono text-[11px] font-semibold">
                                Coming soon
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </section>

      {/* Friend Duels + Real-Stuff XP Reward Vault + Friendly Leaderboard */}
      <section id="vault" className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Left: Real-Stuff XP Vault */}
        <div className="space-y-4 rounded-2xl border border-amber-500/30 bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-400 uppercase">
                <Gift className="h-4 w-4" />
                XP Reward Vault • Zero Paid Shortcuts
              </div>
              <h2 className="mt-0.5 text-xl font-bold tracking-tight">
                Spend Earned XP on Real Stuff
              </h2>
            </div>
            <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 font-mono text-xs font-bold text-amber-300">
              Balance: {xp} XP
            </span>
          </div>

          {justClaimedMsg && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300">
              {justClaimedMsg}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            {REAL_REWARD_VAULT.map((item) => {
              const affordable = xp >= item.costXp;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-border bg-background/60 p-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{item.emoji}</span>
                      <span className="font-mono text-xs font-extrabold text-amber-300">
                        {item.costXp} XP
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-foreground">
                      {item.name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => {
                      const receipt = claimRealReward({
                        rewardId: item.id,
                        name: item.name,
                        costXp: item.costXp,
                      });
                      if (receipt) {
                        setJustClaimedMsg(
                          `Claimed ${receipt.name}! Voucher Code: ${receipt.claimCode}`
                        );
                      }
                    }}
                    className={cn(
                      "mt-3 w-full rounded-lg py-2 font-mono text-xs font-bold transition-colors",
                      affordable
                        ? "bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                        : "border border-border bg-muted/40 text-muted-foreground cursor-not-allowed"
                    )}
                  >
                    {affordable
                      ? `Redeem for ${item.costXp} XP`
                      : `Need ${item.costXp - xp} more XP`}
                  </button>
                </div>
              );
            })}
          </div>

          {claimedRewards.length > 0 && (
            <div className="space-y-2 border-t border-border pt-4">
              <div className="font-mono text-xs font-bold text-emerald-400 uppercase">
                Your Claimed Real-World Vouchers ({claimedRewards.length})
              </div>
              <div className="space-y-1.5">
                {claimedRewards.map((c) => (
                  <div
                    key={c.claimCode}
                    className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-mono text-xs"
                  >
                    <span className="font-semibold text-foreground">
                      {c.name}
                    </span>
                    <span className="font-bold text-emerald-300">
                      {c.claimCode}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Friend Duels & Friendly Campus Leaderboard */}
        <div className="space-y-5">
          {/* Friend Duel Box */}
          <div className="space-y-3 rounded-2xl border border-rose-500/35 bg-card p-5">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-rose-400 uppercase">
              <Swords className="h-4 w-4" />
              Friend Duels
            </div>
            <h2 className="text-lg font-bold tracking-tight">
              Challenge a Friend to Beat Your Score
            </h2>
            <div className="flex flex-col gap-2.5">
              <select
                value={duelGameId}
                onChange={(e) => setDuelGameId(e.target.value)}
                aria-label="Choose game for friend duel"
                className="rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs"
              >
                {playableGames.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.emoji} {g.title}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="secondary"
                onClick={handleCopyFriendDuel}
                className="w-full"
              >
                <Copy className="h-3.5 w-3.5 text-cyan-400" />
                {duelCopied ? "Duel Link Copied!" : "Copy Friend Duel Link"}
              </Button>
            </div>
          </div>

          {/* Friendly Leaderboard */}
          <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-cyan-400 uppercase">
                <Sparkles className="h-4 w-4" />
                Friendly Campus Board
              </div>
              <h2 className="mt-0.5 text-lg font-bold tracking-tight">
                Lifetime XP Standings
              </h2>
            </div>

            <ul className="space-y-2">
              {leaderboard.map((row, idx) => (
                <li
                  key={row.name}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs",
                    row.isYou
                      ? "border-cyan-400 bg-cyan-500/15 font-bold text-foreground"
                      : "border-border/70 bg-background/50 text-muted-foreground"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-black text-cyan-400">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="text-foreground">{row.name}</div>
                      <div className="text-[10px] opacity-75">{row.badge}</div>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-amber-300">
                    {row.xp} XP
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                Zero pay-to-win, forgiving streaks—unlock every zone purely by
                playing!
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
