import * as React from "react";
import { AlertTriangle, Info, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

interface CalloutProps {
  type?: "tip" | "info" | "warning";
  title?: string;
  children: React.ReactNode;
}

const CALLOUT_THEMES = {
  tip: {
    icon: Lightbulb,
    container: "border-emerald-500/30 bg-emerald-500/8",
    title: "text-emerald-600 dark:text-emerald-300",
  },
  info: {
    icon: Info,
    container: "border-cyan-500/30 bg-cyan-500/8",
    title: "text-cyan-700 dark:text-cyan-300",
  },
  warning: {
    icon: AlertTriangle,
    container: "border-amber-500/35 bg-amber-500/10",
    title: "text-amber-700 dark:text-amber-300",
  },
};

export function Callout({ type = "info", title, children }: CalloutProps) {
  const theme = CALLOUT_THEMES[type] ?? CALLOUT_THEMES.info;
  const Icon = theme.icon;

  return (
    <aside
      className={cn(
        "my-6 rounded-2xl border p-4 text-sm leading-relaxed",
        theme.container
      )}
    >
      <div className={cn("mb-1.5 flex items-center gap-2 font-semibold", theme.title)}>
        <Icon className="h-4 w-4 shrink-0" />
        <span>{title ?? type.toUpperCase()}</span>
      </div>
      <div className="text-foreground/90 [&>p]:m-0">{children}</div>
    </aside>
  );
}
