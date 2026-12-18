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

const MATCH_FOR: Record<string, string> = {
  ")": "(",
  "]": "[",
  "}": "{",
};

const COLOR_MAP: Record<string, string> = {
  "(": "border-cyan-400 bg-cyan-500/25 text-cyan-200",
  ")": "border-cyan-400 bg-cyan-500/25 text-cyan-200",
  "[": "border-amber-400 bg-amber-500/25 text-amber-200",
  "]": "border-amber-400 bg-amber-500/25 text-amber-200",
  "{": "border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-200",
  "}": "border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-200",
};

const SEQUENCES: Record<
  GameDifficulty,
  { tokens: string[]; maxLives: number; maxHeight: number; baseXp: number }
> = {
  easy: {
    maxLives: 3,
    maxHeight: 5,
    baseXp: 150,
    tokens: ["(", "[", "]", ")", "(", ")", "[", "]"],
  },
  medium: {
    maxLives: 3,
    maxHeight: 6,
    baseXp: 250,
    tokens: ["{", "(", "[", "]", "}", ")", "(", "{", "}", ")", "[", "]"],
  },
  hard: {
    maxLives: 2,
    maxHeight: 5,
    baseXp: 380,
    tokens: [
      "{",
      "[",
      "(",
      ")",
      "]",
      ")", // sneaky mismatch trap!
      "{",
      "(",
      "[",
      "]",
      ")",
      "}",
      "}", // empty-tube trap!
      "(",
      ")",
    ],
  },
};

const CODE_SNIPPETS = {
  python: `def is_balanced(tokens):
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    for ch in tokens:
        if ch in '([{':
            stack.append(ch)        # Push onto top
        elif not stack or stack.pop() != pairs[ch]:
            return False            # Reject mismatch!
    return len(stack) == 0`,
  javascript: `function isBalanced(tokens) {
  const stack = [];
  const pairs = { ")": "(", "]": "[", "}": "{" };
  for (const ch of tokens) {
    if ("([{".includes(ch)) stack.push(ch);
    else if (stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
}`,
  cpp: `bool isBalanced(string s) {
  stack<char> st;
  for (char c : s) {
    if (c == '(' || c == '[' || c == '{') st.push(c);
    else {
      if (st.empty()) return false;
      char t = st.top(); st.pop();
      if ((c==')' && t!='(') || (c==']' && t!='[') || (c=='}' && t!='{'))
        return false;
    }
  }
  return st.empty();
}`,
};

