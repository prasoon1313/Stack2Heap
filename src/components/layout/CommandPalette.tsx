"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  BookOpen,
  Code2,
  Cpu,
  Film,
  Layers,
  PlayCircle,
  Search,
  X,
} from "lucide-react";
import { SEARCH_CATALOG, type SearchEntry } from "@/lib/catalog";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  extraItems?: SearchEntry[];
}

export function CommandPalette({
  open,
  onOpenChange,
  extraItems = [],
}: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const items = React.useMemo(
    () => [...SEARCH_CATALOG, ...extraItems],
    [extraItems]
  );

  const grouped = React.useMemo(() => {
    return {
      video: items.filter((i) => i.kind === "video"),
      track: items.filter((i) => i.kind === "track"),
      visualizer: items.filter((i) => i.kind === "visualizer"),
      lesson: items.filter((i) => i.kind === "lesson"),
      problem: items.filter((i) => i.kind === "problem"),
    };
  }, [items]);

  if (!open) return null;

  const navigate = (href: string) => {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/70 p-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Search Stack2Heap" shouldFilter={true}>
          <div className="flex items-center border-b border-border px-4">
            <Search className="mr-3 h-4 w-4 shrink-0 text-muted-foreground" />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Search visualizers, lessons, problems..."
              className="flex h-12 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Close search"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <Command.List className="max-h-[360px] overflow-y-auto p-2">
            <Command.Empty className="py-10 text-center text-sm text-muted-foreground">
              No matching videos, topics, visualizers, lessons, or problems found.
            </Command.Empty>

            {(grouped.video.length > 0 || grouped.track.length > 0) && (
              <Command.Group
                heading="Video Course & Topics"
                className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                {grouped.video.map((item) => (
                  <Command.Item
                    key={`vid-${item.slug}`}
                    value={`${item.title} ${item.subtitle} ${item.tags.join(" ")}`}
                    onSelect={() => navigate(item.href)}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground aria-selected:bg-cyan-500/15 aria-selected:text-cyan-300"
                  >
                    <Film className="h-4 w-4 shrink-0 text-cyan-400" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{item.title}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {item.subtitle}
                      </div>
                    </div>
                  </Command.Item>
                ))}
                {grouped.track.map((item) => (
                  <Command.Item
                    key={`trk-${item.slug}`}
                    value={`${item.title} ${item.subtitle} ${item.tags.join(" ")}`}
                    onSelect={() => navigate(item.href)}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground aria-selected:bg-violet-500/15 aria-selected:text-violet-300"
                  >
                    <Layers className="h-4 w-4 shrink-0 text-violet-400" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{item.title}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {item.subtitle}
                      </div>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <Command.Group
              heading="Visualizers & Playgrounds"
              className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {grouped.visualizer.map((item) => (
                <Command.Item
                  key={`vis-${item.slug}`}
                  value={`${item.title} ${item.subtitle} ${item.tags.join(" ")}`}
                  onSelect={() => navigate(item.href)}
                  className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground aria-selected:bg-violet-500/15 aria-selected:text-violet-300"
                >
                  {item.slug === "memory-visualizer" ? (
                    <Cpu className="h-4 w-4 shrink-0 text-cyan-400" />
                  ) : (
                    <PlayCircle className="h-4 w-4 shrink-0 text-violet-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{item.title}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {item.subtitle}
                    </div>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Visual Lessons"
              className="mt-2 px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {grouped.lesson.map((item) => (
                <Command.Item
                  key={`les-${item.slug}`}
                  value={`${item.title} ${item.subtitle} ${item.tags.join(" ")}`}
                  onSelect={() => navigate(item.href)}
                  className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground aria-selected:bg-violet-500/15 aria-selected:text-violet-300"
                >
                  <BookOpen className="h-4 w-4 shrink-0 text-emerald-400" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{item.title}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {item.subtitle}
                    </div>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>

            {grouped.problem.length > 0 && (
              <Command.Group
                heading="Practice Problems"
                className="mt-2 px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                {grouped.problem.map((item) => (
                  <Command.Item
                    key={`prob-${item.slug}`}
                    value={`${item.title} ${item.subtitle} ${item.tags.join(" ")}`}
                    onSelect={() => navigate(item.href)}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground aria-selected:bg-violet-500/15 aria-selected:text-violet-300"
                  >
                    <Code2 className="h-4 w-4 shrink-0 text-amber-400" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{item.title}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {item.subtitle}
                      </div>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>

          <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
            <span>Navigate with ↑ ↓ and Enter</span>
            <span className="font-mono">Esc to close</span>
          </div>
        </Command>
      </div>
    </div>
  );
}
