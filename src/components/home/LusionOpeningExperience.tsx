"use client";

import * as React from "react";
import Link from "next/link";
import gsap from "gsap";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  PlayCircle,
  RotateCcw,
  Terminal,
  User,
  Zap,
} from "lucide-react";
import { useAuthStore } from "@/lib/stores/authStore";
import { LusionCanvas } from "./LusionCanvas";
import {
  playChestFanfare,
  playComboPop,
  playSliceSpark,
  playTorchOut,
} from "@/features/arcade/sound";
import { useArcadeStore } from "@/lib/stores/arcadeStore";
import { cn } from "@/lib/utils";

const SCALE_TIERS = [
  { label: "100", slow: "1 ms", fast: "<1 ms", opsSlow: "10⁴", opsFast: "660", crash: false, intensity: 0.15 },
  { label: "10K", slow: "950 ms", fast: "2 ms", opsSlow: "10⁸", opsFast: "1.3×10⁵", crash: false, intensity: 0.4 },
  { label: "100K", slow: "98s TLE", fast: "9 ms", opsSlow: "10¹⁰", opsFast: "1.6×10⁶", crash: true, intensity: 0.78 },
  { label: "1M", slow: "CRASH", fast: "18 ms", opsSlow: "10¹²", opsFast: "2.0×10⁷", crash: true, intensity: 1.0 },
] as const;

const RELATE_CASES = [
  {
    num: "001",
    app: "Google Maps Route",
    ds: "Graph + Dijkstra",
    detail:
      "Every city junction is a graph node, traffic delay is edge weight, and Dijkstra finds your shortest path in milliseconds.",
    tokens: ["Node(Home)", "→ 4m →", "Main Rd", "→ 6m →", "Campus"],
  },
  {
    num: "002",
    app: "Ctrl + Z Undo History",
    ds: "Stack (LIFO)",
    detail:
      "Every keystroke pushes a snapshot onto a Last-In, First-Out Stack so pressing Undo rewinds time in O(1).",
    tokens: ["Push(Edit 3)", "→", "Pop()", "→", "Restore Edit 2"],
  },
  {
    num: "003",
    app: "Search Autocomplete",
    ds: "Trie (Prefix Tree)",
    detail:
      "Typing s → t → a walks three shared characters down a tree instead of scanning millions of words.",
    tokens: ["s", "→ st", "→ sta", "→ stack / star"],
  },
  {
    num: "004",
    app: "Instagram & Cache Feed",
    ds: "Hash Map + Doubly List",
    detail:
      "Hash tables jump straight to any key in O(1), while a doubly linked list moves fresh items to the front.",
    tokens: ["hash(key)", "→ bucket[7]", "→ O(1) instant hit"],
  },
] as const;

const CAPABILITY_CARDS = [
  {
    letter: "P",
    title: "Pattern Vision",
    accent: "from-cyan-500/25 via-blue-600/15 to-slate-950 border-cyan-400/40",
    badge: "WHY SOLVE DSA",
    frontPoints: [
      "Turn 300 problems into ~15 core patterns",
      "Read N <= 10⁵ constraint → pick O(n log n)",
      "Crack OA & interview rounds calmly",
    ],
    backInsight:
      "You don't memorize code. You learn a compact set of reusable invariants that unlock unseen problems.",
  },
  {
    letter: "M",
    title: "Memory Truth",
    accent: "from-violet-500/25 via-indigo-700/15 to-slate-950 border-violet-400/40",
    badge: "HOW HARDWARE THINKS",
    frontPoints: [
      "Watch Stack frames grow on recursion",
      "Trace Heap malloc() pointers in RAM",
      "Understand CPU cache & O(1) indexing",
    ],
    backInsight:
      "Bugs make sense the moment you visualize Stack frames vs Heap pointers instead of guessing.",
  },
  {
    letter: "A",
    title: "Play First, Win First",
    accent: "from-rose-500/25 via-pink-700/15 to-slate-950 border-rose-400/40",
    badge: "CSE INTEREST ENGINE",
    frontPoints: [
      "Beat 2-minute Arcade games before formulas",
      "Sliding Window, Two Pointers, Binary Search",
      "Earn XP, stars & duel campus friends",
    ],
    backInsight:
      "Boredom comes from reading dry theorems first. Feeling the smart move win inside a game flips a switch.",
  },
  {
    letter: "S",
    title: "Build At Scale",
    accent: "from-emerald-500/25 via-teal-700/15 to-slate-950 border-emerald-400/40",
    badge: "REAL ENGINEERING",
    frontPoints: [
      "Zero-config Web IDE in 16 languages",
      "Ship algorithms that survive 1M users",
      "300 curated problems + 5-min courses",
    ],
    backInsight:
      "The difference between an app that stalls in production and one that feels instant is almost always an algorithm.",
  },
] as const;

