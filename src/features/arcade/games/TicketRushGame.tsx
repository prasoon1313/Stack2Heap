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
  playTorchOut,
} from "../sound";
import { cn } from "@/lib/utils";

type PassType = "blue" | "green" | "gold";

interface Guest {
  id: number;
  pass: PassType;
  avatar: string;
}

const PASS_STYLE: Record<
  PassType,
  { label: string; emoji: string; badge: string; btn: string }
> = {
  blue: {
    label: "Blue Pass",
    emoji: "🟦",
    badge: "border-cyan-400 bg-cyan-500/25 text-cyan-100",
    btn: "border-cyan-400 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-400 hover:text-slate-950",
  },
  green: {
    label: "Green Pass",
    emoji: "🟩",
    badge: "border-emerald-400 bg-emerald-500/25 text-emerald-100",
    btn: "border-emerald-400 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-400 hover:text-slate-950",
  },
  gold: {
    label: "Gold Pass",
    emoji: "🟨",
    badge: "border-amber-400 bg-amber-500/25 text-amber-100",
    btn: "border-amber-400 bg-amber-500/20 text-amber-200 hover:bg-amber-400 hover:text-slate-950",
  },
};

const AVATARS = ["🧑‍💻", "👩‍🎓", "🧑‍🚀", "🧑‍🎨", "👩‍🔬", "🧑‍🎤"];

function buildWaveGuests(count: number, seed: number): Guest[] {
  const types: PassType[] = ["blue", "green", "gold"];
  let s = seed >>> 0;
  return Array.from({ length: count }, (_, i) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return {
      id: i + 1,
      pass: types[s % 3],
      avatar: AVATARS[i % AVATARS.length],
    };
  });
}

const LEVELS: Record<
  GameDifficulty,
  { totalGuests: number; spawnMs: number; maxQueueLen: number; baseXp: number }
> = {
  easy: { totalGuests: 10, spawnMs: 1800, maxQueueLen: 7, baseXp: 150 },
  medium: { totalGuests: 15, spawnMs: 1200, maxQueueLen: 6, baseXp: 250 },
  hard: { totalGuests: 22, spawnMs: 850, maxQueueLen: 6, baseXp: 380 },
};

const CODE_SNIPPETS = {
  python: `from collections import deque

def serve_counter(arrivals):
    queue = deque()
    served = []
    for guest in arrivals:
        queue.append(guest)       # Enqueue at Tail
    while queue:
        front = queue.popleft()   # Serve strict Head (FIFO)
        served.append(front.id)
    return served`,
  javascript: `function serveCounter(arrivals) {
  const queue = [];
  for (const g of arrivals) queue.push(g); // Enqueue
  const served = [];
  while (queue.length > 0) {
    const front = queue.shift();           // Dequeue Head
    served.push(front.id);
  }
  return served;
}`,
  cpp: `vector<int> serveCounter(vector<int>& arrivals) {
  queue<int> q;
  for (int id : arrivals) q.push(id);
  vector<int> served;
  while (!q.empty()) {
    served.push_back(q.front());
    q.pop(); // Remove oldest front customer
  }
  return served;
}`,
};

