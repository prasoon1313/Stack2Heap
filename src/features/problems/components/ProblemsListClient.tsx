"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, Shuffle } from "lucide-react";
import type { Difficulty, Problem, RoadmapNode } from "../types";
import { useProgressStore } from "@/lib/stores/progressStore";
import { useSettingsStore } from "@/lib/stores/settingsStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { ProblemCard } from "@/components/shared/ProblemCard";
import { cn } from "@/lib/utils";

interface ProblemsListClientProps {
  problems: Problem[];
  topics: RoadmapNode[];
  initialTopic?: string;
}

const DIFF_ORDER: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };

export function ProblemsListClient({
  problems: builtInProblems,
  topics,
  initialTopic = "all",
}: ProblemsListClientProps) {
  const router = useRouter();
  const solvedMap = useProgressStore((s) => s.solvedProblems);
  const customProblems = useSettingsStore((s) => s.customProblems);
  const hiddenProblemIds = useSettingsStore((s) => s.hiddenProblemIds);

  const problems = React.useMemo(() => {
    const visibleBuiltIn = builtInProblems.filter(
      (p) => !hiddenProblemIds.includes(p.id)
    );
    return [...customProblems, ...visibleBuiltIn];
  }, [builtInProblems, customProblems, hiddenProblemIds]);

  const [query, setQuery] = React.useState("");
  const [difficulty, setDifficulty] = React.useState<"all" | Difficulty>("all");
  const [topic, setTopic] = React.useState<string>(initialTopic);
  const [pattern, setPattern] = React.useState<string>("all");
  const [status, setStatus] = React.useState<"all" | "solved" | "todo">("all");
  const [sortBy, setSortBy] = React.useState<
    "order" | "difficulty" | "title" | "status"
  >("order");

  const patterns = React.useMemo(
    () => Array.from(new Set(problems.map((p) => p.pattern))).sort(),
    [problems]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return problems
      .filter((p) => {
        if (difficulty !== "all" && p.difficulty !== difficulty) return false;
        if (topic !== "all" && !p.topics.includes(topic)) return false;
        if (pattern !== "all" && p.pattern !== pattern) return false;
        const isSolved = Boolean(solvedMap[p.id]);
        if (status === "solved" && !isSolved) return false;
        if (status === "todo" && isSolved) return false;
        if (
          q &&
          !p.title.toLowerCase().includes(q) &&
          !p.pattern.toLowerCase().includes(q) &&
          !p.description.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "difficulty") {
          return DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty];
        }
        if (sortBy === "title") {
          return a.title.localeCompare(b.title);
        }
        if (sortBy === "status") {
          const sa = solvedMap[a.id] ? 1 : 0;
          const sb = solvedMap[b.id] ? 1 : 0;
          return sa - sb;
        }
        return a.id.localeCompare(b.id, undefined, { numeric: true });
      });
  }, [problems, query, difficulty, topic, pattern, status, sortBy, solvedMap]);

  const solvedCount = problems.filter((p) => Boolean(solvedMap[p.id])).length;
  const easyCount = problems.filter((p) => p.difficulty === "Easy").length;
  const medCount = problems.filter((p) => p.difficulty === "Medium").length;
  const hardCount = problems.filter((p) => p.difficulty === "Hard").length;

  const pickRandomProblem = () => {
    const pool = filtered.length > 0 ? filtered : problems;
    if (pool.length === 0) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    router.push(`/problems/${chosen.slug}`);
  };

  return (
    <div className="space-y-6">
      {/* Progress Summary & Quick Difficulty Pills */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <ProgressBar
            value={solvedCount}
            max={problems.length}
            label={`Solved ${solvedCount} of ${problems.length} curated problems`}
            showPercentage
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: `All (${problems.length})` },
              { id: "Easy", label: `Easy (${easyCount})` },
              { id: "Medium", label: `Medium (${medCount})` },
              { id: "Hard", label: `Hard (${hardCount})` },
            ] as const
          ).map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDifficulty(d.id)}
              className={cn(
                "rounded-xl px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                difficulty === d.id
                  ? "bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/40"
                  : "border border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              {d.label}
            </button>
          ))}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={pickRandomProblem}
          >
            <Shuffle className="h-3.5 w-3.5 text-cyan-400" />
            Random
          </Button>
        </div>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="grid gap-3 rounded-2xl border border-border bg-card/80 p-4 md:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, pattern, keyword..."
            aria-label="Search problems"
            className="pl-9"
          />
        </div>

        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          aria-label="Filter by topic"
          className="h-9 rounded-xl border border-border bg-background px-3 text-xs text-foreground"
        >
          <option value="all">All Topics</option>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>

        <select
          value={difficulty}
          onChange={(e) =>
            setDifficulty(e.target.value as "all" | Difficulty)
          }
          aria-label="Filter by difficulty"
          className="h-9 rounded-xl border border-border bg-background px-3 text-xs text-foreground"
        >
          <option value="all">All Difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>

        <div className="flex gap-2">
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as "all" | "solved" | "todo")
            }
            aria-label="Filter by completion status"
            className="h-9 flex-1 rounded-xl border border-border bg-background px-2.5 text-xs text-foreground"
          >
            <option value="all">All Status</option>
            <option value="todo">Todo</option>
            <option value="solved">Solved</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as "order" | "difficulty" | "title" | "status"
              )
            }
            aria-label="Sort problems"
            className="h-9 flex-1 rounded-xl border border-border bg-background px-2.5 text-xs text-foreground"
          >
            <option value="order">Default Order</option>
            <option value="difficulty">Difficulty</option>
            <option value="title">Title</option>
            <option value="status">Todo First</option>
          </select>
        </div>

        <div className="lg:col-span-5 flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>Pattern:</span>
            <select
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              aria-label="Filter by pattern"
              className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-foreground"
            >
              <option value="all">All Patterns</option>
              {patterns.map((pat) => (
                <option key={pat} value={pat}>
                  {pat}
                </option>
              ))}
            </select>
          </div>
          <span>Showing {filtered.length} problems</span>
        </div>
      </div>

      {/* Problem List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            No problems match those filters.
          </div>
        ) : (
          filtered.map((problem) => (
            <ProblemCard key={problem.id} problem={problem} />
          ))
        )}
      </div>
    </div>
  );
}
