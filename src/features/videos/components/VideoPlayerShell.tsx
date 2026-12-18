"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Maximize2,
  Mic,
  Pause,
  Play,
  PlayCircle,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { VideoEpisode } from "../types";
import { formatDurationMs } from "../episodes/builder";
import { getTopicWarmup } from "../warmups";
import { VideoStageRenderer } from "./VideoStageRenderer";
import { useProgressStore } from "@/lib/stores/progressStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type VoiceActor =
  | "NeerjaExpressive"
  | "PrabhatNeural"
  | "NeerjaCalm"
  | "Browser";

interface VideoPlayerShellProps {
  episode: VideoEpisode;
  playlist: VideoEpisode[];
}

function pickIndianBrowserVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  return (
    voices.find((v) => /Tara|Aman|Rishi|Neerja|Prabhat|Veena|Heera|Ravi/i.test(v.name)) ??
    voices.find((v) => /^en[-_]IN/i.test(v.lang)) ??
    voices.find((v) => /India/i.test(`${v.name} ${v.lang}`)) ??
    null
  );
}

export function VideoPlayerShell({
  episode,
  playlist,
}: VideoPlayerShellProps) {
  const router = useRouter();
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const audioUrlCacheRef = React.useRef<Map<string, string>>(new Map());

  const [sceneIdx, setSceneIdx] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [speed, setSpeed] = React.useState(1);
  const [voiceEnabled, setVoiceEnabled] = React.useState(true);
  const [voiceActor, setVoiceActor] =
    React.useState<VoiceActor>("NeerjaExpressive");
  const [showCaptions, setShowCaptions] = React.useState(true);
  const [autoAdvance, setAutoAdvance] = React.useState(true);
  const [selectedModule, setSelectedModule] = React.useState<string>("All");
  const [pickedAnswers, setPickedAnswers] = React.useState<
    Record<number, number>
  >({});

  const warmup = React.useMemo(
    () => getTopicWarmup(episode.topicId),
    [episode.topicId]
  );

  const markVisualizerExplored = useProgressStore(
    (s) => s.markVisualizerExplored
  );
  const explored = useProgressStore((s) => s.exploredVisualizers);

  const scenes = episode.scenes;
  const currentScene = scenes[sceneIdx] ?? scenes[0];

  const episodeIdx = playlist.findIndex((e) => e.slug === episode.slug);
  const prevEp = episodeIdx > 0 ? playlist[episodeIdx - 1] : null;
  const nextEp =
    episodeIdx >= 0 && episodeIdx < playlist.length - 1
      ? playlist[episodeIdx + 1]
      : null;

  const stopAllAudio = React.useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const advanceToNextScene = React.useCallback(() => {
    if (sceneIdx < scenes.length - 1) {
      setSceneIdx((idx) => idx + 1);
    } else {
      markVisualizerExplored(`video:${episode.slug}`);
      if (autoAdvance && nextEp) {
        router.push(`/videos/${nextEp.slug}`);
      } else {
        setPlaying(false);
      }
    }
  }, [
    sceneIdx,
    scenes.length,
    markVisualizerExplored,
    episode.slug,
    autoAdvance,
    nextEp,
    router,
  ]);

  const fetchTtsUrl = React.useCallback(
    async (text: string, actor: VoiceActor, signal?: AbortSignal) => {
      if (actor === "Browser") return null;
      const cacheKey = `${actor}:${text}`;
      const existing = audioUrlCacheRef.current.get(cacheKey);
      if (existing) return existing;

      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice: actor }),
        signal,
      });
      if (!res.ok) return null;

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      audioUrlCacheRef.current.set(cacheKey, url);
      return url;
    },
    []
  );

  // Clean up cached object URLs on unmount
  React.useEffect(() => {
    const cache = audioUrlCacheRef.current;
    return () => {
      stopAllAudio();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, [stopAllAudio]);

  // Synchronized Indian-accent TTS + automatic scene progression
  React.useEffect(() => {
    stopAllAudio();
    if (!playing || !currentScene) return;

    let cancelled = false;
    const controller = new AbortController();
    let endAdvanceTimer: ReturnType<typeof setTimeout> | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleAdvanceAfterPause = (pauseMs = 1100) => {
      if (cancelled) return;
      if (endAdvanceTimer) clearTimeout(endAdvanceTimer);
      endAdvanceTimer = setTimeout(() => {
        if (!cancelled) advanceToNextScene();
      }, pauseMs);
    };

    const runBrowserSpeechFallback = () => {
      if (
        cancelled ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window)
      ) {
        fallbackTimer = setTimeout(
          () => advanceToNextScene(),
          Math.round(currentScene.durationMs / speed)
        );
        return;
      }

      const utter = new SpeechSynthesisUtterance(currentScene.narration);
      const indianVoice = pickIndianBrowserVoice();
      if (indianVoice) utter.voice = indianVoice;
      utter.lang = "en-IN";
      utter.rate = Math.min(1.8, Math.max(0.75, speed * 0.96));
      utter.pitch = 1.0;
      utter.onend = () => scheduleAdvanceAfterPause(1100);
      utter.onerror = () => {
        fallbackTimer = setTimeout(
          () => advanceToNextScene(),
          Math.round(currentScene.durationMs / speed)
        );
      };
      window.speechSynthesis.speak(utter);
    };

    if (!voiceEnabled) {
      fallbackTimer = setTimeout(
        () => advanceToNextScene(),
        Math.round(currentScene.durationMs / speed)
      );
    } else if (voiceActor === "Browser") {
      runBrowserSpeechFallback();
    } else {
      // Preload next scene narration asynchronously
      const nextScene = scenes[sceneIdx + 1];
      if (nextScene) {
        fetchTtsUrl(nextScene.narration, voiceActor).catch(() => {});
      }

      fetchTtsUrl(currentScene.narration, voiceActor, controller.signal)
        .then((url) => {
          if (cancelled) return;
          if (!url || !audioRef.current) {
            runBrowserSpeechFallback();
            return;
          }
          const audio = audioRef.current;
          audio.src = url;
          audio.playbackRate = speed;
          audio.onended = () => scheduleAdvanceAfterPause(1100);
          audio.onerror = () => runBrowserSpeechFallback();
          audio.play().catch(() => {
            if (!cancelled) runBrowserSpeechFallback();
          });
        })
        .catch(() => {
          if (!cancelled) runBrowserSpeechFallback();
        });
    }

    return () => {
      cancelled = true;
      controller.abort();
      if (endAdvanceTimer) clearTimeout(endAdvanceTimer);
      if (fallbackTimer) clearTimeout(fallbackTimer);
      stopAllAudio();
    };
  }, [
    playing,
    voiceEnabled,
    voiceActor,
    sceneIdx,
    scenes,
    currentScene,
    speed,
    advanceToNextScene,
    fetchTtsUrl,
    stopAllAudio,
  ]);

  // Keep playbackRate synced live if speed changes mid-scene
  React.useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  React.useEffect(() => {
    markVisualizerExplored(`video:${episode.slug}`);
  }, [episode.slug, markVisualizerExplored]);

  const handleToggleFullscreen = () => {
    if (!stageRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      stageRef.current.requestFullscreen?.().catch(() => {});
    }
  };

  const watchedCount = playlist.filter((ep) =>
    explored.includes(`video:${ep.slug}`)
  ).length;

  const totalDurationMs = React.useMemo(
    () => scenes.reduce((sum, s) => sum + s.durationMs, 0),
    [scenes]
  );

  const elapsedMs = React.useMemo(
    () => scenes.slice(0, sceneIdx).reduce((sum, s) => sum + s.durationMs, 0),
    [scenes, sceneIdx]
  );

  const moduleOptions = React.useMemo(() => {
    const groups = Array.from(
      new Set(playlist.map((ep) => ep.moduleGroup ?? "All Topics"))
    );
    return ["All", ...groups];
  }, [playlist]);

  const visibleEpisodes = React.useMemo(() => {
    if (selectedModule === "All") return playlist;
    return playlist.filter(
      (ep) => (ep.moduleGroup ?? "All Topics") === selectedModule
    );
  }, [playlist, selectedModule]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.72fr_1fr]">
      <audio ref={audioRef} className="hidden" />

      {/* Main Video Theater Column */}
      <div className="space-y-4">
        <div
          ref={stageRef}
          className="space-y-3 rounded-2xl border border-slate-800/70 bg-gradient-to-b from-card to-card/90 p-3 shadow-xl sm:p-4"
        >
          <VideoStageRenderer scene={currentScene} showCaptions={showCaptions} />

          {/* Chapter Progress Bar */}
          <div className="space-y-2.5 pt-1">
            <div className="flex gap-1">
              {scenes.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.chapterLabel}
                  onClick={() => setSceneIdx(idx)}
                  className={cn(
                    "h-2 flex-1 rounded-full transition-all cursor-pointer",
                    idx < sceneIdx && "bg-cyan-400 hover:bg-cyan-300",
                    idx === sceneIdx && "bg-[#2196F3] ring-2 ring-sky-400/40",
                    idx > sceneIdx && "bg-muted hover:bg-muted-foreground/30"
                  )}
                />
              ))}
            </div>

            {/* Chapter Jump Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {scenes.map((s, idx) => {
                const active = idx === sceneIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSceneIdx(idx)}
                    className={cn(
                      "rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer",
                      active
                        ? "border-sky-400/70 bg-[#2196F3]/15 font-semibold text-sky-400"
                        : "border-border/70 bg-background/50 text-muted-foreground hover:border-border hover:text-foreground"
                    )}
                  >
                    {idx + 1}. {s.chapterLabel.replace(/^\d+\.\s*/, "")}
                  </button>
                );
              })}
            </div>

            {/* Transport & Voice Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    setPlaying(false);
                    setSceneIdx(0);
                  }}
                  aria-label="Restart episode"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={sceneIdx === 0}
                  onClick={() => setSceneIdx((i) => Math.max(0, i - 1))}
                  aria-label="Previous scene"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    if (sceneIdx >= scenes.length - 1 && !playing) setSceneIdx(0);
                    setPlaying((p) => !p);
                  }}
                  className="min-w-[110px] bg-[#2196F3] text-white hover:bg-[#1976D2]"
                >
                  {playing ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Watch
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={sceneIdx >= scenes.length - 1}
                  onClick={() =>
                    setSceneIdx((i) => Math.min(scenes.length - 1, i + 1))
                  }
                  aria-label="Next scene"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>

                {playing && voiceEnabled && (
                  <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-400 sm:inline-flex">
                    <Mic className="h-3 w-3 animate-pulse" />
                    {voiceActor} (en-IN)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-border bg-background/70 px-2 py-1 font-mono text-[11px] font-semibold text-cyan-400">
                  {formatDurationMs(elapsedMs)} / {formatDurationMs(totalDurationMs)}
                </span>

                <select
                  value={voiceActor}
                  onChange={(e) => setVoiceActor(e.target.value as VoiceActor)}
                  aria-label="Indian English voiceover actor"
                  className="rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs"
                >
                  <option value="NeerjaExpressive">
                    Neerja (Natural Indian Female)
                  </option>
                  <option value="PrabhatNeural">
                    Prabhat (Natural Indian Male)
                  </option>
                  <option value="NeerjaCalm">Neerja Calm (Indian Female)</option>
                  <option value="Browser">Browser en-IN Fallback</option>
                </select>

                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  aria-label="Playback speed"
                  className="rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs"
                >
                  {[0.85, 1, 1.15, 1.35, 1.5].map((spd) => (
                    <option key={spd} value={spd}>
                      {spd}x
                    </option>
                  ))}
                </select>

                <Button
                  type="button"
                  variant={voiceEnabled ? "secondary" : "ghost"}
                  size="icon"
                  onClick={() => setVoiceEnabled((v) => !v)}
                  title={voiceEnabled ? "Mute voiceover" : "Enable voiceover"}
                  aria-label="Toggle voiceover"
                >
                  {voiceEnabled ? (
                    <Volume2 className="h-4 w-4 text-cyan-400" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                </Button>

                <Button
                  type="button"
                  variant={showCaptions ? "secondary" : "ghost"}
                  size="icon"
                  onClick={() => setShowCaptions((c) => !c)}
                  title="Toggle captions"
                  aria-label="Toggle captions"
                >
                  <Subtitles className="h-4 w-4" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleToggleFullscreen}
                  title="Fullscreen"
                  aria-label="Toggle fullscreen"
                >
                  <Maximize2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Episode Details & Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cyan">
                Episode {String(episode.order).padStart(2, "0")}
              </Badge>
              {episode.moduleGroup && (
                <Badge variant="secondary" className="text-[11px]">
                  {episode.moduleGroup}
                </Badge>
              )}
              <span className="font-mono text-xs text-muted-foreground">
                {episode.durationLabel} • {scenes.length} steps
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight">
              {episode.title}
            </h1>
            <p className="text-sm text-muted-foreground">{episode.subtitle}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href={`/topics/${episode.topicId}`}>
              <Button variant="outline" size="sm">
                <BookOpen className="h-3.5 w-3.5" />
                Topic &amp; 6 Problems
              </Button>
            </Link>
            <Link href="/roadmap">
              <Button variant="outline" size="sm">
                <Compass className="h-3.5 w-3.5" />
                Roadmap
              </Button>
            </Link>
            <Link href={`/visualizers/${episode.relatedVisualizer}`}>
              <Button size="sm">
                <PlayCircle className="h-4 w-4" />
                Interactive Lab
              </Button>
            </Link>
          </div>
        </div>

        {/* 2 Easy Confidence-Building Questions Right After Watching */}
        <div className="rounded-2xl border border-emerald-500/25 bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                Build Confidence • 2 Quick Easy Wins
              </span>
              <h2 className="text-base font-bold tracking-tight">
                Check Your Intuition Before Coding
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {warmup.starterProblems.slice(0, 2).map((sp) => (
                <Link key={sp.slug} href={`/problems/${sp.slug}`}>
                  <Button size="sm" variant="secondary">
                    Try Easy: {sp.title}
                  </Button>
                </Link>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {warmup.questions.map((q, qIdx) => {
              const chosen = pickedAnswers[qIdx];
              const answered = chosen !== undefined;
              const isCorrect = chosen === q.correctIdx;

              return (
                <div
                  key={q.question}
                  className="rounded-xl border border-border bg-background/60 p-4 space-y-2.5"
                >
                  <p className="text-xs font-semibold text-foreground sm:text-sm">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => {
                      const picked = chosen === oIdx;
                      const rightOpt = oIdx === q.correctIdx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setPickedAnswers((prev) => ({
                              ...prev,
                              [qIdx]: oIdx,
                            }))
                          }
                          className={cn(
                            "w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                            !answered &&
                              "border-border/80 bg-card hover:border-cyan-400/60",
                            answered &&
                              rightOpt &&
                              "border-emerald-500 bg-emerald-500/15 font-semibold text-emerald-300",
                            answered &&
                              picked &&
                              !rightOpt &&
                              "border-rose-500/70 bg-rose-500/10 text-rose-300",
                            answered &&
                              !picked &&
                              !rightOpt &&
                              "border-border/50 opacity-60"
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <p
                      className={cn(
                        "text-[11px] font-medium",
                        isCorrect ? "text-emerald-400" : "text-amber-300"
                      )}
                    >
                      {isCorrect
                        ? q.praise
                        : "Close! Look at the green highlighted choice—try clicking it."}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Prev / Next Episode Bar */}
        <div className="flex items-center justify-between gap-3">
          {prevEp ? (
            <Link href={`/videos/${prevEp.slug}`}>
              <Button variant="outline" size="sm">
                <ChevronLeft className="h-4 w-4" />
                Prev: {prevEp.title}
              </Button>
            </Link>
          ) : (
            <div />
          )}
          {nextEp && (
            <Link href={`/videos/${nextEp.slug}`}>
              <Button variant="secondary" size="sm">
                Next: {nextEp.title}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Chronological Topic-Wise Playlist Sidebar */}
      <aside className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-7rem)]">
        <div className="space-y-2.5 border-b border-border pb-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-tight">
              Chronological DSA Playlist
            </h2>
            <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(e) => setAutoAdvance(e.target.checked)}
                className="accent-[#2196F3]"
              />
              Auto-next
            </label>
          </div>
          <ProgressBar
            value={watchedCount}
            max={playlist.length}
            label={`${watchedCount}/${playlist.length} episodes watched`}
            showPercentage
          />

          {/* Topic Module Filter */}
          <select
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value)}
            aria-label="Filter playlist by module"
            className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground"
          >
            {moduleOptions.map((mod) => (
              <option key={mod} value={mod}>
                {mod === "All" ? "All 4 Modules (16 Episodes)" : mod}
              </option>
            ))}
          </select>
        </div>

        <ul className="flex-1 space-y-1.5 overflow-y-auto pr-1">
          {visibleEpisodes.map((ep, idx) => {
            const active = ep.slug === episode.slug;
            const watched = explored.includes(`video:${ep.slug}`);
            const prevMod =
              idx > 0 ? visibleEpisodes[idx - 1].moduleGroup : undefined;
            const showModuleHeader =
              ep.moduleGroup && ep.moduleGroup !== prevMod;

            return (
              <React.Fragment key={ep.slug}>
                {showModuleHeader && (
                  <li className="px-1 pt-2 pb-1 font-mono text-[10px] font-bold tracking-wider text-sky-400 uppercase first:pt-0">
                    {ep.moduleGroup}
                  </li>
                )}
                <li>
                  <Link
                    href={`/videos/${ep.slug}`}
                    className={cn(
                      "flex items-start justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs transition-colors",
                      active
                        ? "border-[#2196F3]/70 bg-[#2196F3]/12 text-foreground"
                        : "border-transparent bg-muted/35 text-muted-foreground hover:border-border hover:text-foreground"
                    )}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5 font-mono text-[11px] font-bold text-[#2196F3]">
                        {String(ep.order).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{ep.title}</div>
                        <div className="truncate text-[11px] opacity-75">
                          {ep.scenes.length} steps • {ep.durationLabel}
                        </div>
                      </div>
                    </div>

                    {watched && (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    )}
                  </Link>
                </li>
              </React.Fragment>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