export function BracketBlasterGame({
  duelLabel,
}: {
  duelLabel?: string | null;
}) {
  const soundOn = useArcadeStore((s) => s.soundOn);
  const recordLevelWin = useArcadeStore((s) => s.recordLevelWin);

  const [difficulty, setDifficulty] = React.useState<GameDifficulty>("easy");
  const cfg = SEQUENCES[difficulty];

  const [idx, setIdx] = React.useState(0);
  const [tube, setTube] = React.useState<string[]>([]);
  const [lives, setLives] = React.useState(cfg.maxLives);
  const [score, setScore] = React.useState(0);
  const [combo, setCombo] = React.useState(1);
  const [maxCombo, setMaxCombo] = React.useState(1);
  const [note, setNote] = React.useState("Load openers or blast matching top!");
  const [log, setLog] = React.useState<string[]>([]);
  const [wonData, setWonData] = React.useState<PostWinRevealData | null>(null);
  const [lostReason, setLostReason] = React.useState<string | null>(null);

  const resetRound = React.useCallback((nextDiff: GameDifficulty) => {
    const nc = SEQUENCES[nextDiff];
    setDifficulty(nextDiff);
    setIdx(0);
    setTube([]);
    setLives(nc.maxLives);
    setScore(0);
    setCombo(1);
    setMaxCombo(1);
    setNote("Load openers or blast matching top!");
    setLog([]);
    setWonData(null);
    setLostReason(null);
  }, []);

  const currentTok = cfg.tokens[idx];

  const handleMove = (action: "push" | "blast" | "deflect") => {
    if (wonData || lostReason || idx >= cfg.tokens.length) return;

    const isOpener = "([{".includes(currentTok);
    const topTok = tube[tube.length - 1];
    const matchesTop = !isOpener && topTok === MATCH_FOR[currentTok];
    const isTrap = !isOpener && !matchesTop;

    const correct =
      (action === "push" && isOpener) ||
      (action === "blast" && matchesTop) ||
      (action === "deflect" && isTrap);

    if (!correct) {
      const nl = lives - 1;
      setLives(nl);
      setCombo(1);
      playChestMiss(soundOn);
      if (isOpener) setNote(`'${currentTok}' is an opener—Load it into the tube!`);
      else if (matchesTop)
        setNote(`'${currentTok}' matches top '${topTok}'—Blast the pair!`);
      else
        setNote(
          topTok
            ? `Mismatch! '${currentTok}' doesn't match top '${topTok}'—Deflect it!`
            : `Tube is empty—'${currentTok}' is a trap! Deflect it!`
        );
      if (nl <= 0) {
        setLostReason("Containment shields cracked from mismatch hits!");
        playTorchOut(soundOn);
      }
      return;
    }

    let nextTube = tube;
    let msg = "";
    if (action === "push") {
      nextTube = [...tube, currentTok];
      msg = `Push '${currentTok}' (depth ${nextTube.length})`;
      setNote(`Stacked '${currentTok}' on top!`);
    } else if (action === "blast") {
      nextTube = tube.slice(0, -1);
      msg = `Pop & Blast '${topTok}${currentTok}' 💥`;
      setNote(`BOOM! Cleared '${topTok}${currentTok}'!`);
    } else {
      msg = `Deflected trap '${currentTok}' 🛡️`;
      setNote(`Nice! Trap '${currentTok}' deflected safely.`);
    }

    const nextCombo = combo + 1;
    const nextMax = Math.max(maxCombo, nextCombo);
    const gained = (action === "blast" ? 90 : 50) * nextCombo;
    const nextScore = score + gained;

    setTube(nextTube);
    setCombo(nextCombo);
    setMaxCombo(nextMax);
    setScore(nextScore);
    const nextLog = [...log.slice(-5), msg];
    setLog(nextLog);

    if (nextTube.length > cfg.maxHeight) {
      setLostReason("Tube overflowed! Too many unclosed brackets.");
      playTorchOut(soundOn);
      return;
    }

    const nextIdx = idx + 1;
    setIdx(nextIdx);

    if (nextIdx >= cfg.tokens.length) {
      const stars: 1 | 2 | 3 =
        lives === cfg.maxLives ? 3 : lives >= 2 ? 2 : 1;
      const totalXp = cfg.baseXp + stars * 35 + nextMax * 12;
      const res = recordLevelWin({
        levelKey: `bracket-blaster:${difficulty}`,
        movesUsed: cfg.tokens.length,
        xpEarned: totalXp,
        stars,
        combo: nextMax,
      });
      playChestFanfare(soundOn);
      setWonData({
        stars,
        xpEarned: totalXp,
        streakNote: res.welcomeStreakNote,
        conceptName: "Stack (LIFO)",
        whyItWorked:
          "Because only the MOST RECENTLY opened symbol sits on top of the tube, checking each incoming closer against only the top element validates nested structures in O(n)!",
        replaySummary: nextLog,
        codeSnippets: CODE_SNIPPETS,
        relatedProblem: {
          slug: "balanced-brackets",
          title: "Balanced Brackets",
          difficulty: "Easy",
        },
      });
    } else {
      playComboPop(soundOn, nextCombo);
    }
  };

  return (
    <SharedGameShell
      gameId="bracket-blaster"
      title="Bracket Blaster"
      emoji="💥"
      accentGradient="from-rose-600 via-orange-600 to-amber-600"
      tutorialShort="Load openers into the neon tube. Blast when an incoming closer matches the TOP piece—or Deflect sneaky traps!"
      controlsHint="You can ONLY touch the top bracket inside the tube."
      difficulty={difficulty}
      onDifficultyChange={resetRound}
      onRetry={() => resetRound(difficulty)}
      score={score}
      combo={combo}
      maxCombo={maxCombo}
      hudMetricLabel={`Token ${Math.min(idx + 1, cfg.tokens.length)}/${
        cfg.tokens.length
      } • Shield: ${lives}❤️`}
      wonData={wonData}
      lostReason={lostReason}
      duelLabel={duelLabel}
    >
      <div className="grid gap-6 md:grid-cols-[1fr_1.15fr] items-center">
        {/* Neon Stack Containment Tube */}
        <div className="flex flex-col items-center gap-3">
          <div className="font-mono text-xs font-bold text-amber-300 uppercase">
            Containment Tube (Top Accessible Only)
          </div>
          <div className="flex h-64 w-36 flex-col-reverse items-center justify-start gap-2 rounded-b-3xl rounded-t-xl border-x-4 border-b-4 border-cyan-400/50 bg-slate-950/90 p-3 shadow-inner">
            <AnimatePresence>
              {tube.map((ch, i) => {
                const isTop = i === tube.length - 1;
                return (
                  <motion.div
                    key={`${i}-${ch}`}
                    initial={{ y: -30, opacity: 0, scale: 0.85 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ scale: 1.3, opacity: 0 }}
                    className={cn(
                      "relative flex h-10 w-full items-center justify-center rounded-xl border-2 font-mono text-lg font-black",
                      COLOR_MAP[ch] ?? "border-slate-600",
                      isTop && "ring-2 ring-white/70"
                    )}
                  >
                    {ch}
                    {isTop && (
                      <span className="absolute -right-11 rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-black text-slate-950">
                        TOP
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {tube.length === 0 && (
              <span className="my-auto font-mono text-xs text-slate-500">
                Empty Tube
              </span>
            )}
          </div>
        </div>

        {/* Incoming Chute & Blast Controls */}
        <div className="space-y-5 text-center">
          <div className="space-y-2">
            <div className="font-mono text-xs uppercase text-slate-400">
              Incoming Energy Token
            </div>
            {currentTok ? (
              <motion.div
                key={`${idx}-${currentTok}`}
                initial={{ y: -18, scale: 0.85, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                className={cn(
                  "mx-auto flex h-24 w-24 items-center justify-center rounded-3xl border-4 font-mono text-5xl font-black shadow-2xl",
                  COLOR_MAP[currentTok] ?? "border-slate-500"
                )}
              >
                {currentTok}
              </motion.div>
            ) : (
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-emerald-400 bg-emerald-500/20 text-3xl">
                ✅
              </div>
            )}
            <p className="font-mono text-xs text-cyan-200">{note}</p>
          </div>

          {!wonData && !lostReason && (
            <div className="grid gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => handleMove("push")}
                className="rounded-xl border-2 border-cyan-400/70 bg-cyan-500/20 px-3 py-3 font-mono text-xs font-extrabold text-cyan-200 hover:bg-cyan-400 hover:text-slate-950 transition-colors cursor-pointer"
              >
                ⬇️ Load (Push)
              </button>
              <button
                type="button"
                onClick={() => handleMove("blast")}
                className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-3 py-3 font-mono text-xs font-extrabold text-slate-950 shadow-lg hover:scale-105 transition-transform cursor-pointer"
              >
                💥 Blast Top Match
              </button>
              <button
                type="button"
                onClick={() => handleMove("deflect")}
                className="rounded-xl border-2 border-rose-400/70 bg-rose-500/20 px-3 py-3 font-mono text-xs font-extrabold text-rose-200 hover:bg-rose-400 hover:text-slate-950 transition-colors cursor-pointer"
              >
                🛡️ Deflect Trap
              </button>
            </div>
          )}

          {/* Upcoming Queue Preview (Next 4 Tokens) */}
          <div className="flex items-center justify-center gap-2 pt-1">
            <span className="font-mono text-[11px] text-slate-500">Next:</span>
            {cfg.tokens.slice(idx + 1, idx + 6).map((t, k) => (
              <span
                key={k}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-slate-400"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </SharedGameShell>
  );
}