export function TicketRushGame({ duelLabel }: { duelLabel?: string | null }) {
  const soundOn = useArcadeStore((s) => s.soundOn);
  const recordLevelWin = useArcadeStore((s) => s.recordLevelWin);

  const [difficulty, setDifficulty] = React.useState<GameDifficulty>("easy");
  const cfg = LEVELS[difficulty];

  const [upcoming, setUpcoming] = React.useState<Guest[]>(() =>
    buildWaveGuests(cfg.totalGuests, 42).slice(3)
  );
  const [line, setLine] = React.useState<Guest[]>(() =>
    buildWaveGuests(cfg.totalGuests, 42).slice(0, 3)
  );
  const [servedCount, setServedCount] = React.useState(0);
  const [score, setScore] = React.useState(0);
  const [combo, setCombo] = React.useState(1);
  const [maxCombo, setMaxCombo] = React.useState(1);
  const [mistakes, setMistakes] = React.useState(0);
  const [msg, setMsg] = React.useState("Serve ONLY the customer at the Front!");
  const [wonData, setWonData] = React.useState<PostWinRevealData | null>(null);
  const [lostReason, setLostReason] = React.useState<string | null>(null);

  const resetRound = React.useCallback((nextDiff: GameDifficulty) => {
    const nc = LEVELS[nextDiff];
    const all = buildWaveGuests(
      nc.totalGuests,
      nextDiff === "easy" ? 42 : nextDiff === "medium" ? 99 : 777
    );
    setDifficulty(nextDiff);
    setLine(all.slice(0, 3));
    setUpcoming(all.slice(3));
    setServedCount(0);
    setScore(0);
    setCombo(1);
    setMaxCombo(1);
    setMistakes(0);
    setMsg("Serve ONLY the customer at the Front!");
    setWonData(null);
    setLostReason(null);
  }, []);

  // Periodic Enqueue onto Tail of Queue while playing
  React.useEffect(() => {
    if (wonData || lostReason) return;
    const timer = setInterval(() => {
      setUpcoming((prevUp) => {
        if (prevUp.length === 0) return prevUp;
        const [nextGuest, ...restUp] = prevUp;
        setLine((prevLine) => {
          const nextLine = [...prevLine, nextGuest];
          if (nextLine.length > cfg.maxQueueLen) {
            setLostReason(
              `The queue overflowed (${cfg.maxQueueLen}+ waiting)! Keep serving the front faster.`
            );
            playTorchOut(soundOn);
          }
          return nextLine;
        });
        return restUp;
      });
    }, cfg.spawnMs);

    return () => clearInterval(timer);
  }, [cfg.spawnMs, cfg.maxQueueLen, wonData, lostReason, soundOn]);

  const handleServe = (passType: PassType) => {
    if (wonData || lostReason || line.length === 0) return;

    const frontGuest = line[0];
    if (frontGuest.pass !== passType) {
      setMistakes((m) => m + 1);
      setCombo(1);
      playChestMiss(soundOn);
      setMsg(
        `Wrong ticket! Front Guest #${frontGuest.id} needs ${PASS_STYLE[frontGuest.pass].label}.`
      );
      return;
    }

    // Dequeue front guest + slide line forward!
    const nextLine = line.slice(1);
    const nextServed = servedCount + 1;
    const nextCombo = combo + 1;
    const nextMax = Math.max(maxCombo, nextCombo);
    const nextScore = score + 60 * nextCombo;

    setLine(nextLine);
    setServedCount(nextServed);
    setCombo(nextCombo);
    setMaxCombo(nextMax);
    setScore(nextScore);
    setMsg(`Served Guest #${frontGuest.id}! Next person steps to Head.`);

    if (nextServed >= cfg.totalGuests) {
      const stars: 1 | 2 | 3 = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
      const totalXp = cfg.baseXp + stars * 35 + nextMax * 10;
      const res = recordLevelWin({
        levelKey: `ticket-rush:${difficulty}`,
        movesUsed: nextServed,
        xpEarned: totalXp,
        stars,
        combo: nextMax,
      });
      playChestFanfare(soundOn);
      setWonData({
        stars,
        xpEarned: totalXp,
        streakNote: res.welcomeStreakNote,
        conceptName: "Queue (FIFO)",
        whyItWorked:
          "Customers joined strictly at the Tail and left strictly from the Head (First-In, First-Out), preventing line starvation and keeping throughput O(1) per customer!",
        replaySummary: [
          `Total Guests Served in Order: ${nextServed}`,
          `Peak Simultaneous Queue Length: <= ${cfg.maxQueueLen}`,
          `Highest Service Streak: x${nextMax}`,
        ],
        codeSnippets: CODE_SNIPPETS,
        relatedProblem: {
          slug: "queue-ticket-wait-time",
          title: "Time Required for Person K to Buy Tickets",
          difficulty: "Easy",
        },
      });
    } else {
      playComboPop(soundOn, nextCombo);
    }
  };

  return (
    <SharedGameShell
      gameId="ticket-rush"
      title="Ticket Rush"
      emoji="🎟️"
      accentGradient="from-emerald-600 via-teal-700 to-cyan-700"
      tutorialShort="Serve ONLY the guest standing at the HEAD counter before new arrivals overflow the waiting queue!"
      controlsHint="Tap Blue 🟦, Green 🟩, or Gold 🟨 Pass matching the Front Guest."
      difficulty={difficulty}
      onDifficultyChange={resetRound}
      onRetry={() => resetRound(difficulty)}
      score={score}
      combo={combo}
      maxCombo={maxCombo}
      hudMetricLabel={`Served: ${servedCount}/${cfg.totalGuests} • Line: ${line.length}/${cfg.maxQueueLen}`}
      wonData={wonData}
      lostReason={lostReason}
      duelLabel={duelLabel}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono text-xs font-bold text-emerald-300">
            {msg}
          </div>
          <div className="font-mono text-xs text-slate-400">
            Waiting behind in lobby: {upcoming.length}
          </div>
        </div>

        {/* Counter Front -> Waiting Tail FIFO Line */}
        <div className="overflow-x-auto rounded-2xl border border-emerald-500/25 bg-slate-950/75 p-4">
          <div className="flex min-w-max items-center gap-3">
            <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-amber-400 bg-amber-400/15 font-mono text-xs font-black text-amber-300">
              <span className="text-lg">🏪</span>
              HEAD
            </div>

            <AnimatePresence>
              {line.map((g, i) => {
                const st = PASS_STYLE[g.pass];
                const isFront = i === 0;
                return (
                  <motion.div
                    key={g.id}
                    layout
                    initial={{ x: 40, opacity: 0, scale: 0.85 }}
                    animate={{ x: 0, opacity: 1, scale: isFront ? 1.07 : 0.95 }}
                    exit={{ x: -30, opacity: 0, scale: 0.7 }}
                    className={cn(
                      "flex h-20 w-24 shrink-0 flex-col items-center justify-center rounded-2xl border-2 font-mono text-xs font-bold",
                      st.badge,
                      isFront && "ring-2 ring-white shadow-lg"
                    )}
                  >
                    <span className="text-xl leading-none">{g.avatar}</span>
                    <span className="mt-1 flex items-center gap-1 text-[11px]">
                      {st.emoji} #{g.id}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {line.length === 0 && (
              <div className="px-4 font-mono text-xs text-slate-400">
                Counter clear—waiting for next wave...
              </div>
            )}
          </div>
        </div>

        {/* Counter Pass Dispenser Buttons */}
        {!wonData && !lostReason && (
          <div className="grid gap-3 sm:grid-cols-3">
            {(["blue", "green", "gold"] as const).map((pt) => {
              const st = PASS_STYLE[pt];
              return (
                <button
                  key={pt}
                  type="button"
                  onClick={() => handleServe(pt)}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-2xl border-2 py-3.5 font-mono text-sm font-extrabold transition-colors cursor-pointer",
                    st.btn
                  )}
                >
                  <span className="text-lg">{st.emoji}</span>
                  Serve {st.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </SharedGameShell>
  );
}
