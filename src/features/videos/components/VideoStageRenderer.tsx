"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X } from "lucide-react";
import type { VideoScene, VideoVisualState } from "../types";
import { cn } from "@/lib/utils";

function ConceptStageView({
  visual,
}: {
  visual: Extract<VideoVisualState, { kind: "concept" }>;
}) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-5 px-6 py-4">
      {/* Top-Left Topic Tag Pill (Log2Base2 Style) */}
      <div className="absolute top-3 left-3 rounded-sm bg-[#2196F3] px-3 py-1 font-sans text-xs font-semibold tracking-wide text-white shadow-sm uppercase">
        {visual.topicTag}
      </div>

      {/* Center Conceptual Anatomy Diagram */}
      <div className="flex flex-col items-center gap-3">
        <div className="font-mono text-xs font-semibold text-slate-500 uppercase tracking-wider">
          {visual.centerTitle}
        </div>

        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="flex items-stretch overflow-hidden rounded-lg border-2 border-[#1D9BF0] bg-[#2196F3] shadow-md"
        >
          {visual.blocks.map((blk, idx) => (
            <div
              key={idx}
              className={cn(
                "flex min-w-[92px] flex-col items-center justify-center px-4 py-3 text-center transition-colors",
                idx > 0 && "border-l-2 border-white/70",
                blk.active ? "bg-[#0284C7]" : "bg-[#2196F3]"
              )}
            >
              <span className="font-sans text-sm font-bold text-white">
                {blk.label}
              </span>
              {blk.sub && (
                <span className="mt-0.5 font-mono text-[10px] text-sky-100">
                  {blk.sub}
                </span>
              )}
            </div>
          ))}
        </motion.div>

        {/* Callout Bubble + Summary Circle */}
        {visual.callout && (
          <motion.div
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.3 }}
            className="mt-2 flex flex-wrap items-center justify-center gap-4"
          >
            <div className="relative rounded-xl border border-sky-300 bg-sky-50 px-4 py-2.5 text-center shadow-sm">
              <div className="mb-1.5 font-mono text-[10px] font-bold text-sky-700 uppercase">
                {visual.callout.targetLabel}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {visual.callout.pills.map((pill, idx) => (
                  <span
                    key={idx}
                    className="rounded-md bg-[#2196F3] px-2.5 py-0.5 font-mono text-xs font-semibold text-white shadow-xs"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>

            {visual.callout.summaryBadge && (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#1D9BF0] p-2 text-center font-sans text-[11px] font-bold leading-tight text-white shadow-md">
                {visual.callout.summaryBadge}
              </div>
            )}
          </motion.div>
        )}
      </div>

      {visual.caption && (
        <div className="rounded-full border border-sky-200 bg-sky-50/80 px-4 py-1 font-mono text-[11px] font-medium text-sky-800">
          {visual.caption}
        </div>
      )}
    </div>
  );
}

