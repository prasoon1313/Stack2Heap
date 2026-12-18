"use client";

let arcadeCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!arcadeCtx) arcadeCtx = new Ctor();
  if (arcadeCtx.state === "suspended") {
    arcadeCtx.resume().catch(() => {});
  }
  return arcadeCtx;
}

export function playChestMiss(enabled: boolean) {
  if (!enabled) return;
  const c = ctx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(190, t);
  osc.frequency.exponentialRampToValueAtTime(75, t + 0.14);
  g.gain.setValueAtTime(0.08, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.16);
}

export function playSliceSpark(enabled: boolean, remainingRatio: number) {
  if (!enabled) return;
  const c = ctx();
  if (!c) return;
  const t = c.currentTime;
  const freq = 340 + (1 - Math.max(0, Math.min(1, remainingRatio))) * 440;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.35, t + 0.11);
  g.gain.setValueAtTime(0.08, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.19);
}

export function playComboPop(enabled: boolean, combo = 1) {
  if (!enabled) return;
  const c = ctx();
  if (!c) return;
  const t = c.currentTime;
  const freq = Math.min(980, 380 + combo * 65);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.08);
  g.gain.setValueAtTime(0.075, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.14);
}

export function playChestFanfare(enabled: boolean) {
  if (!enabled) return;
  const c = ctx();
  if (!c) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, idx) => {
    const t = c.currentTime + idx * 0.065;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.38);
  });
}

export function playTorchOut(enabled: boolean) {
  if (!enabled) return;
  const c = ctx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(160, t);
  osc.frequency.exponentialRampToValueAtTime(55, t + 0.35);
  g.gain.setValueAtTime(0.06, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.38);
}
