"use client";

import * as React from "react";
import { Bookmark, StickyNote } from "lucide-react";
import {
  type ContentKind,
  useProgressStore,
} from "@/lib/stores/progressStore";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BookmarkButtonProps {
  kind: ContentKind;
  slug: string;
  title: string;
}

export function BookmarkButton({ kind, slug, title }: BookmarkButtonProps) {
  const bookmarks = useProgressStore((s) => s.bookmarks);
  const toggleBookmark = useProgressStore((s) => s.toggleBookmark);

  const isSaved = bookmarks.some((b) => b.kind === kind && b.slug === slug);

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => toggleBookmark({ kind, slug, title })}
      aria-pressed={isSaved}
      aria-label={isSaved ? "Remove bookmark" : "Bookmark this page"}
      className={cn(isSaved && "border-amber-500/50 text-amber-400")}
    >
      <Bookmark className={cn("h-3.5 w-3.5", isSaved && "fill-current")} />
      {isSaved ? "Bookmarked" : "Bookmark"}
    </Button>
  );
}

export function PersonalNotesBox({ noteKey }: { noteKey: string }) {
  const savedNote = useProgressStore((s) => s.notes[noteKey] ?? "");
  const saveNote = useProgressStore((s) => s.saveNote);
  const [open, setOpen] = React.useState(false);

  return (
    <div className="rounded-2xl border border-border bg-card/70">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
      >
        <span className="flex items-center gap-2">
          <StickyNote className="h-3.5 w-3.5 text-cyan-400" />
          Personal Notes
        </span>
        <span>{open ? "Hide" : savedNote ? "View" : "Add"}</span>
      </button>
      {open && (
        <div className="border-t border-border p-3">
          <textarea
            value={savedNote}
            onChange={(e) => saveNote(noteKey, e.target.value)}
            placeholder="Write your personal takeaways here (saved locally)..."
            rows={4}
            className="w-full resize-y rounded-xl border border-border bg-background p-2.5 text-xs text-foreground outline-none focus:ring-2 focus:ring-violet-500/50"
          />
        </div>
      )}
    </div>
  );
}
