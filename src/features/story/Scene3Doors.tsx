"use client";

import * as React from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import {
  playDoorMiss,
  playShatterSlice,
  playSortWave,
  playVictoryChord,
} from "./sound";

gsap.registerPlugin(ScrollTrigger);

const TOTAL_DOORS = 1000;
const TARGET_DOOR = 742;

type DoorPhase = "random" | "sorting" | "sorted" | "won";

interface DoorItem {
  value: number; // 1..1000
  randomSlot: number; // 0..999
  sortedSlot: number; // value - 1
  x: number;
  y: number;
  w: number;
  h: number;
  status: "active" | "missed-random" | "eliminated" | "found";
  shatterDelay: number;
  flashAlpha: number;
}

interface ShardParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  alpha: number;
  color: string;
}

interface ShockwaveRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

function buildInitialDoors(): DoorItem[] {
  // Seeded deterministic shuffle so SSR and client agree cleanly
  const slots = Array.from({ length: TOTAL_DOORS }, (_, i) => i);
  let seed = 20261216;
  for (let i = slots.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = slots[i];
    slots[i] = slots[j];
    slots[j] = tmp;
  }

  return Array.from({ length: TOTAL_DOORS }, (_, idx) => {
    const value = idx + 1;
    return {
      value,
      randomSlot: slots[idx],
      sortedSlot: idx,
      x: 0,
      y: 0,
      w: 10,
      h: 10,
      status: "active",
      shatterDelay: 0,
      flashAlpha: 0,
    };
  });
}

const WARMUP_QUESTIONS = [
  {
    prompt: "Door 500 is TOO LOW. Which doors vanish?",
    options: ["1 to 500", "Only 500", "501 to 1,000"],
    correct: 0,
  },
  {
    prompt: "16 sorted doors. How many halves reach 1?",
    options: ["4 guesses", "8 guesses", "16 guesses"],
    correct: 0,
  },
  {
    prompt: "Too small — where does lo move?",
    options: ["mid + 1", "mid - 1", "0"],
    correct: 0,
  },
];

function resetDoorsActive(doors: DoorItem[]): DoorItem[] {
  return doors.map((d) => ({ ...d, status: "active", flashAlpha: 0 }));
}

function getInitialReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Scene3Doors({
  skipHref = "/problems",
}: {
  skipHref?: string;
}) {
  const outerRef = React.useRef<HTMLDivElement | null>(null);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const titleRef = React.useRef<HTMLHeadingElement | null>(null);
  const subRef = React.useRef<HTMLParagraphElement | null>(null);
  const victoryRef = React.useRef<HTMLDivElement | null>(null);

  const [phase, setPhase] = React.useState<DoorPhase>("random");
  const [randomClicks, setRandomClicks] = React.useState(0);
  const [sortedClicks, setSortedClicks] = React.useState(0);
  const [range, setRange] = React.useState<[number, number]>([1, TOTAL_DOORS]);
  const [clueText, setClueText] = React.useState<string>("Find door #742.");
  const [soundOn, setSoundOn] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(
    getInitialReducedMotion
  );
  const [warmupIdx, setWarmupIdx] = React.useState<number | null>(null);
  const [warmupChoice, setWarmupChoice] = React.useState<number | null>(null);

  // Mutable animation & physics state inside ref for 60 FPS canvas loop
  const engineRef = React.useRef({
    doors: buildInitialDoors(),
    particles: [] as ShardParticle[],
    rings: [] as ShockwaveRing[],
    motes: Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 97) % 100) / 100,
      y: ((i * 53) % 100) / 100,
      r: 0.9 + (i % 3) * 0.55,
      vx: ((i % 5) - 2) * 0.00012,
      vy: -0.00018 - (i % 4) * 0.00005,
      alpha: 0.14 + (i % 4) * 0.06,
    })) as AmbientMote[],
    sortMix: 0,
    cameraZoom: 1,
    shakeX: 0,
    shakeY: 0,
    parallaxY: 0,
    hoveredDoorIdx: -1,
    keyboardCursorIdx: 499,
    pointerX: 0,
    pointerY: 0,
    pointerActive: false,
    phase: "random" as DoorPhase,
    lo: 1,
    hi: TOTAL_DOORS,
    soundOn: false,
    reducedMotion: false,
    cols: 40,
    rows: 25,
    gridRect: { x: 0, y: 0, w: 0, h: 0 },
  });

  // Sync reactive UI toggles into engineRef inside effect cleanly
  React.useEffect(() => {
    engineRef.current.soundOn = soundOn;
  }, [soundOn]);

  React.useEffect(() => {
    engineRef.current.reducedMotion = reducedMotion;
  }, [reducedMotion]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const triggerSortWave = React.useCallback(() => {
    const eng = engineRef.current;
    if (eng.phase !== "random") return;
    eng.phase = "sorting";
    setPhase("sorting");
    setClueText("Sorting all 1,000 doors...");
    playSortWave(eng.soundOn);

    // Reset any random misses cleanly so all 1,000 doors enter Binary Search fresh
    eng.doors = resetDoorsActive(eng.doors);

    if (eng.reducedMotion) {
      eng.sortMix = 1;
      eng.phase = "sorted";
      eng.lo = 1;
      eng.hi = TOTAL_DOORS;
      setPhase("sorted");
      setRange([1, TOTAL_DOORS]);
      setSortedClicks(0);
      setClueText("Pick any door. Follow the clue.");
      return;
    }

    gsap.to(eng, {
      sortMix: 1,
      duration: 1.35,
      ease: "power3.inOut",
      onComplete: () => {
        eng.phase = "sorted";
        eng.lo = 1;
        eng.hi = TOTAL_DOORS;
        setPhase("sorted");
        setRange([1, TOTAL_DOORS]);
        setSortedClicks(0);
        setClueText("Pick any door. Follow the clue.");
      },
    });
  }, []);

  const handleReplay = React.useCallback(() => {
    const eng = engineRef.current;
    gsap.killTweensOf(eng);
    eng.doors = buildInitialDoors();
    eng.particles = [];
    eng.rings = [];
    eng.sortMix = 0;
    eng.cameraZoom = 1;
    eng.phase = "random";
    eng.lo = 1;
    eng.hi = TOTAL_DOORS;
    eng.keyboardCursorIdx = 499;
    setPhase("random");
    setRandomClicks(0);
    setSortedClicks(0);
    setRange([1, TOTAL_DOORS]);
    setClueText("Find door #742.");
    setWarmupIdx(null);
    setWarmupChoice(null);
  }, []);

  const spawnBurst = React.useCallback(
    (doorsToBurst: DoorItem[], color: string, maxParticles = 460) => {
      const eng = engineRef.current;
      if (eng.reducedMotion || doorsToBurst.length === 0) return;

      const step = Math.max(1, Math.ceil(doorsToBurst.length / (maxParticles / 2)));
      for (let i = 0; i < doorsToBurst.length; i += step) {
        const d = doorsToBurst[i];
        const cx = d.x + d.w / 2;
        const cy = d.y + d.h / 2;
        for (let k = 0; k < 2; k++) {
          if (eng.particles.length > 900) break;
          const angle = Math.random() * Math.PI * 2;
          const spd = 1.4 + Math.random() * 4.5;
          eng.particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd - 2.1,
            w: Math.max(3, d.w * (0.45 + Math.random() * 0.45)),
            h: Math.max(3, d.h * (0.45 + Math.random() * 0.45)),
            rot: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 0.28,
            alpha: 0.95,
            color,
          });
        }
      }
    },
    []
  );

  const openDoor = React.useCallback(
    (doorIdx: number) => {
      const eng = engineRef.current;
      const door = eng.doors[doorIdx];
      if (!door || eng.phase === "sorting" || eng.phase === "won") return;

      if (eng.phase === "random") {
        if (door.status !== "active") return;
        setRandomClicks((c) => {
          const next = c + 1;
          if (door.value === TARGET_DOOR) {
            door.status = "found";
            eng.phase = "won";
            setPhase("won");
            playVictoryChord(eng.soundOn);
            setClueText(`Found on click ${next}. Pure luck!`);
            return next;
          }
          door.status = "missed-random";
          door.flashAlpha = 1;
          playDoorMiss(eng.soundOn);

          if (!eng.reducedMotion) {
            gsap.fromTo(
              eng,
              { shakeX: -6, shakeY: 4 },
              {
                shakeX: 0,
                shakeY: 0,
                duration: 0.28,
                ease: "elastic.out(1, 0.3)",
              }
            );
          }

          eng.rings.push({
            x: door.x + door.w / 2,
            y: door.y + door.h / 2,
            r: 4,
            maxR: 42,
            alpha: 0.85,
            color: "#fb7185",
          });

          if (next >= 4) {
            setClueText(`Door #${door.value}. Exhausting, isn't it?`);
          } else {
            setClueText(`Door #${door.value} — wrong.`);
          }
          return next;
        });
        return;
      }

      // Sorted Binary Search Shatter Mode
      if (door.value < eng.lo || door.value > eng.hi) return;

      setSortedClicks((prev) => {
        const clicks = prev + 1;

        if (door.value === TARGET_DOOR) {
          door.status = "found";
          eng.phase = "won";
          setPhase("won");
          playVictoryChord(eng.soundOn);
          setClueText(`Found in ${clicks} clicks.`);

          // Dissolve remaining active doors into celebratory cyan sparks
          const leftovers = eng.doors.filter(
            (d) => d.status === "active" && d.value !== TARGET_DOOR
          );
          for (const ld of leftovers) ld.status = "eliminated";
          spawnBurst(leftovers, "#22d3ee", 400);

          eng.rings.push({
            x: door.x + door.w / 2,
            y: door.y + door.h / 2,
            r: 8,
            maxR: 280,
            alpha: 1,
            color: "#22d3ee",
          });

          if (!eng.reducedMotion) {
            gsap.to(eng, {
              cameraZoom: 1.08,
              duration: 1.1,
              ease: "power2.out",
            });
          }
          return clicks;
        }

        // Shatter the eliminated half
        let cutList: DoorItem[] = [];
        if (door.value < TARGET_DOOR) {
          cutList = eng.doors.filter(
            (d) => d.status === "active" && d.value <= door.value
          );
          eng.lo = door.value + 1;
          setClueText(`${door.value} → TOO LOW`);
        } else {
          cutList = eng.doors.filter(
            (d) => d.status === "active" && d.value >= door.value
          );
          eng.hi = door.value - 1;
          setClueText(`${door.value} ← TOO HIGH`);
        }

        for (const cd of cutList) {
          cd.status = "eliminated";
        }
        setRange([eng.lo, eng.hi]);

        const remainingRatio = (eng.hi - eng.lo + 1) / TOTAL_DOORS;
        playShatterSlice(eng.soundOn, remainingRatio);
        spawnBurst(cutList, "#38bdf8", 440);

        eng.rings.push({
          x: door.x + door.w / 2,
          y: door.y + door.h / 2,
          r: 6,
          maxR: 130,
          alpha: 0.9,
          color: "#22d3ee",
        });

        // Subtle zoom closer toward the surviving doors
        if (!eng.reducedMotion) {
          gsap.to(eng, {
            cameraZoom: 1 + (1 - remainingRatio) * 0.055,
            duration: 0.45,
            ease: "power2.out",
          });
        }

        return clicks;
      });
    },
    [spawnBurst]
  );

  // GSAP ScrollTrigger camera + kinetic typography reveal
  React.useLayoutEffect(() => {
    const outer = outerRef.current;
    const stage = stageRef.current;
    if (!outer || !stage) return;

    const ctx = gsap.context(() => {
      if (reducedMotion) {
        gsap.set([titleRef.current, subRef.current], {
          opacity: 1,
          y: 0,
          scale: 1,
        });
        return;
      }

      gsap.fromTo(
        titleRef.current,
        { opacity: 0, y: 28, scale: 0.94 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.85,
          ease: "power3.out",
        }
      );

      gsap.fromTo(
        subRef.current,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.75, delay: 0.15, ease: "power2.out" }
      );

      ScrollTrigger.create({
        trigger: outer,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const eng = engineRef.current;
          eng.parallaxY = (self.progress - 0.5) * 18;
          // Auto-advance scroll cue from Struggle -> Sorted if user keeps scrolling smoothly
          if (self.progress > 0.56 && eng.phase === "random") {
            triggerSortWave();
          }
        },
      });
    }, outer);

    return () => ctx.revert();
  }, [reducedMotion, triggerSortWave]);

  // Kinetic Victory Reveal animation
  React.useEffect(() => {
    if (phase !== "won" || !victoryRef.current) return;
    if (reducedMotion) {
      gsap.set(victoryRef.current, { opacity: 1, y: 0 });
      return;
    }
    const items = victoryRef.current.querySelectorAll("[data-reveal]");
    gsap.fromTo(
      items,
      { opacity: 0, y: 34, scale: 0.92 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.65,
        stagger: 0.24,
        ease: "power3.out",
      }
    );
  }, [phase, reducedMotion]);

  // Keyboard navigation across 1,000 doors
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (e.key === "m" || e.key === "M") {
        setSoundOn((s) => !s);
        return;
      }
      if (e.key === "r" || e.key === "R") {
        handleReplay();
        return;
      }

      const stepMap: Record<string, number> = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowDown: eng.cols,
        ArrowUp: -eng.cols,
      };

      if (e.key in stepMap) {
        e.preventDefault();
        const next = Math.max(
          0,
          Math.min(TOTAL_DOORS - 1, eng.keyboardCursorIdx + stepMap[e.key])
        );
        eng.keyboardCursorIdx = next;
        eng.hoveredDoorIdx = next;
        return;
      }

      if (e.key === "Enter" || e.key === " ") {
        if (
          document.activeElement?.tagName === "BUTTON" ||
          document.activeElement?.tagName === "A"
        ) {
          return;
        }
        e.preventDefault();
        openDoor(eng.keyboardCursorIdx);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleReplay, openDoor]);

  // High-DPI 60 FPS Canvas Rendering & Physics Loop
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = rect.width < 640;
      const eng = engineRef.current;
      eng.cols = isMobile ? 25 : 40;
      eng.rows = isMobile ? 40 : 25;

      const padX = isMobile ? 16 : Math.max(36, rect.width * 0.08);
      const topOffset = isMobile ? 165 : 175;
      const bottomPad = isMobile ? 96 : 84;
      eng.gridRect = {
        x: padX,
        y: topOffset,
        w: Math.max(200, rect.width - padX * 2),
        h: Math.max(220, rect.height - topOffset - bottomPad),
      };
    };

    resize();
    window.addEventListener("resize", resize);

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;
      const eng = engineRef.current;

      ctx.clearRect(0, 0, W, H);

      // Ambient background radial glow
      const bgGrad = ctx.createRadialGradient(
        W * 0.5,
        H * 0.48,
        20,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.65
      );
      bgGrad.addColorStop(0, "rgba(14, 116, 144, 0.14)");
      bgGrad.addColorStop(0.55, "rgba(15, 23, 42, 0.35)");
      bgGrad.addColorStop(1, "rgba(4, 7, 17, 0)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Ambient floating dust motes
      for (const m of eng.motes) {
        if (!eng.reducedMotion) {
          m.x = (m.x + m.vx + 1) % 1;
          m.y = (m.y + m.vy + 1) % 1;
        }
        ctx.fillStyle = `rgba(34, 211, 238, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x * W, m.y * H + eng.parallaxY * 0.4, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Camera Zoom + Shake Transform
      ctx.save();
      const cx = W / 2;
      const cy = H / 2;
      ctx.translate(cx + eng.shakeX, cy + eng.shakeY + eng.parallaxY);
      ctx.scale(eng.cameraZoom, eng.cameraZoom);
      ctx.translate(-cx, -cy);

      // Layout Doors interpolating smoothly between randomSlot and sortedSlot
      const { x: gx, y: gy, w: gw, h: gh } = eng.gridRect;
      const cellW = gw / eng.cols;
      const cellH = gh / eng.rows;
      const gap = Math.max(1.8, Math.min(cellW, cellH) * 0.16);
      const dw = Math.max(3, cellW - gap);
      const dh = Math.max(3, cellH - gap);

      const midVal = Math.floor((eng.lo + eng.hi) / 2);

      for (let i = 0; i < eng.doors.length; i++) {
        const d = eng.doors[i];
        const rCol = d.randomSlot % eng.cols;
        const rRow = Math.floor(d.randomSlot / eng.cols);
        const sCol = d.sortedSlot % eng.cols;
        const sRow = Math.floor(d.sortedSlot / eng.cols);

        const rx = gx + rCol * cellW + gap / 2;
        const ry = gy + rRow * cellH + gap / 2;
        const sx = gx + sCol * cellW + gap / 2;
        const sy = gy + sRow * cellH + gap / 2;

        // Per-door stagger during sorting wave
        const rawT = eng.sortMix;
        const staggerOffset = (sCol / eng.cols) * 0.25;
        const t =
          rawT <= 0
            ? 0
            : rawT >= 1
            ? 1
            : Math.max(0, Math.min(1, (rawT * 1.25 - staggerOffset)));
        const arcY = rawT > 0 && rawT < 1 ? Math.sin(t * Math.PI) * -16 : 0;

        d.x = rx + (sx - rx) * t;
        d.y = ry + (sy - ry) * t + arcY;
        d.w = dw;
        d.h = dh;

        if (d.flashAlpha > 0) {
          d.flashAlpha = Math.max(0, d.flashAlpha - 0.035);
        }

        if (d.status === "eliminated") {
          if (eng.reducedMotion) {
            ctx.fillStyle = "rgba(30, 41, 59, 0.18)";
            ctx.fillRect(d.x, d.y, d.w, d.h);
          }
          continue;
        }

        const isHovered = i === eng.hoveredDoorIdx;
        const isMidHint =
          eng.phase === "sorted" && d.value === midVal && d.status === "active";

        if (d.status === "found") {
          ctx.fillStyle = "#22d3ee";
          ctx.shadowColor = "#22d3ee";
          ctx.shadowBlur = 18;
          ctx.fillRect(d.x - 2, d.y - 2, d.w + 4, d.h + 4);
          ctx.shadowBlur = 0;
        } else if (d.status === "missed-random") {
          ctx.fillStyle = `rgba(244, 63, 94, ${0.18 + d.flashAlpha * 0.55})`;
          ctx.strokeStyle = "rgba(251, 113, 133, 0.65)";
          ctx.lineWidth = 1;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeRect(d.x, d.y, d.w, d.h);
        } else if (isHovered) {
          ctx.fillStyle = "rgba(34, 211, 238, 0.72)";
          ctx.fillRect(d.x - 1, d.y - 1, d.w + 2, d.h + 2);
        } else if (isMidHint) {
          const pulse = 0.55 + Math.sin(performance.now() * 0.006) * 0.25;
          ctx.fillStyle = `rgba(34, 211, 238, ${pulse * 0.35})`;
          ctx.strokeStyle = `rgba(34, 211, 238, ${pulse})`;
          ctx.lineWidth = 1.4;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeRect(d.x, d.y, d.w, d.h);
        } else {
          ctx.fillStyle =
            eng.phase === "sorted"
              ? "rgba(34, 211, 238, 0.22)"
              : "rgba(34, 211, 238, 0.11)";
          ctx.strokeStyle =
            eng.phase === "sorted"
              ? "rgba(34, 211, 238, 0.45)"
              : "rgba(56, 189, 248, 0.24)";
          ctx.lineWidth = 0.85;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeRect(d.x, d.y, d.w, d.h);
        }
      }

      // Draw Shatter Shards
      for (let i = eng.particles.length - 1; i >= 0; i--) {
        const p = eng.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.rot += p.vr;
        p.alpha -= 0.022;

        if (p.alpha <= 0 || p.y > H + 40) {
          eng.particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      // Draw Shockwave Rings
      for (let i = eng.rings.length - 1; i >= 0; i--) {
        const rg = eng.rings[i];
        rg.r += (rg.maxR - rg.r) * 0.14;
        rg.alpha -= 0.032;
        if (rg.alpha <= 0) {
          eng.rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = rg.alpha;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      // Magnifier Loupe Pill above hovered door (for effortless desktop + mobile tap precision)
      if (
        eng.hoveredDoorIdx >= 0 &&
        eng.phase !== "won" &&
        eng.phase !== "sorting"
      ) {
        const hd = eng.doors[eng.hoveredDoorIdx];
        if (hd && hd.status !== "eliminated") {
          const label =
            eng.phase === "sorted" ? `Door #${hd.value}` : "Open ?";
          const lx = Math.max(54, Math.min(W - 54, hd.x + hd.w / 2));
          const ly = Math.max(92, hd.y - 20);
          ctx.save();
          ctx.fillStyle = "rgba(4, 7, 17, 0.9)";
          ctx.strokeStyle = "rgba(34, 211, 238, 0.85)";
          ctx.lineWidth = 1.2;
          const bw = 92;
          const bh = 26;
          ctx.beginPath();
          ctx.roundRect(lx - bw / 2, ly - bh / 2, bw, bh, 999);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#f8fafc";
          ctx.font = "600 11px var(--font-jetbrains-mono), monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, lx, ly + 0.5);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const findNearestDoorAt = (clientX: number, clientY: number): number => {
    const canvas = canvasRef.current;
    if (!canvas) return -1;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const eng = engineRef.current;
    let bestIdx = -1;
    let bestDist = Infinity;

    for (let i = 0; i < eng.doors.length; i++) {
      const d = eng.doors[i];
      if (d.status === "eliminated") continue;
      if (eng.phase === "sorted" && (d.value < eng.lo || d.value > eng.hi)) {
        continue;
      }
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      const dist = (x - cx) ** 2 + (y - cy) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    // Require proximity within reasonable tap radius (~36px)
    return bestDist <= 36 * 36 ? bestIdx : -1;
  };

  const remainingCount = range[1] - range[0] + 1;

  return (
    <div
      ref={outerRef}
      className="relative min-h-[210vh] bg-[#040711] text-slate-50 selection:bg-cyan-400 selection:text-slate-950"
    >
      {/* Top Minimal HUD Bar */}
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <svg
            viewBox="0 0 28 28"
            className="h-6 w-6 text-cyan-400"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="3"
              width="20"
              height="22"
              rx="3"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <circle cx="18" cy="14" r="1.8" fill="currentColor" />
          </svg>
          <span className="font-mono text-xs tracking-[0.22em] text-slate-400 uppercase">
            Why DSA? • Scene 03
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-950/70 px-3 py-1.5 font-mono text-[11px] text-slate-300 backdrop-blur-md transition-colors hover:border-cyan-400/60 hover:text-cyan-300 cursor-pointer"
          >
            {soundOn ? (
              <Volume2 className="h-3.5 w-3.5 text-cyan-400" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>Sound: {soundOn ? "On" : "Off"}</span>
          </button>

          <Link
            href={skipHref}
            className="rounded-full border border-slate-800 bg-slate-950/70 px-3.5 py-1.5 font-mono text-[11px] text-slate-300 backdrop-blur-md transition-colors hover:border-cyan-400 hover:text-cyan-300"
          >
            Skip →
          </Link>
        </div>
      </header>

      {/* Pinned 100vh Cinema Stage */}
      <div
        ref={stageRef}
        className="sticky top-0 h-screen w-full overflow-hidden"
      >
        {/* Interactive 60 FPS Door & Particle Canvas */}
        <canvas
          ref={canvasRef}
          onPointerMove={(e) => {
            const idx = findNearestDoorAt(e.clientX, e.clientY);
            engineRef.current.hoveredDoorIdx = idx;
            engineRef.current.pointerX = e.clientX;
            engineRef.current.pointerY = e.clientY;
            engineRef.current.pointerActive = true;
          }}
          onPointerLeave={() => {
            engineRef.current.hoveredDoorIdx = -1;
            engineRef.current.pointerActive = false;
          }}
          onClick={(e) => {
            const idx = findNearestDoorAt(e.clientX, e.clientY);
            if (idx >= 0) {
              engineRef.current.keyboardCursorIdx = idx;
              openDoor(idx);
            }
          }}
          className="h-full w-full cursor-crosshair touch-none"
        />

        {/* Kinetic Scene Title & Live Clue Overlay (Strictly < 10 words, Zero Cards) */}
        <div className="pointer-events-none fixed inset-x-0 top-14 flex flex-col items-center px-4 text-center sm:top-16">
          <h1
            ref={titleRef}
            className="text-3xl font-bold tracking-tight text-white sm:text-5xl"
          >
            You are the computer.
          </h1>
          <p
            ref={subRef}
            className="mt-2 font-mono text-sm font-medium text-cyan-300 sm:text-base"
          >
            {phase === "random" &&
              `1,000 doors. ${clueText} (${randomClicks} tried)`}
            {phase === "sorting" && "Sorting 1,000 doors..."}
            {phase === "sorted" &&
              `${clueText} (${sortedClicks}/10 • ${remainingCount} left)`}
            {phase === "won" && "Door #742 unlocked."}
          </p>
        </div>

        {/* Dynamic Struggle -> Sort Action Trigger (No Cards, Pure Kinetic Button) */}
        {phase === "random" && (
          <div className="pointer-events-none fixed inset-x-0 bottom-7 flex flex-col items-center gap-2 px-4">
            {randomClicks >= 3 && (
              <p className="font-mono text-xs text-rose-300 animate-pulse">
                What if all 1,000 were sorted?
              </p>
            )}
            <button
              type="button"
              onClick={triggerSortWave}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-cyan-400/70 bg-cyan-400/15 px-5 py-2.5 font-mono text-xs font-semibold text-cyan-200 shadow-[0_0_24px_rgba(34,211,238,0.28)] backdrop-blur-md transition-all hover:scale-105 hover:bg-cyan-400 hover:text-slate-950 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Sort the 1,000 doors
            </button>
          </div>
        )}

        {/* Sorted Mode Ambient Whisper */}
        {phase === "sorted" && (
          <div className="pointer-events-none fixed inset-x-0 bottom-7 flex items-center justify-center gap-4 px-4 font-mono text-xs text-slate-400">
            <span>Tap midpoint or any cyan door • Arrows + Enter</span>
          </div>
        )}

        {/* Huge Kinetic Victory Finale -> Gentle 3-Question Confidence Warm-Up */}
        {phase === "won" && (
          <div
            ref={victoryRef}
            className="pointer-events-none fixed inset-0 flex flex-col items-center justify-center bg-[#040711]/78 px-6 text-center backdrop-blur-[3px]"
          >
            {warmupIdx === null ? (
              <>
                <div
                  data-reveal
                  className="font-mono text-lg font-semibold text-cyan-300 sm:text-2xl"
                >
                  Found in {sortedClicks || randomClicks}{" "}
                  {(sortedClicks || randomClicks) === 1 ? "click" : "clicks"}.
                </div>
                <div
                  data-reveal
                  className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-6xl"
                >
                  That feeling?
                </div>
                <div
                  data-reveal
                  className="mt-2 bg-gradient-to-r from-cyan-300 to-sky-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-7xl"
                >
                  That&apos;s an algorithm.
                </div>

                <div
                  data-reveal
                  className="pointer-events-auto mt-8 flex flex-wrap items-center justify-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setWarmupIdx(0);
                      setWarmupChoice(null);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-cyan-400 px-6 py-2.5 font-mono text-xs font-bold text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.45)] transition-transform hover:scale-105 cursor-pointer"
                  >
                    Try 3 easy questions first →
                  </button>
                  <Link
                    href={skipHref}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-5 py-2.5 font-mono text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400"
                  >
                    Jump to code
                  </Link>
                  <button
                    type="button"
                    onClick={handleReplay}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-800 px-4 py-2.5 font-mono text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Replay
                  </button>
                </div>
              </>
            ) : warmupIdx < WARMUP_QUESTIONS.length ? (
              <div className="pointer-events-auto max-w-xl space-y-6">
                <div className="font-mono text-xs tracking-[0.22em] text-cyan-300 uppercase">
                  Quick Win {warmupIdx + 1} / {WARMUP_QUESTIONS.length}
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
                  {WARMUP_QUESTIONS[warmupIdx].prompt}
                </h2>
                <div className="flex flex-wrap justify-center gap-3">
                  {WARMUP_QUESTIONS[warmupIdx].options.map((opt, idx) => {
                    const isPicked = warmupChoice === idx;
                    const isRight = idx === WARMUP_QUESTIONS[warmupIdx].correct;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setWarmupChoice(idx);
                          if (isRight) {
                            playShatterSlice(soundOn, 0.8);
                          } else {
                            playDoorMiss(soundOn);
                          }
                        }}
                        className={
                          isPicked && isRight
                            ? "rounded-full border border-emerald-400 bg-emerald-400 px-6 py-2.5 font-mono text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.45)] cursor-pointer"
                            : isPicked && !isRight
                            ? "rounded-full border border-rose-400/70 bg-rose-500/20 px-6 py-2.5 font-mono text-xs text-rose-200 cursor-pointer"
                            : "rounded-full border border-slate-700 bg-slate-950/75 px-6 py-2.5 font-mono text-xs font-medium text-slate-100 transition-colors hover:border-cyan-400 cursor-pointer"
                        }
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {warmupChoice === WARMUP_QUESTIONS[warmupIdx].correct && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = warmupIdx + 1;
                      if (next === WARMUP_QUESTIONS.length) {
                        playVictoryChord(soundOn);
                      }
                      setWarmupIdx(next);
                      setWarmupChoice(null);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-cyan-400 px-6 py-2.5 font-mono text-xs font-bold text-slate-950 transition-transform hover:scale-105 cursor-pointer"
                  >
                    {warmupIdx === WARMUP_QUESTIONS.length - 1
                      ? "Finish →"
                      : "Next question →"}
                  </button>
                )}
              </div>
            ) : (
              <div className="pointer-events-auto space-y-5">
                <div className="font-mono text-sm font-semibold text-emerald-300">
                  3 / 3 Correct.
                </div>
                <h2 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
                  You&apos;re ready.
                </h2>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Link
                    href={skipHref}
                    className="inline-flex items-center gap-2 rounded-full bg-cyan-400 px-6 py-3 font-mono text-xs font-bold text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.45)] transition-transform hover:scale-105"
                  >
                    Solve your first easy challenge →
                  </Link>
                  <button
                    type="button"
                    onClick={handleReplay}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-700 px-5 py-3 font-mono text-xs text-slate-300 hover:border-cyan-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Replay
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
