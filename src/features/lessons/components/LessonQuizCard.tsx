"use client";

import * as React from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import type { LessonQuizQuestion } from "../types";
import { useProgressStore } from "@/lib/stores/progressStore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface LessonQuizCardProps {
  lessonSlug: string;
  questions: LessonQuizQuestion[];
}

export function LessonQuizCard({ lessonSlug, questions }: LessonQuizCardProps) {
  const [answers, setAnswers] = React.useState<Record<string, number>>({});
  const markLessonCompleted = useProgressStore((s) => s.markLessonCompleted);

  if (!questions.length) return null;

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;
  const allAnswered = answeredCount === questions.length;

  const selectOption = (qId: string, optionIdx: number) => {
    const nextAnswers = { ...answers, [qId]: optionIdx };
    setAnswers(nextAnswers);

    if (Object.keys(nextAnswers).length === questions.length) {
      const score = questions.filter(
        (q) => nextAnswers[q.id] === q.correctIndex
      ).length;
      markLessonCompleted(lessonSlug, score);
    }
  };

  return (
    <section
      aria-label="Lesson check quiz"
      className="mt-10 rounded-2xl border border-border bg-card p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge variant="default" className="mb-2">
            Checkpoint Quiz
          </Badge>
          <h2 className="text-xl font-bold tracking-tight">
            Test Your Understanding
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">
            Score:{" "}
            <strong className="text-foreground">
              {correctCount} / {questions.length}
            </strong>
          </span>
          {answeredCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAnswers({})}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {questions.map((q, qIdx) => {
          const picked = answers[q.id];
          const hasPicked = picked !== undefined;
          const isCorrect = picked === q.correctIndex;

          return (
            <div
              key={q.id}
              className="space-y-3 rounded-xl border border-border/80 bg-background/60 p-4"
            >
              <p className="text-sm font-medium text-foreground">
                <span className="mr-2 font-mono text-violet-400">
                  Q{qIdx + 1}.
                </span>
                {q.question}
              </p>

              <div className="grid gap-2">
                {q.options.map((opt, optIdx) => {
                  const isThisPicked = picked === optIdx;
                  const isThisCorrect = optIdx === q.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => selectOption(q.id, optIdx)}
                      className={cn(
                        "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors sm:text-sm",
                        !hasPicked &&
                          "border-border bg-card hover:border-violet-500/40",
                        hasPicked &&
                          isThisCorrect &&
                          "border-emerald-500/60 bg-emerald-500/12 text-emerald-300",
                        hasPicked &&
                          isThisPicked &&
                          !isThisCorrect &&
                          "border-rose-500/60 bg-rose-500/12 text-rose-300",
                        hasPicked &&
                          !isThisPicked &&
                          !isThisCorrect &&
                          "border-border/50 opacity-60"
                      )}
                    >
                      <span>{opt}</span>
                      {hasPicked && isThisCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {hasPicked && isThisPicked && !isThisCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {hasPicked && (
                <p
                  className={cn(
                    "rounded-lg px-3 py-2 text-xs leading-relaxed",
                    isCorrect
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "bg-amber-500/10 text-amber-200"
                  )}
                >
                  {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {allAnswered && (
        <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Lesson marked completed! You scored {correctCount}/{questions.length}.
        </div>
      )}
    </section>
  );
}