function RamStageSvg({
  visual,
}: {
  visual: Extract<VideoVisualState, { kind: "ram" }>;
}) {
  const stackPositions = new Map<string, { x: number; y: number }>();
  const heapPositions = new Map<
    string,
    { leftX: number; rightX: number; y: number }
  >();

  const stackLayouts = visual.stack.map((v, idx) => {
    const y = 62 + idx * 72;
    stackPositions.set(`stack:${v.name}`, { x: 162, y: y + 26 });
    return { v, y };
  });

  const heapLayouts = visual.heap.map((h, idx) => {
    const y = 62 + idx * 74;
    heapPositions.set(`heap:${h.id}`, {
      leftX: 278,
      rightX: 432,
      y: y + 28,
    });
    return { h, y };
  });

  const height = Math.max(
    290,
    68 + Math.max(visual.stack.length, visual.heap.length) * 74 + 24
  );

  return (
    <svg
      viewBox={`0 0 510 ${height}`}
      className="h-full w-full select-none"
      role="img"
      aria-label="Stack and Heap memory diagram"
    >
      <defs>
        <marker
          id="l2b-arrow-blue"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369A1" />
        </marker>
        <marker
          id="l2b-arrow-indigo"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#4F46E5" />
        </marker>
      </defs>

      {/* Stack Blue Container (Log2Base2 Style) */}
      <text
        x="105"
        y="26"
        textAnchor="middle"
        className="fill-slate-800 text-[14px] font-bold"
      >
        Stack
      </text>
      <rect
        x="34"
        y="36"
        width="142"
        height={height - 48}
        rx="10"
        fill="#3898EC"
      />

      {stackLayouts.map(({ v, y }) => (
        <motion.g
          key={`${v.name}-${v.address}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <text
            x="105"
            y={y + 6}
            textAnchor="middle"
            fontFamily="var(--font-jetbrains-mono)"
            className="fill-white text-[10px] font-semibold"
          >
            {v.name}
          </text>
          <rect
            x="52"
            y={y + 12}
            width="106"
            height="30"
            rx="4"
            className={cn(
              "stroke-[1.5]",
              v.state === "active"
                ? "fill-amber-50 stroke-amber-400"
                : v.state === "freed"
                ? "fill-rose-50 stroke-rose-400"
                : "fill-white stroke-sky-200"
            )}
          />
          <text
            x="105"
            y={y + 31}
            textAnchor="middle"
            fontFamily="var(--font-jetbrains-mono)"
            className={cn(
              "text-[11px] font-bold",
              v.state === "freed"
                ? "fill-rose-600"
                : v.value === "garbage"
                ? "fill-slate-400"
                : "fill-slate-900"
            )}
          >
            {v.value}
          </text>
          <text
            x="105"
            y={y + 54}
            textAnchor="middle"
            fontFamily="var(--font-jetbrains-mono)"
            className="fill-sky-100 text-[9px] font-medium"
          >
            {v.address}
          </text>
        </motion.g>
      ))}

      {/* Heap Blue Container */}
      {visual.heap.length > 0 && (
        <>
          <text
            x="360"
            y="26"
            textAnchor="middle"
            className="fill-slate-800 text-[14px] font-bold"
          >
            Heap
          </text>
          <rect
            x="246"
            y="36"
            width="228"
            height={height - 48}
            rx="10"
            fill="#3898EC"
          />
        </>
      )}

      {heapLayouts.map(({ h, y }) => {
        const totalW = 152;
        const cellW = totalW / Math.max(1, h.cells.length);
        return (
          <motion.g
            key={h.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <text
              x="280"
              y={y + 8}
              fontFamily="var(--font-jetbrains-mono)"
              className="fill-sky-100 text-[10px] font-bold"
            >
              {h.address}
            </text>
            {h.cells.map((cell, cIdx) => {
              const cx = 280 + cIdx * cellW;
              return (
                <g key={cIdx}>
                  <rect
                    x={cx}
                    y={y + 13}
                    width={cellW - 2}
                    height="32"
                    rx="4"
                    className={cn(
                      "stroke-[1.5]",
                      cell.state === "active"
                        ? "fill-amber-50 stroke-amber-300"
                        : cell.state === "null"
                        ? "fill-rose-100 stroke-rose-300"
                        : "fill-white stroke-sky-200"
                    )}
                  />
                  <text
                    x={cx + (cellW - 2) / 2}
                    y={y + 33}
                    textAnchor="middle"
                    fontFamily="var(--font-jetbrains-mono)"
                    className={cn(
                      "text-[10px] font-bold",
                      cell.state === "null"
                        ? "fill-rose-600"
                        : cell.value === "garbage"
                        ? "fill-slate-400"
                        : "fill-slate-900"
                    )}
                  >
                    {cell.value}
                  </text>
                </g>
              );
            })}
          </motion.g>
        );
      })}

      {/* Animated Pointer Arrows */}
      {visual.arrows.map((arrow, idx) => {
        const isViolet = arrow.color === "violet";
        if (arrow.from.startsWith("stack:") && arrow.to.startsWith("heap:")) {
          const s = stackPositions.get(arrow.from);
          const h = heapPositions.get(arrow.to);
          if (!s || !h) return null;
          return (
            <motion.path
              key={`${arrow.from}-${arrow.to}-${idx}`}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.45 }}
              d={`M ${s.x - 4} ${s.y} L ${h.leftX - 4} ${h.y}`}
              fill="none"
              stroke={isViolet ? "#4F46E5" : "#0369A1"}
              strokeWidth="2.2"
              markerEnd={
                isViolet ? "url(#l2b-arrow-indigo)" : "url(#l2b-arrow-blue)"
              }
            />
          );
        }

        if (arrow.from.startsWith("heap:") && arrow.to.startsWith("heap:")) {
          const fromH = heapPositions.get(arrow.from);
          const toH = heapPositions.get(arrow.to);
          if (!fromH || !toH) return null;
          return (
            <motion.path
              key={`${arrow.from}-${arrow.to}-${idx}`}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.45 }}
              d={`M ${fromH.rightX + 2} ${fromH.y} C ${fromH.rightX + 34} ${fromH.y}, ${toH.rightX + 34} ${toH.y}, ${toH.rightX + 2} ${toH.y}`}
              fill="none"
              stroke="#0F172A"
              strokeWidth="2"
              markerEnd="url(#l2b-arrow-blue)"
            />
          );
        }
        return null;
      })}
    </svg>
  );
}

function ArrayStageView({
  visual,
}: {
  visual: Extract<VideoVisualState, { kind: "array" }>;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-4">
      {visual.label && (
        <div className="rounded-sm bg-[#2196F3] px-3.5 py-1 font-sans text-xs font-semibold tracking-wide text-white uppercase shadow-xs">
          {visual.label}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {visual.items.map((item, idx) => {
          const ptrLabels = visual.pointers
            ? Object.entries(visual.pointers)
                .filter(([, pIdx]) => pIdx === idx)
                .map(([name]) => name)
            : [];

          return (
            <div key={idx} className="flex flex-col items-center gap-1">
              {ptrLabels.length > 0 ? (
                <motion.div
                  initial={{ y: -4, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="flex flex-col items-center"
                >
                  <span className="rounded-md bg-[#2196F3] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white shadow-xs">
                    {ptrLabels.join(", ")}
                  </span>
                  <span className="h-0 w-0 border-x-4 border-t-4 border-x-transparent border-t-[#2196F3]" />
                </motion.div>
              ) : (
                <span className="h-5" />
              )}

              <motion.div
                initial={{ scale: 0.92, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                className={cn(
                  "flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-lg border-2 font-mono text-base sm:text-lg font-bold shadow-xs",
                  item.state === "match" &&
                    "border-emerald-500 bg-emerald-100 text-emerald-900",
                  item.state === "active" &&
                    "border-[#2196F3] bg-[#2196F3] text-white",
                  item.state === "sorted" &&
                    "border-sky-400 bg-sky-100 text-sky-900",
                  item.state === "eliminated" &&
                    "border-slate-200 bg-slate-100 text-slate-400 opacity-50",
                  item.state === "default" &&
                    "border-sky-300 bg-white text-slate-800"
                )}
              >
                {item.value}
              </motion.div>

              <span className="font-mono text-[10px] font-medium text-slate-500">
                {item.address ?? `[${idx}]`}
              </span>
            </div>
          );
        })}
      </div>

      {visual.formula && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-1.5 font-mono text-xs font-semibold text-sky-900 shadow-xs">
          {visual.formula}
        </div>
      )}
    </div>
  );
}

function DiagramStageView({
  visual,
}: {
  visual: Extract<VideoVisualState, { kind: "diagram" }>;
}) {
  const nodeMap = new Map(visual.nodes.map((n) => [n.id, n]));
  const isLinkedStyle = visual.nodeStyle === "linked-node";

  return (
    <div className="flex h-full flex-col items-center justify-between gap-2 py-2">
      <div className="rounded-sm bg-[#2196F3] px-3.5 py-1 font-sans text-xs font-semibold tracking-wide text-white uppercase shadow-xs">
        {visual.diagramTitle}
      </div>

      <svg viewBox="0 0 520 275" className="h-full max-h-[255px] w-full">
        <defs>
          <marker
            id="l2b-diag-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F172A" />
          </marker>
        </defs>

        {visual.edges.map((e, idx) => {
          const f = nodeMap.get(e.from);
          const t = nodeMap.get(e.to);
          if (!f || !t) return null;
          return (
            <line
              key={idx}
              x1={isLinkedStyle ? f.x + 34 : f.x}
              y1={f.y}
              x2={isLinkedStyle ? t.x - 36 : t.x}
              y2={t.y}
              strokeWidth={e.active ? 2.8 : 2}
              markerEnd={e.directed ? "url(#l2b-diag-arrow)" : undefined}
              className={e.active ? "stroke-[#2196F3]" : "stroke-slate-400"}
            />
          );
        })}

        {visual.nodes.map((n) => (
          <motion.g
            key={n.id}
            initial={{ scale: 0.92 }}
            animate={{ scale: 1 }}
          >
            {isLinkedStyle ? (
              <>
                <rect
                  x={n.x - 34}
                  y={n.y - 18}
                  width={68}
                  height={36}
                  rx={5}
                  strokeWidth={2}
                  className={cn(
                    n.state === "active" && "fill-[#2196F3] stroke-[#0284C7]",
                    n.state === "done" && "fill-emerald-500 stroke-emerald-600",
                    n.state === "dim" && "fill-rose-200 stroke-rose-400",
                    n.state === "default" && "fill-[#3898EC] stroke-[#0284C7]"
                  )}
                />
                <text
                  x={n.x}
                  y={n.y + 4}
                  textAnchor="middle"
                  fontFamily="var(--font-jetbrains-mono)"
                  className={cn(
                    "text-[11px] font-bold",
                    n.state === "dim" ? "fill-rose-900" : "fill-white"
                  )}
                >
                  {n.label}
                </text>
                {n.sublabel && (
                  <>
                    <rect
                      x={n.x - 32}
                      y={n.y - 44}
                      width={64}
                      height={18}
                      rx={4}
                      fill="#0284C7"
                    />
                    <text
                      x={n.x}
                      y={n.y - 31}
                      textAnchor="middle"
                      fontFamily="var(--font-jetbrains-mono)"
                      className="fill-white text-[9px] font-bold"
                    >
                      {n.sublabel}
                    </text>
                  </>
                )}
              </>
            ) : (
              <>
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={22}
                  strokeWidth={2.2}
                  className={cn(
                    n.state === "active" && "fill-[#2196F3] stroke-[#0284C7]",
                    n.state === "done" && "fill-emerald-500 stroke-emerald-600",
                    n.state === "dim" && "fill-slate-100 stroke-slate-300 opacity-50",
                    n.state === "default" && "fill-white stroke-[#3898EC]"
                  )}
                />
                <text
                  x={n.x}
                  y={n.y + 4}
                  textAnchor="middle"
                  fontFamily="var(--font-jetbrains-mono)"
                  className={cn(
                    "text-xs font-bold",
                    n.state === "active" || n.state === "done"
                      ? "fill-white"
                      : "fill-slate-900"
                  )}
                >
                  {n.label}
                </text>
                {n.sublabel && (
                  <text
                    x={n.x}
                    y={n.y + 34}
                    textAnchor="middle"
                    fontFamily="var(--font-jetbrains-mono)"
                    className="fill-[#0284C7] text-[10px] font-semibold"
                  >
                    {n.sublabel}
                  </text>
                )}
              </>
            )}
          </motion.g>
        ))}
      </svg>

      {visual.auxItems && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-1.5 font-mono text-xs">
          <span className="font-semibold text-sky-800">
            {visual.auxTitle}:
          </span>
          {visual.auxItems.map((it, idx) => (
            <span
              key={idx}
              className={cn(
                "rounded px-2 py-0.5 font-bold",
                it.active
                  ? "bg-[#2196F3] text-white"
                  : "border border-sky-200 bg-white text-slate-800"
              )}
            >
              {it.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function VideoStageRenderer({
  scene,
  showCaptions,
}: {
  scene: VideoScene;
  showCaptions: boolean;
}) {
  const [traceMode, setTraceMode] = React.useState<"auto" | "pseudo" | "code">(
    "auto"
  );

  // Decide which block is focused in auto mode: Pseudocode Overview shows Pseudocode; execution steps show Code + Active Pseudocode Step Pill
  const preferPseudo =
    traceMode === "pseudo" ||
    (traceMode === "auto" &&
      scene.id.includes("pseudocode") &&
      !!scene.pseudocode);

  const activePseudoLines = React.useMemo(() => {
    if (!scene.pseudocode) return [];
    return scene.pseudocode.highlightLines
      .map((ln) => scene.pseudocode?.lines[ln - 1])
      .filter(Boolean) as string[];
  }, [scene.pseudocode]);

  const cardTheme =
    scene.titleCard?.theme ??
    (scene.id.endsWith("-intro")
      ? "white-intro"
      : scene.id.endsWith("-takeaway")
      ? "dark-summary"
      : "blue-wipe");

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-300 bg-white text-slate-900 shadow-2xl">
      <AnimatePresence mode="wait">
        {scene.kind === "title-card" && scene.titleCard ? (
          cardTheme === "white-intro" ? (
            <motion.div
              key={scene.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="flex h-full w-full flex-col items-center justify-center bg-white p-8 text-center"
            >
              <span className="font-mono text-xs font-bold tracking-[0.28em] text-slate-700 uppercase sm:text-sm">
                {scene.titleCard.kicker}
              </span>
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.4 }}
                className="my-4 h-[3px] w-72 rounded-full bg-[#2196F3] sm:w-96"
              />
              <h2 className="max-w-2xl text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {scene.titleCard.heading}
              </h2>
              {scene.titleCard.subheading && (
                <p className="mt-3 max-w-xl text-sm text-slate-600 sm:text-base">
                  {scene.titleCard.subheading}
                </p>
              )}
            </motion.div>
          ) : cardTheme === "dark-summary" ? (
            <motion.div
              key={scene.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="flex h-full w-full flex-col items-center justify-center bg-white p-8 text-center"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border-4 border-[#2196F3] border-t-emerald-500 font-mono text-sm font-black text-slate-800">
                S2H
              </div>
              <span className="font-mono text-xs font-bold tracking-widest text-[#0284C7] uppercase">
                {scene.titleCard.kicker}
              </span>
              <h2 className="mt-2 max-w-2xl text-xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {scene.titleCard.heading}
              </h2>
              {scene.titleCard.subheading && (
                <p className="mt-3 max-w-xl rounded-xl border border-sky-200 bg-sky-50 px-5 py-3 text-xs text-slate-700 sm:text-sm">
                  {scene.titleCard.subheading}
                </p>
              )}
              <div className="mt-4 font-mono text-xs text-slate-500">
                Stack2Heap • Practice the 6 problems &amp; live playground next
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={scene.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.28 }}
              className="flex h-full w-full flex-col items-center justify-center bg-[#2196F3] p-8 text-center text-white"
            >
              <span className="mb-2 font-mono text-xs font-semibold tracking-widest text-sky-100 uppercase">
                {scene.titleCard.kicker}
              </span>
              <h2 className="max-w-2xl font-mono text-xl font-medium tracking-tight sm:text-3xl">
                {scene.titleCard.heading}
              </h2>
              {scene.titleCard.subheading && (
                <p className="mt-3 max-w-xl text-sm text-sky-50/90">
                  {scene.titleCard.subheading}
                </p>
              )}
            </motion.div>
          )
        ) : scene.visual?.kind === "concept" ? (
          <motion.div
            key={scene.id}
            initial={{ opacity: 0.25 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.25 }}
            transition={{ duration: 0.25 }}
            className="relative h-full w-full bg-white"
          >
            <ConceptStageView visual={scene.visual} />
            {scene.complexityBadge && (
              <span className="absolute top-3 right-3 rounded-full border border-sky-200 bg-sky-50 px-3 py-0.5 font-mono text-[10px] font-semibold text-sky-700">
                {scene.complexityBadge}
              </span>
            )}
          </motion.div>
        ) : (
          <motion.div
            key={scene.id}
            initial={{ opacity: 0.3 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.3 }}
            transition={{ duration: 0.25 }}
            className="relative grid h-full w-full grid-cols-1 gap-3 bg-white p-4 sm:grid-cols-[0.92fr_1.38fr] sm:p-6"
          >
            {/* Floating Output Card in Top-Right (Log2Base2 Style) */}
            {scene.output && scene.output.length > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute top-3 right-4 z-10 min-w-[140px] max-w-[230px] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-md"
              >
                <div className="bg-[#0284C7] px-3 py-1 text-center font-sans text-[11px] font-bold text-white">
                  Output
                </div>
                <div className="space-y-0.5 px-3 py-2 text-center font-mono text-xs font-bold text-slate-800">
                  {scene.output.map((line, idx) => (
                    <div key={idx}>{line}</div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Left Column: Clean Pseudocode / Code Panel */}
            <div className="flex min-h-0 flex-col justify-center gap-2.5 pr-1">
              {/* Chapter + View Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="rounded-sm bg-[#2196F3] px-2.5 py-0.5 font-sans text-[10px] font-bold tracking-wide text-white uppercase">
                  {scene.chapterLabel}
                </span>

                {scene.pseudocode && scene.code && (
                  <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() => setTraceMode("pseudo")}
                      className={cn(
                        "rounded px-2 py-0.5 cursor-pointer transition-colors",
                        preferPseudo
                          ? "bg-[#2196F3] font-bold text-white"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      Pseudocode
                    </button>
                    <button
                      type="button"
                      onClick={() => setTraceMode("code")}
                      className={cn(
                        "rounded px-2 py-0.5 cursor-pointer transition-colors",
                        !preferPseudo
                          ? "bg-[#2196F3] font-bold text-white"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      Trace Code
                    </button>
                  </div>
                )}
              </div>

              {/* Active Pseudocode Rule Pill when showing Code */}
              {!preferPseudo && activePseudoLines.length > 0 && (
                <div className="rounded-lg border border-sky-200 bg-sky-50/90 px-3 py-1.5 font-mono text-[10px] leading-snug text-sky-900">
                  <span className="mr-1.5 font-bold text-[#0284C7] uppercase">
                    Logic:
                  </span>
                  {activePseudoLines[0].trim()}
                </div>
              )}

              {/* Focused Code or Pseudocode Lines (Log2Base2 sky-blue highlight strip) */}
              {preferPseudo && scene.pseudocode ? (
                <div className="rounded-xl border border-slate-200/80 bg-white p-3 font-mono text-[11px] leading-relaxed sm:text-xs">
                  {scene.pseudocode.lines.map((line, idx) => {
                    const lineNum = idx + 1;
                    const active =
                      scene.pseudocode?.highlightLines.includes(lineNum);
                    return (
                      <div
                        key={lineNum}
                        className={cn(
                          "flex items-center gap-2 rounded px-2 py-1 transition-colors",
                          active
                            ? "bg-sky-200/85 font-semibold text-slate-950"
                            : "text-slate-600"
                        )}
                      >
                        <pre className="whitespace-pre-wrap font-mono">
                          {line}
                        </pre>
                      </div>
                    );
                  })}
                </div>
              ) : (
                scene.code && (
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 font-mono text-[11px] leading-relaxed sm:text-xs">
                    {scene.code.lines.map((line, idx) => {
                      const lineNum = idx + 1;
                      const active =
                        scene.code?.highlightLines.includes(lineNum);
                      const badge =
                        scene.code?.checkBadge?.line === lineNum
                          ? scene.code.checkBadge
                          : null;
                      return (
                        <div
                          key={lineNum}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded px-2 py-1 transition-colors",
                            active
                              ? "bg-sky-200/85 font-semibold text-slate-950"
                              : "text-slate-600"
                          )}
                        >
                          <pre className="whitespace-pre-wrap font-mono">
                            {line}
                          </pre>
                          {badge && (
                            <span
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white shadow-xs",
                                badge.status === "pass"
                                  ? "bg-emerald-500"
                                  : "bg-rose-500"
                              )}
                            >
                              {badge.status === "pass" ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <X className="h-3.5 w-3.5" />
                              )}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {scene.complexityBadge && (
                <div className="self-start rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sky-800">
                  {scene.complexityBadge}
                </div>
              )}
            </div>

            {/* Right Column: Clean RAM / Array / Diagram Whiteboard */}
            <div className="flex min-h-0 items-center justify-center overflow-hidden pt-4 sm:pt-0">
              {scene.visual?.kind === "ram" && (
                <RamStageSvg visual={scene.visual} />
              )}
              {scene.visual?.kind === "array" && (
                <ArrayStageView visual={scene.visual} />
              )}
              {scene.visual?.kind === "diagram" && (
                <DiagramStageView visual={scene.visual} />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Watermark */}
      <div className="pointer-events-none absolute right-4 bottom-2 font-mono text-[10px] text-slate-400">
        stack2heap.dev
      </div>

      {/* Subtitles / Captions Bar */}
      {showCaptions && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center px-6">
          <div className="max-w-3xl rounded-lg bg-slate-950/88 px-4 py-1.5 text-center text-xs font-medium text-white shadow-md backdrop-blur-xs sm:text-[13px]">
            {scene.narration}
          </div>
        </div>
      )}
    </div>
  );
}
