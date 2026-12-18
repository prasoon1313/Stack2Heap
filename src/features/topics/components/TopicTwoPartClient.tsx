"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Edit3,
  Film,
  PlayCircle,
  Save,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { Problem, RoadmapNode } from "@/features/problems/types";
import { DSA_VIDEO_PLAYLIST } from "@/features/videos/episodes";
import {
  DEFAULT_TOPIC_AI_GUIDES,
  useSettingsStore,
} from "@/lib/stores/settingsStore";
import {
  getArrayAlgorithm,
  getInteractiveVisualizer,
} from "@/features/visualizer/algorithms/registry";
import { VisualizerWorkspace } from "@/features/visualizer/components/VisualizerWorkspace";
import { InteractiveVisualizerWorkspace } from "@/features/visualizer/components/InteractiveVisualizerWorkspace";
import { ProblemCard } from "@/components/shared/ProblemCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface TopicTwoPartClientProps {
  topic: RoadmapNode;
  allTopics: RoadmapNode[];
  visualizerSlugs: string[];
  problems: Problem[];
}

export function TopicTwoPartClient({
  topic,
  allTopics,
  visualizerSlugs,
  problems,
}: TopicTwoPartClientProps) {
  const savedGuide = useSettingsStore(
    (s) => s.topicAiGuides[topic.id] ?? DEFAULT_TOPIC_AI_GUIDES[topic.id]
  );
  const saveTopicAiGuide = useSettingsStore((s) => s.saveTopicAiGuide);

  const [viewMode, setViewMode] = React.useState<"both" | "part1" | "part2">(
    "both"
  );
  const [activeVisSlug, setActiveVisSlug] = React.useState<string>(
    visualizerSlugs[0] ?? "array"
  );
  const [editing, setEditing] = React.useState(false);
  const [summary, setSummary] = React.useState(savedGuide?.summary ?? "");
  const [patterns, setPatterns] = React.useState(
    savedGuide?.keyPatterns.join("\n") ?? ""
  );
  const [pitfalls, setPitfalls] = React.useState(
    savedGuide?.commonPitfalls.join("\n") ?? ""
  );
  const [notes, setNotes] = React.useState(savedGuide?.aiNotesMarkdown ?? "");
  const [generating, setGenerating] = React.useState(false);
  const [aiError, setAiError] = React.useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = React.useState(false);

  const handleSave = () => {
    saveTopicAiGuide(topic.id, {
      summary,
      keyPatterns: patterns
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      commonPitfalls: pitfalls
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      aiNotesMarkdown: notes,
      updatedAt: new Date().toLocaleString(),
    });
    setEditing(false);
    setAiError(null);
  };

  const handleAutoGenerate = async () => {
    setGenerating(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai-topic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicTitle: topic.title,
          topicDescription: topic.description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error ?? "Could not auto-generate.");
        return;
      }
      const nextGuide = {
        summary: data.summary ?? savedGuide?.summary ?? "",
        keyPatterns: Array.isArray(data.keyPatterns)
          ? data.keyPatterns
          : savedGuide?.keyPatterns ?? [],
        commonPitfalls: Array.isArray(data.commonPitfalls)
          ? data.commonPitfalls
          : savedGuide?.commonPitfalls ?? [],
        aiNotesMarkdown: data.aiNotesMarkdown ?? "",
        updatedAt: new Date().toLocaleString(),
      };
      saveTopicAiGuide(topic.id, nextGuide);
      setSummary(nextGuide.summary);
      setPatterns(nextGuide.keyPatterns.join("\n"));
      setPitfalls(nextGuide.commonPitfalls.join("\n"));
      setNotes(nextGuide.aiNotesMarkdown);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "Failed to reach AI endpoint."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyPrompt = async () => {
    const prompt = `Explain the DSA topic "${topic.title}" simply for visual learners:\n1) Core intuition\n2) Top 3 coding patterns\n3) Common mistakes to avoid\n4) Short walkthrough example.`;
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  const isArrayAlgo = Boolean(getArrayAlgorithm(activeVisSlug));
  const topicVideo = DSA_VIDEO_PLAYLIST.find((ep) => ep.topicId === topic.id);

  return (
    <div className="space-y-8">
      {/* 1-Click Topic Switcher + Part Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/70 p-4">
        <div className="flex flex-wrap gap-1.5">
          {allTopics.map((t) => (
            <Link
              key={t.id}
              href={`/topics/${t.id}`}
              className={cn(
                "rounded-xl px-3 py-1.5 text-xs font-medium transition-colors",
                t.id === topic.id
                  ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white"
                  : "border border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              {t.title}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
          <span className="text-xs text-muted-foreground">
            Choose what to focus on:
          </span>
          <div className="flex gap-1.5" role="tablist">
            {(
              [
                { id: "both", label: "Both Parts" },
                { id: "part1", label: "Part 1: AI Understanding" },
                { id: "part2", label: "Part 2: Visualizations" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={viewMode === m.id}
                onClick={() => setViewMode(m.id)}
                className={cn(
                  "rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  viewMode === m.id
                    ? "bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/40"
                    : "border border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* PART 1: AI-GENERATED & USER-EDITABLE UNDERSTANDING               */}
      {/* ================================================================ */}
      {(viewMode === "both" || viewMode === "part1") && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <Badge variant="default">
                <Sparkles className="h-3 w-3" />
                Part 1 • AI-Generated &amp; Custom Understanding
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight">
                Conceptual Breakdown
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyPrompt}
              >
                {copiedPrompt ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Prompt Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy AI Prompt
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={generating}
                onClick={handleAutoGenerate}
              >
                <Wand2 className="h-3.5 w-3.5 text-violet-400" />
                {generating ? "Generating..." : "AI Auto-Generate"}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setEditing((prev) => !prev)}
              >
                <Edit3 className="h-3.5 w-3.5" />
                {editing ? "Cancel" : "Add / Edit AI Notes"}
              </Button>
            </div>
          </div>

          {aiError && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              {aiError}
            </div>
          )}

          {editing ? (
            <Card>
              <CardContent className="space-y-4 pt-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Core Summary
                  </label>
                  <textarea
                    rows={2}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background p-3 text-sm"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Key Patterns (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={patterns}
                      onChange={(e) => setPatterns(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background p-3 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Common Pitfalls (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={pitfalls}
                      onChange={(e) => setPitfalls(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background p-3 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Paste Your AI-Generated Notes / Intuition
                  </label>
                  <textarea
                    rows={6}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Paste explanation generated from ChatGPT, Gemini, Claude, or your own notes..."
                    className="w-full rounded-xl border border-border bg-background p-3 text-sm"
                  />
                </div>

                <Button type="button" onClick={handleSave}>
                  <Save className="h-4 w-4" />
                  Save Part 1 Understanding
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Mental Model &amp; AI Study Guide
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm leading-relaxed">
                  <p className="text-foreground">{savedGuide?.summary}</p>
                  {savedGuide?.aiNotesMarkdown && (
                    <div className="rounded-xl border border-border bg-muted/35 p-4 whitespace-pre-wrap text-muted-foreground">
                      {savedGuide.aiNotesMarkdown}
                    </div>
                  )}
                  <div className="text-[11px] text-muted-foreground">
                    Updated: {savedGuide?.updatedAt}
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-emerald-400">
                      Key Patterns
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-xs text-muted-foreground">
                      {savedGuide?.keyPatterns.map((p) => (
                        <li key={p} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-amber-400">
                      Common Pitfalls
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-xs text-muted-foreground">
                      {savedGuide?.commonPitfalls.map((p) => (
                        <li key={p} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ================================================================ */}
      {/* PART 2: ALL INTERACTIVE TOPIC VISUALIZATIONS                      */}
      {/* ================================================================ */}
      {(viewMode === "both" || viewMode === "part2") && (
        <section className="space-y-5 border-t border-border pt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <Badge variant="cyan">
                <PlayCircle className="h-3 w-3" />
                Part 2 • Interactive Visualizations
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight">
                {topic.title} Visual Playgrounds
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {topicVideo && (
                <Link href={`/videos/${topicVideo.slug}`}>
                  <Button variant="secondary" size="sm">
                    <Film className="h-3.5 w-3.5 text-cyan-400" />
                    Watch Video Ep {String(topicVideo.order).padStart(2, "0")}
                  </Button>
                </Link>
              )}
              <Link href={`/visualizers/${activeVisSlug}`}>
                <Button variant="outline" size="sm">
                  Open Fullscreen
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Visualizer Selector Tabs */}
          <div className="flex flex-wrap gap-2">
            {visualizerSlugs.map((slug) => {
              const title =
                getArrayAlgorithm(slug)?.title ??
                getInteractiveVisualizer(slug)?.title ??
                slug;
              const active = activeVisSlug === slug;
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => setActiveVisSlug(slug)}
                  className={cn(
                    "rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                    active
                      ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm"
                      : "border border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {title}
                </button>
              );
            })}
          </div>

          {/* Full Interactive 3-Panel Visualizer */}
          <div className="rounded-3xl border border-border bg-background/60 p-4 sm:p-6">
            {isArrayAlgo ? (
              <VisualizerWorkspace
                key={activeVisSlug}
                slug={activeVisSlug}
                embedded
              />
            ) : (
              <InteractiveVisualizerWorkspace
                key={activeVisSlug}
                slug={activeVisSlug}
                embedded
              />
            )}
          </div>
        </section>
      )}

      {/* Practice Problems for This Topic */}
      <section className="space-y-4 border-t border-border pt-8">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <BookOpen className="h-5 w-5 text-violet-400" />
            Practice Problems for {topic.title} ({problems.length})
          </h2>
          <Link
            href={`/problems?topic=${topic.id}`}
            className="text-xs font-semibold text-cyan-400 hover:underline"
          >
            Open in Problem Table →
          </Link>
        </div>

        <div className="space-y-3">
          {problems.map((p) => (
            <ProblemCard key={p.id} problem={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
