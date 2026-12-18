import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border/80 bg-card/40">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span>Stack2Heap</span>
            <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
              Guest Mode (localStorage)
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Visual-first Data Structures, Memory Diagrams, and Pattern-Based Practice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-muted-foreground">
          <Link href="/videos" className="hover:text-foreground">
            Video Playlist
          </Link>
          <Link href="/topics" className="hover:text-foreground">
            Topics
          </Link>
          <Link href="/visualizers" className="hover:text-foreground">
            Visualizers
          </Link>
          <Link href="/lessons" className="hover:text-foreground">
            Lessons
          </Link>
          <Link href="/roadmap" className="hover:text-foreground">
            Roadmap
          </Link>
          <Link href="/problems" className="hover:text-foreground">
            Problems
          </Link>
          <Link href="/quiz" className="hover:text-foreground">
            Quiz
          </Link>
          <Link href="/dashboard" className="hover:text-foreground">
            Dashboard
          </Link>
          <a
            href="https://github.com/prasoon1313/Stack2Heap"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
