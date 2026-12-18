"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuizCardProps {
  prompt: string;
  options: string[];
  correctIndex: number;
  selectedIndex: number | null;
  explanation: string;
  onSelect: (index: number) => void;
}

export function QuizCard({
  prompt,
  options,
  correctIndex,
  selectedIndex,
  explanation,
  onSelect,
}: QuizCardProps) {
  const answered = selectedIndex !== null;

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <p className="text-base font-semibold text-foreground">{prompt}</p>

      <div className="grid gap-2.5">
        {options.map((opt, idx) => {
          const isPicked = selectedIndex === idx;
          const isCorrect = idx === correctIndex;
          return (
            <button
              key={`${idx}-${opt}`}
              type="button"
              disabled={answered}
              onClick={() => onSelect(idx)}
              className={cn(
                "flex items-center justify-between rounded-xl border px-4 py-3 text-left font-mono text-xs transition-colors sm:text-sm",
                !answered &&
                  "border-border bg-background hover:border-violet-500/50 cursor-pointer",
                answered &&
                  isCorrect &&
                  "border-emerald-500/60 bg-emerald-500/12 text-emerald-300",
                answered &&
                  isPicked &&
                  !isCorrect &&
                  "border-rose-500/60 bg-rose-500/12 text-rose-300",
                answered &&
                  !isPicked &&
                  !isCorrect &&
                  "border-border/50 opacity-60"
              )}
            >
              <span>{opt}</span>
              {answered && isCorrect && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              )}
              {answered && isPicked && !isCorrect && (
                <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          className={cn(
            "rounded-xl border px-4 py-3 text-xs leading-relaxed",
            selectedIndex === correctIndex
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-amber-500/30 bg-amber-500/10 text-amber-200"
          )}
        >
          {explanation}
        </div>
      )}
    </div>
  );
}