const CHEST_TOTAL = 16;
const MAX_TRIES = 4;

export function LusionOpeningExperience() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const recordLevelWin = useArcadeStore((s) => s.recordLevelWin);
  const currentUser = useAuthStore((s) => s.currentUser);
  const profiles = useAuthStore((s) => s.profiles);
  const activeProfile = currentUser ? profiles[currentUser.id] : null;

  // Open automatically every time someone visits `/`
  const [open, setOpen] = React.useState(true);
  const [preloadDone, setPreloadDone] = React.useState(prefersReducedMotion);
  const [preloadPct, setPreloadPct] = React.useState(prefersReducedMotion ? 100 : 0);
  const [soundOn, setSoundOn] = React.useState(false);

  // Interactive chapter widgets
  const [scaleIdx, setScaleIdx] = React.useState(2);
  const [raceRunId, setRaceRunId] = React.useState(0);
  const [teamIdx, setTeamIdx] = React.useState(0);
  const [flippedCard, setFlippedCard] = React.useState<string | null>(null);

  // Mini 16-chest binary search duel in Chapter 4
  const [targetChest, setTargetChest] = React.useState(11);
  const [lo, setLo] = React.useState(1);
  const [hi, setHi] = React.useState(CHEST_TOTAL);
  const [tries, setTries] = React.useState<number[]>([]);
  const [chestMsg, setChestMsg] = React.useState(
    "One sorted chest holds Gold. Click the middle (#8 or #9) to eliminate half instantly."
  );
  const [miniWon, setMiniWon] = React.useState(false);
  const [miniLost, setMiniLost] = React.useState(false);
  const [xpAwarded, setXpAwarded] = React.useState(false);

  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const progressBarRef = React.useRef<HTMLDivElement | null>(null);
  const chapterBadgeRef = React.useRef<HTMLSpanElement | null>(null);
  const soundWaveCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const cursorRef = React.useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = React.useRef(0);
  const scaleFactorRef = React.useRef<number>(SCALE_TIERS[2].intensity);

  React.useEffect(() => {
    scaleFactorRef.current = SCALE_TIERS[scaleIdx].intensity;
  }, [scaleIdx]);

  // Listen for hero replay trigger
  React.useEffect(() => {
    const onReplay = () => {
      setOpen(true);
      scrollProgressRef.current = 0;
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    };
    window.addEventListener("s2h:open-welcome-arcade", onReplay);
    return () => window.removeEventListener("s2h:open-welcome-arcade", onReplay);
  }, []);

  // Lusion 000 -> 100 odometer preloader
  React.useEffect(() => {
    if (!open || preloadDone) return;
    let frame = 0;
    const start = performance.now();
    const duration = 950;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setPreloadPct(Math.round(eased * 100));
      if (p < 1) {
        frame = requestAnimationFrame(step);
      } else {
        setTimeout(() => setPreloadDone(true), 180);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [open, preloadDone]);

  // GSAP entrance polish after preloader finishes
  React.useEffect(() => {
    if (!open || !preloadDone || prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.from(".lusion-hero-stagger", {
        y: 28,
        opacity: 0,
        duration: 0.75,
        stagger: 0.09,
        ease: "power3.out",
      });
    }, scrollContainerRef);
    return () => ctx.revert();
  }, [open, preloadDone, prefersReducedMotion]);

  // Scroll listener updating GPU shader ref + thin right progress bar directly (0 re-renders)
  React.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!open || !el) return;
    const onScroll = () => {
      const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      const p = Math.max(0, Math.min(1, el.scrollTop / maxScroll));
      scrollProgressRef.current = p;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleY(${Math.max(0.06, p)})`;
      }
      if (chapterBadgeRef.current) {
        const ch =
          p < 0.18
            ? "01 • OPENING"
            : p < 0.38
            ? "02 • IMPORTANCE"
            : p < 0.58
            ? "03 • RELATE"
            : p < 0.82
            ? "04 • WHY SOLVE & PLAY"
            : "05 • ENTER LAB";
        chapterBadgeRef.current.textContent = ch;
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener("scroll", onScroll);
  }, [open]);

  // Escape closes opening experience
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Lusion header sound equalizer micro-canvas
  React.useEffect(() => {
    const c = soundWaveCanvasRef.current;
    if (!open || !c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const draw = (now: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.strokeStyle = soundOn ? "#38bdf8" : "#94a3b8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const midY = c.height / 2;
      for (let x = 0; x <= c.width; x++) {
        const amp = soundOn ? Math.sin(now * 0.008 + x * 0.45) * 4.5 : 0.6;
        const y = midY + amp * Math.sin((x / c.width) * Math.PI);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [open, soundOn]);

  // Desktop custom cursor follower
  React.useEffect(() => {
    if (!open || prefersReducedMotion) return;
    const el = cursorRef.current;
    if (!el) return;
    let cx = -100, cy = -100, tx = -100, ty = -100;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
    };
    const tick = () => {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      el.style.transform = `translate3d(${cx - 14}px, ${cy - 14}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [open, prefersReducedMotion]);

  const handleChestPick = (num: number) => {
    if (miniWon || miniLost || num < lo || num > hi) return;
    const nextTries = [...tries, num];
    setTries(nextTries);

    if (num === targetChest) {
      setMiniWon(true);
      setLo(num);
      setHi(num);
      setChestMsg(
        `GOLD FOUND IN ${nextTries.length} CLICK${nextTries.length > 1 ? "S" : ""}! Half-halving beats brute force every time.`
      );
      playChestFanfare(soundOn);
      if (!xpAwarded) {
        setXpAwarded(true);
        recordLevelWin({
          levelKey: "welcome-quest:lusion",
          movesUsed: nextTries.length,
          xpEarned: 50,
          stars: 3,
          combo: nextTries.length,
        });
      }
      return;
    }

    if (nextTries.length >= MAX_TRIES) {
      setMiniLost(true);
      setChestMsg(`Torch out! Gold was in #${targetChest}. Always split right down the middle!`);
      playTorchOut(soundOn);
      return;
    }

    if (num < targetChest) {
      const nLo = num + 1;
      setLo(nLo);
      setChestMsg(`#${num} too LOW → 1..${num} shattered. Search [${nLo}..${hi}]`);
      playSliceSpark(soundOn, (hi - nLo + 1) / CHEST_TOTAL);
    } else {
      const nHi = num - 1;
      setHi(nHi);
      setChestMsg(`#${num} too HIGH → ${num}..${CHEST_TOTAL} shattered. Search [${lo}..${nHi}]`);
      playSliceSpark(soundOn, (nHi - lo + 1) / CHEST_TOTAL);
    }
  };

  const resetMiniChest = () => {
    const picks = [5, 6, 7, 10, 11, 12, 13, 14];
    setTargetChest(picks[Math.floor(Math.random() * picks.length)] ?? 11);
    setLo(1);
    setHi(CHEST_TOTAL);
    setTries([]);
    setMiniWon(false);
    setMiniLost(false);
    setChestMsg("New dungeon! Click the middle chest to slice half away.");
  };

  if (!open) return null;

  const activeScale = SCALE_TIERS[scaleIdx];
  const activeRelate = RELATE_CASES[teamIdx];
  const pctStr = String(preloadPct).padStart(3, "0");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stack2Heap Immersive Algorithm Opening"
      className="fixed inset-0 z-50 overflow-hidden bg-[#020022] text-white"
    >
      {/* Live WebGL2 + 3D Geometry Canvas */}
      <LusionCanvas
        scrollProgressRef={scrollProgressRef}
        scaleFactorRef={scaleFactorRef}
        reducedMotion={prefersReducedMotion}
      />

      {/* Custom Lusion-style Trailing Reticle (desktop) */}
      {!prefersReducedMotion && (
        <div
          ref={cursorRef}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-50 hidden h-7 w-7 rounded-full border border-cyan-300/70 mix-blend-difference md:block"
        />
      )}

      {/* Lusion 000 -> 100 Preloader Overlay */}
      {!preloadDone && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#020022]">
          <div className="flex items-baseline gap-1 font-mono text-6xl font-black tracking-tighter text-white sm:text-8xl">
            <span>{pctStr}</span>
            <span className="text-xl text-cyan-400">%</span>
          </div>
          <p className="mt-3 font-mono text-[11px] tracking-[0.35em] text-cyan-300/75 uppercase">
            INITIALIZING ALGORITHM ENGINE
          </p>
          <button
            type="button"
            onClick={() => {
              setPreloadDone(true);
              setOpen(false);
            }}
            className="mt-8 rounded-full border border-white/20 px-4 py-1.5 font-mono text-xs text-white/75 transition-colors hover:border-cyan-400 hover:text-white cursor-pointer"
          >
            Skip Intro →
          </button>
        </div>
      )}

      {/* Fixed Minimalist Lusion-Style Header Chrome */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 py-4 sm:px-8 sm:py-6">
        <div className="pointer-events-auto flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/5 backdrop-blur-md">
            <span className="font-mono text-xs font-black tracking-tight text-cyan-300">
              S2H
            </span>
          </div>
          <div className="hidden sm:block">
            <div className="font-mono text-xs font-bold tracking-[0.22em] text-white">
              STACK2HEAP
            </div>
            <span
              ref={chapterBadgeRef}
              className="font-mono text-[10px] tracking-[0.18em] text-cyan-300/80"
            >
              01 • OPENING
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5">
          {/* Lusion Sound Wave Toggle Button */}
          <button
            type="button"
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              if (next) playComboPop(true, 3);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 backdrop-blur-md transition-colors hover:border-cyan-400 cursor-pointer"
            aria-label={soundOn ? "Mute sound effects" : "Enable sound effects"}
            title={soundOn ? "Sound On" : "Sound Off"}
          >
            <canvas
              ref={soundWaveCanvasRef}
              width={24}
              height={16}
              className="h-4 w-6"
            />
          </button>

          {/* Login / Profile CTA */}
          <Link
            href={activeProfile ? "/profile" : "/login"}
            onClick={() => setOpen(false)}
            className="flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-3.5 py-2 font-mono text-xs font-bold tracking-wider text-cyan-200 uppercase backdrop-blur-md transition-colors hover:bg-cyan-400 hover:text-[#020022]"
          >
            <User className="h-3.5 w-3.5" />
            <span>{activeProfile ? `@${activeProfile.handle}` : "OTP Login"}</span>
          </Link>

          {/* Lusion Pill Skip CTA */}
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="group flex items-center gap-2.5 rounded-full bg-white px-4 py-2 font-mono text-xs font-bold tracking-wider text-[#020022] uppercase shadow-lg shadow-cyan-500/20 transition-all hover:bg-cyan-300 cursor-pointer"
          >
            <span className="h-2 w-2 rounded-full bg-[#020022] transition-transform group-hover:scale-125" />
            <span>Skip Intro</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </header>

      {/* Right Edge Scroll Indicator */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/2 right-3 z-40 hidden h-36 w-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/15 sm:right-6 sm:block"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-top rounded-full bg-gradient-to-b from-cyan-300 via-violet-400 to-amber-300"
          style={{ transform: "scaleY(0.06)" }}
        />
      </div>

      {/* Scrollable Cinematic Narrative Container */}
      <div
        ref={scrollContainerRef}
        className="relative z-10 h-full w-full overflow-y-auto scroll-smooth"
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-10">
          {/* ════════════ CHAPTER 1: HERO (Lusion #about-who-subsection-we-are) ════════════ */}
          <section className="relative flex min-h-[96vh] flex-col justify-between pt-28 pb-14">
            {/* Top 5 Architectural Crosshairs */}
            <div className="lusion-hero-stagger flex items-center justify-between font-mono text-sm text-cyan-300/60">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i}>+</span>
              ))}
            </div>

            <div className="my-auto grid items-end gap-10 py-10 lg:grid-cols-[1.25fr_0.9fr]">
              <div className="lusion-hero-stagger space-y-5">
                <div className="font-mono text-xs tracking-[0.3em] text-cyan-300 uppercase">
                  WE ARE STACK2HEAP
                </div>
                <h1 className="text-5xl font-black tracking-tighter text-white sm:text-7xl lg:text-[5.5rem] lg:leading-[0.94]">
                  STOP FEARING
                  <br />
                  <span className="bg-gradient-to-r from-cyan-300 via-sky-200 to-violet-300 bg-clip-text text-transparent">
                    ALGORITHMS.
                  </span>
                </h1>
                <p className="max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
                  Every CSE student knows coding syntax.{" "}
                  <span className="italic text-white">Very few see the geometry underneath.</span>{" "}
                  Scroll down to feel why DSA runs the world—or jump straight into the platform.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      scrollContainerRef.current?.scrollTo({
                        top: window.innerHeight * 0.92,
                        behavior: "smooth",
                      });
                    }}
                    className="rounded-full border border-cyan-400/60 bg-cyan-500/15 px-5 py-2.5 font-mono text-xs font-semibold tracking-wider text-cyan-200 uppercase backdrop-blur-md transition-all hover:bg-cyan-400 hover:text-[#020022] cursor-pointer"
                  >
                    Explore the Story ↓
                  </button>
                  <Link href="/arcade" onClick={() => setOpen(false)}>
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 font-mono text-xs font-semibold tracking-wider text-white uppercase backdrop-blur-md transition-colors hover:border-emerald-400 hover:text-emerald-300">
                      <Gamepad2 className="h-3.5 w-3.5" />
                      Play Arcade Direct
                    </span>
                  </Link>
                </div>
              </div>

              <div className="lusion-hero-stagger space-y-3 border-l border-white/15 pl-6 lg:text-right lg:border-l-0 lg:border-r lg:pr-6">
                <div className="font-mono text-xs tracking-[0.28em] text-slate-400 uppercase">
                  CRAFTING VISUAL INTUITION
                </div>
                <p className="text-xl font-light italic text-slate-200 sm:text-2xl">
                  &ldquo;You are not a line of code—you are the architect directing how data flows.&rdquo;
                </p>
                <div className="font-mono text-[11px] tracking-[0.25em] text-cyan-300 uppercase">
                  SCROLL TO EXPLORE ↓
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between font-mono text-sm text-cyan-300/60">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i}>+</span>
              ))}
            </div>
          </section>

          {/* ════════════ CHAPTER 2: IMPORTANCE OF DSA (Singularity Scale Race) ════════════ */}
          <section className="relative flex min-h-[92vh] flex-col justify-center py-20">
            <div className="grid items-center gap-10 lg:grid-cols-[0.95fr_1.15fr]">
              <div className="space-y-5">
                <div className="font-mono text-xs tracking-[0.28em] text-amber-300 uppercase">
                  01 / THE IMPORTANCE OF DSA
                </div>
                <h2 className="text-4xl font-black tracking-tight sm:text-5xl">
                  When <span className="text-amber-300">100</span> users become{" "}
                  <span className="text-cyan-300">1,000,000</span>.
                </h2>
                <p className="text-base leading-relaxed text-slate-300">
                  <span className="italic text-white">With small inputs, every solution looks equal.</span>{" "}
                  Raise the real-world user load below and watch Brute Force hit the black-hole event horizon while smart algorithms slice through in milliseconds.
                </p>
                <div className="rounded-2xl border border-amber-400/25 bg-slate-950/60 p-4 font-mono text-xs text-amber-200/90 backdrop-blur-md">
                  Same Python. Same C++. Only DSA decides if your server survives placement tests &amp; real users.
                </div>
              </div>

              {/* Interactive Singularity Complexity Simulator */}
              <div className="rounded-3xl border border-white/15 bg-slate-950/65 p-6 shadow-2xl backdrop-blur-xl">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs tracking-wider text-slate-300 uppercase">
                    USER LOAD (N):{" "}
                    <strong className="text-base text-cyan-300">
                      {activeScale.label}
                    </strong>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SCALE_TIERS.map((tier, idx) => (
                      <button
                        key={tier.label}
                        type="button"
                        onClick={() => {
                          setScaleIdx(idx);
                          setRaceRunId((r) => r + 1);
                          playComboPop(soundOn, idx + 1);
                        }}
                        className={cn(
                          "rounded-full border px-3 py-1 font-mono text-xs transition-all cursor-pointer",
                          scaleIdx === idx
                            ? "border-cyan-300 bg-cyan-400 text-[#020022] font-bold"
                            : "border-white/15 bg-white/5 text-slate-300 hover:border-cyan-400/60"
                        )}
                      >
                        {tier.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <div className="flex justify-between font-mono text-xs">
                      <span className="text-rose-300">
                        🐢 Naive Nested Loop O(n²) • {activeScale.opsSlow} ops
                      </span>
                      <span className="font-bold text-rose-400">
                        {activeScale.slow}
                      </span>
                    </div>
                    <div className="h-3.5 overflow-hidden rounded-full bg-white/10 p-0.5">
                      <motion.div
                        key={`s-${scaleIdx}-${raceRunId}`}
                        initial={{ width: "5%" }}
                        animate={{ width: activeScale.crash ? "36%" : "100%" }}
                        transition={{ duration: activeScale.crash ? 1.0 : 0.6 }}
                        className={cn(
                          "h-full rounded-full",
                          activeScale.crash
                            ? "bg-gradient-to-r from-rose-600 to-amber-500"
                            : "bg-amber-400"
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between font-mono text-xs">
                      <span className="text-cyan-300">
                        ⚡ Optimal Algorithm O(n log n) • {activeScale.opsFast} ops
                      </span>
                      <span className="font-bold text-emerald-400">
                        {activeScale.fast}
                      </span>
                    </div>
                    <div className="h-3.5 overflow-hidden rounded-full bg-white/10 p-0.5">
                      <motion.div
                        key={`f-${scaleIdx}-${raceRunId}`}
                        initial={{ width: "5%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: 0.35 }}
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setRaceRunId((r) => r + 1);
                      playComboPop(soundOn, scaleIdx + 2);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-1.5 font-mono text-xs font-bold text-[#020022] cursor-pointer"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    REPLAY RACE
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ════════════ CHAPTER 3: HOW TO RELATE (Lusion #about-who-team Inspector) ════════════ */}
          <section className="relative flex min-h-[92vh] flex-col justify-center py-20">
            <div className="mb-10 flex items-center justify-between font-mono text-sm text-cyan-300/60">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i}>+</span>
              ))}
            </div>

            <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
              {/* Left: Lusion [[ 001 ]] Carousel Widget */}
              <div className="rounded-3xl border border-white/15 bg-slate-950/65 p-6 backdrop-blur-xl sm:p-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-2xl font-bold text-cyan-300">
                    <span className="text-white/40">[[</span>
                    <span>{activeRelate.num}</span>
                    <span className="text-white/40">]]</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSliceSpark(soundOn, 0.5);
                        setTeamIdx((i) => (i - 1 + RELATE_CASES.length) % RELATE_CASES.length);
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 hover:border-cyan-400 cursor-pointer"
                      aria-label="Previous daily app example"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSliceSpark(soundOn, 0.5);
                        setTeamIdx((i) => (i + 1) % RELATE_CASES.length);
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 hover:border-cyan-400 cursor-pointer"
                      aria-label="Next daily app example"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs tracking-wider text-violet-300 uppercase">
                    <span className="grid grid-cols-2 gap-0.5">
                      <span className="h-1.5 w-1.5 bg-white" />
                      <span className="h-1.5 w-1.5 bg-white" />
                      <span className="h-1.5 w-1.5 bg-white" />
                      <span className="h-1.5 w-1.5 bg-white" />
                    </span>
                    {activeRelate.ds}
                  </div>
                  <h3 className="text-3xl font-black tracking-tight text-white">
                    {activeRelate.app}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-300">
                    {activeRelate.detail}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-2 font-mono text-xs">
                    {activeRelate.tokens.map((tk) => (
                      <span
                        key={tk}
                        className="rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-cyan-200"
                      >
                        {tk}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Compass Indicator Dots */}
                <div className="mt-7 flex items-center justify-between border-t border-white/10 pt-4">
                  <div className="flex gap-2">
                    {RELATE_CASES.map((item, idx) => (
                      <button
                        key={item.num}
                        type="button"
                        onClick={() => {
                          playComboPop(soundOn, idx + 1);
                          setTeamIdx(idx);
                        }}
                        className={cn(
                          "h-2 rounded-full transition-all cursor-pointer",
                          teamIdx === idx
                            ? "w-8 bg-cyan-400"
                            : "w-2 bg-white/25 hover:bg-white/50"
                        )}
                        aria-label={`Select example ${item.num}`}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    CLICK TO INSPECT
                  </span>
                </div>
              </div>

              {/* Right: Lusion Editorial Typography */}
              <div className="space-y-4">
                <div className="font-mono text-xs tracking-[0.28em] text-cyan-300 uppercase">
                  02 / HOW TO RELATE TO DSA
                </div>
                <h2 className="text-4xl font-black tracking-tight sm:text-6xl">
                  ALREADY IN YOUR PHONE.
                </h2>
                <p className="text-base leading-relaxed text-slate-300">
                  Algorithms aren&apos;t alien textbook puzzles. Every swipe on Instagram, route on Maps, undo in VS Code, and ticket line at college{" "}
                  <span className="italic text-white">is a data structure in motion.</span>{" "}
                  Once you recognize the real-world clue, choosing the right pattern becomes automatic.
                </p>
              </div>
            </div>
          </section>

          {/* ════════════ CHAPTER 4: WHY SOLVE + 4 LUSION CARDS + PLAYABLE CHESTS ════════════ */}
          <section className="relative space-y-12 py-20">
            {/* Giant Background Statement echoing #about-award-title */}
            <div className="space-y-3 text-center">
              <div className="font-mono text-xs tracking-[0.3em] text-rose-300 uppercase">
                03 / WHY SOLVE &amp; HOW TO FALL IN LOVE WITH DSA
              </div>
              <h2 className="text-4xl font-black tracking-tighter text-white sm:text-6xl lg:text-7xl">
                YOU ARE NOT A LINE OF CODE.
              </h2>
              <p className="mx-auto max-w-2xl text-sm text-slate-300 sm:text-base">
                Tap any card below to flip our 4-pillar philosophy—then test your instinct in a 10-second dungeon below.
              </p>
            </div>

            {/* Lusion 4 Perspective Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CAPABILITY_CARDS.map((card) => {
                const flipped = flippedCard === card.letter;
                return (
                  <button
                    key={card.letter}
                    type="button"
                    onClick={() => {
                      playComboPop(soundOn, 2);
                      setFlippedCard(flipped ? null : card.letter);
                    }}
                    className={cn(
                      "group relative flex min-h-[260px] flex-col justify-between rounded-3xl border bg-gradient-to-br p-5 text-left backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 cursor-pointer",
                      card.accent
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-mono text-[10px] tracking-widest text-white/60">
                          {card.badge}
                        </div>
                        <div className="mt-1 text-lg font-bold text-white">
                          {card.title}
                        </div>
                      </div>
                      <span className="font-mono text-3xl font-black text-white/30 transition-colors group-hover:text-white/80">
                        {card.letter}
                      </span>
                    </div>

                    {flipped ? (
                      <div className="my-4 rounded-2xl border border-white/15 bg-black/40 p-3.5 text-sm leading-relaxed text-cyan-100">
                        {card.backInsight}
                      </div>
                    ) : (
                      <ul className="my-4 space-y-2 text-xs text-slate-200">
                        {card.frontPoints.map((pt) => (
                          <li key={pt} className="flex items-start gap-2">
                            <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-cyan-300" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="flex items-center justify-between font-mono text-[10px] tracking-wider text-white/60 uppercase">
                      <span>{flipped ? "← FRONT" : "INSIGHT →"}</span>
                      <span>{card.letter}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Playable 10-Second Interactive Boss Mini-Game */}
            <div className="rounded-3xl border border-cyan-400/35 bg-slate-950/75 p-6 backdrop-blur-xl sm:p-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold tracking-widest text-emerald-300 uppercase">
                    LIVE CSE BOSS TEST • PLAY BEFORE READING THEORY
                  </span>
                  <h3 className="mt-1 text-xl font-bold text-white sm:text-2xl">
                    Find the Hidden Gold Chest in {MAX_TRIES} Clicks
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 font-mono text-xs text-amber-300">
                    Tries left: {Math.max(0, MAX_TRIES - tries.length)}
                  </span>
                  <button
                    type="button"
                    onClick={resetMiniChest}
                    className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1 font-mono text-xs text-slate-200 hover:border-cyan-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
              </div>

              <div
                className={cn(
                  "mb-4 rounded-2xl border px-4 py-2.5 font-mono text-xs sm:text-sm",
                  miniWon
                    ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                    : miniLost
                    ? "border-rose-400/60 bg-rose-500/20 text-rose-200"
                    : "border-cyan-400/35 bg-cyan-500/10 text-cyan-200"
                )}
              >
                {chestMsg}
              </div>

              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {Array.from({ length: CHEST_TOTAL }, (_, i) => i + 1).map((n) => {
                  const eliminated = n < lo || n > hi;
                  const picked = tries.includes(n);
                  const win = miniWon && n === targetChest;
                  const reveal = miniLost && n === targetChest;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={eliminated || picked || miniWon || miniLost}
                      onClick={() => handleChestPick(n)}
                      className={cn(
                        "flex h-12 flex-col items-center justify-center rounded-xl border font-mono text-xs font-bold transition-all",
                        win || reveal
                          ? "scale-105 border-amber-300 bg-gradient-to-br from-amber-400 to-orange-500 text-[#020022] shadow-lg"
                          : eliminated
                          ? "border-white/5 bg-black/30 text-white/20 opacity-35"
                          : picked
                          ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                          : "border-white/15 bg-white/5 text-white hover:-translate-y-0.5 hover:border-cyan-400 hover:bg-cyan-500/15 cursor-pointer"
                      )}
                    >
                      <span>{win || reveal ? "💎" : eliminated ? "✖" : `#${n}`}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ════════════ CHAPTER 5: FINALE PORTAL (Lusion #end-section) ════════════ */}
          <section className="relative flex min-h-[85vh] flex-col justify-between py-20">
            <div className="flex items-center justify-between font-mono text-sm text-cyan-300/60">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i}>+</span>
              ))}
            </div>

            <div className="my-auto space-y-8 text-center">
              <div className="font-mono text-xs tracking-[0.35em] text-cyan-300 uppercase">
                THE ALGORITHM IS WAITING
              </div>
              <h2 className="text-4xl font-black tracking-tighter text-white sm:text-7xl">
                READY TO PLAY, VISUALIZE &amp; CODE?
              </h2>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-mono text-xs font-black tracking-widest text-[#020022] uppercase shadow-xl shadow-cyan-500/20 transition-all hover:bg-cyan-300 cursor-pointer"
                >
                  Enter Stack2Heap Hub
                  <ArrowRight className="h-4 w-4" />
                </button>
                <Link href="/arcade" onClick={() => setOpen(false)}>
                  <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/60 bg-cyan-500/15 px-6 py-3.5 font-mono text-xs font-bold tracking-wider text-cyan-200 uppercase backdrop-blur-md transition-colors hover:bg-cyan-400 hover:text-[#020022]">
                    <Gamepad2 className="h-4 w-4" />
                    4-Zone Game Arcade
                  </span>
                </Link>
                <Link href="/playground" onClick={() => setOpen(false)}>
                  <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/50 bg-violet-500/15 px-6 py-3.5 font-mono text-xs font-bold tracking-wider text-violet-200 uppercase backdrop-blur-md transition-colors hover:bg-violet-400 hover:text-[#020022]">
                    <Terminal className="h-4 w-4" />
                    16-Language Web IDE
                  </span>
                </Link>
                <Link href="/videos" onClick={() => setOpen(false)}>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 font-mono text-xs font-bold tracking-wider text-white uppercase backdrop-blur-md transition-colors hover:border-white">
                    <PlayCircle className="h-4 w-4" />
                    Video Course
                  </span>
                </Link>
                <Link href={activeProfile ? "/profile" : "/login"} onClick={() => setOpen(false)}>
                  <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-500/15 px-6 py-3.5 font-mono text-xs font-bold tracking-wider text-amber-200 uppercase backdrop-blur-md transition-colors hover:bg-amber-400 hover:text-[#020022]">
                    <User className="h-4 w-4" />
                    {activeProfile ? `My Profile (@${activeProfile.handle})` : "OTP Sign In & Profile"}
                  </span>
                </Link>
              </div>
            </div>

            <div className="flex items-center justify-between font-mono text-sm text-cyan-300/60">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i}>+</span>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
