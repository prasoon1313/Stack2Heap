"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Code2,
  Compass,
  Film,
  Flame,
  Gamepad2,
  Layers,
  Lightbulb,
  Menu,
  Play,
  Search,
  Sparkles,
  Terminal,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore, AVATAR_THEMES } from "@/lib/stores/authStore";
import { useProgressStore } from "@/lib/stores/progressStore";
import { useSettingsStore } from "@/lib/stores/settingsStore";
import { ThemeToggle } from "./ThemeToggle";
import { CommandPalette } from "./CommandPalette";
import type { SearchEntry } from "@/lib/catalog";

const NAV_LINKS = [
  { href: "/arcade", label: "Arcade", icon: Gamepad2 },
  { href: "/why-dsa", label: "Why DSA", icon: Lightbulb },
  { href: "/videos", label: "Videos", icon: Film },
  { href: "/topics", label: "Topics", icon: Layers },
  { href: "/visualizers", label: "Visualizers", icon: Play },
  { href: "/lessons", label: "Lessons", icon: BookOpen },
  { href: "/roadmap", label: "Roadmap", icon: Compass },
  { href: "/problems", label: "Problems", icon: Terminal },
  { href: "/playground", label: "IDE", icon: Code2 },
  { href: "/quiz", label: "Quiz", icon: Sparkles },
];

export function Navbar({
  extraSearchItems = [],
}: {
  extraSearchItems?: SearchEntry[];
}) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const siteTitle = useSettingsStore((s) => s.settings.siteTitle);
  const currentUser = useAuthStore((s) => s.currentUser);
  const profiles = useAuthStore((s) => s.profiles);
  const activeProfile = currentUser ? profiles[currentUser.id] : null;
  const activeTheme = activeProfile
    ? AVATAR_THEMES.find((t) => t.id === activeProfile.avatarTheme) ?? AVATAR_THEMES[0]
    : AVATAR_THEMES[0];
  const solvedCount = useProgressStore(
    (s) => Object.keys(s.solvedProblems).length
  );
  const completedLessonsCount = useProgressStore(
    (s) => Object.keys(s.completedLessons).length
  );

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-semibold tracking-tight"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-sm shadow-violet-500/25">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="7" height="4" rx="1" />
                <rect x="3" y="10" width="7" height="4" rx="1" />
                <rect x="3" y="16" width="7" height="4" rx="1" />
                <path d="M10 12h4l2-4 2 4h3" />
                <circle cx="18" cy="17" r="2.5" />
              </svg>
            </span>
            <span className="text-lg">
              {siteTitle === "Stack2Heap" ? (
                <>
                  Stack<span className="gradient-text font-bold">2Heap</span>
                </>
              ) : (
                <span className="gradient-text font-bold">{siteTitle}</span>
              )}
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-violet-500/12 text-violet-600 dark:text-violet-300"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden items-center gap-2 rounded-xl border border-border bg-card/70 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-violet-500/40 hover:text-foreground sm:flex"
              aria-label="Open global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search</span>
              <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card/70 text-muted-foreground sm:hidden"
              aria-label="Open global search"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              href="/dashboard"
              title="Open learner dashboard"
              className="hidden items-center gap-1.5 rounded-xl border border-border bg-card/70 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-cyan-500/40 md:flex"
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono">
                {solvedCount + completedLessonsCount}
              </span>
              <span className="text-muted-foreground">Progress</span>
            </Link>

            {activeProfile ? (
              <Link
                href="/profile"
                title="Open your developer profile"
                className="flex items-center gap-2 rounded-xl border border-cyan-500/35 bg-card/80 px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-cyan-400"
              >
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br text-[10px] font-black text-white",
                    activeTheme.gradient
                  )}
                >
                  {activeProfile.displayName.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-[96px] truncate sm:inline">
                  @{activeProfile.handle}
                </span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
              >
                <User className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Link>
            )}

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card/70 text-foreground lg:hidden"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-border bg-card px-4 py-3 lg:hidden"
          >
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((link) => {
                const Icon = link.icon;
                const active =
                  pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium",
                      active
                        ? "bg-violet-500/15 text-violet-400"
                        : "bg-muted/50 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/quiz"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Quiz Mode
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Dashboard
              </Link>
              <Link
                href={activeProfile ? "/profile" : "/login"}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-xl bg-violet-500/15 px-3 py-2.5 text-sm font-semibold text-violet-300"
              >
                <User className="h-4 w-4" />
                {activeProfile ? `@${activeProfile.handle}` : "OTP Sign In"}
              </Link>
            </div>
          </nav>
        )}
      </header>

      <CommandPalette
        open={searchOpen}
        onOpenChange={setSearchOpen}
        extraItems={extraSearchItems}
      />
    </>
  );
}
