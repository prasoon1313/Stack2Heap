import type { ElementState } from "../engine/types";

export interface ElementStateStyle {
  label: string;
  marker: string;
  fillClass: string;
  strokeClass: string;
  badgeBgClass: string;
  textClass: string;
}

/**
 * Color-blind-safe state styling pairing distinct Okabe-Ito-inspired hues
 * with shape/letter markers so state is never conveyed by color alone.
 */
export const ELEMENT_STATE_STYLES: Record<ElementState, ElementStateStyle> = {
  default: {
    label: "Default",
    marker: "•",
    fillClass: "fill-slate-500/20 dark:fill-slate-700/60",
    strokeClass: "stroke-slate-400 dark:stroke-slate-500",
    badgeBgClass: "bg-slate-500/20 border-slate-400/50 text-slate-600 dark:text-slate-300",
    textClass: "text-slate-600 dark:text-slate-300",
  },
  comparing: {
    label: "Comparing",
    marker: "C",
    fillClass: "fill-sky-500/25 dark:fill-sky-500/35",
    strokeClass: "stroke-sky-500 dark:stroke-sky-400",
    badgeBgClass: "bg-sky-500/20 border-sky-500/50 text-sky-700 dark:text-sky-300",
    textClass: "text-sky-600 dark:text-sky-300",
  },
  swapping: {
    label: "Swapping",
    marker: "S",
    fillClass: "fill-amber-500/30 dark:fill-amber-500/40",
    strokeClass: "stroke-amber-500 dark:stroke-amber-400",
    badgeBgClass: "bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300",
    textClass: "text-amber-600 dark:text-amber-300",
  },
  sorted: {
    label: "Sorted",
    marker: "✓",
    fillClass: "fill-emerald-500/25 dark:fill-emerald-500/35",
    strokeClass: "stroke-emerald-500 dark:stroke-emerald-400",
    badgeBgClass: "bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300",
    textClass: "text-emerald-600 dark:text-emerald-300",
  },
  visited: {
    label: "Visited",
    marker: "V",
    fillClass: "fill-violet-500/25 dark:fill-violet-500/35",
    strokeClass: "stroke-violet-500 dark:stroke-violet-400",
    badgeBgClass: "bg-violet-500/20 border-violet-500/50 text-violet-700 dark:text-violet-300",
    textClass: "text-violet-600 dark:text-violet-300",
  },
  found: {
    label: "Found",
    marker: "★",
    fillClass: "fill-cyan-500/30 dark:fill-cyan-500/40",
    strokeClass: "stroke-cyan-500 dark:stroke-cyan-400",
    badgeBgClass: "bg-cyan-500/20 border-cyan-500/50 text-cyan-700 dark:text-cyan-300",
    textClass: "text-cyan-600 dark:text-cyan-300",
  },
  pivot: {
    label: "Pivot",
    marker: "P",
    fillClass: "fill-fuchsia-500/25 dark:fill-fuchsia-500/35",
    strokeClass: "stroke-fuchsia-500 dark:stroke-fuchsia-400",
    badgeBgClass: "bg-fuchsia-500/20 border-fuchsia-500/50 text-fuchsia-700 dark:text-fuchsia-300",
    textClass: "text-fuchsia-600 dark:text-fuchsia-300",
  },
  allocated: {
    label: "Allocated",
    marker: "+",
    fillClass: "fill-emerald-500/25 dark:fill-emerald-500/35",
    strokeClass: "stroke-emerald-500 dark:stroke-emerald-400",
    badgeBgClass: "bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300",
    textClass: "text-emerald-600 dark:text-emerald-300",
  },
  freed: {
    label: "Freed",
    marker: "×",
    fillClass: "fill-rose-500/20 dark:fill-rose-500/25",
    strokeClass: "stroke-rose-500 dark:stroke-rose-400",
    badgeBgClass: "bg-rose-500/20 border-rose-500/50 text-rose-700 dark:text-rose-300",
    textClass: "text-rose-600 dark:text-rose-300",
  },
};
