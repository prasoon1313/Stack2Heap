"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Briefcase,
  Check,
  CheckCircle2,
  Code2,
  Edit3,
  ExternalLink,
  Flame,
  Gamepad2,
  GitBranch,
  Globe,
  LogOut,
  ShieldCheck,
  Sparkles,
  Target,
  Terminal,
  Trophy,
  UserPlus,
} from "lucide-react";
import type { Problem, RoadmapNode } from "@/features/problems/types";
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from "@/features/problems/languages";
import {
  AVATAR_THEMES,
  useAuthStore,
  type AvatarTheme,
} from "@/lib/stores/authStore";
import { useProgressStore } from "@/lib/stores/progressStore";
import { useArcadeStore } from "@/lib/stores/arcadeStore";
import { useSettingsStore } from "@/lib/stores/settingsStore";
import { getLocalDateKey, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";

interface ProfileClientProps {
  problems: Problem[];
  topics: RoadmapNode[];
  totalLessons: number;
}

function computeStreak(activityDates: Record<string, number>): {
  current: number;
  best: number;
} {
  let current = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const key = getLocalDateKey(cursor);
    if ((activityDates[key] ?? 0) > 0) current++;
    else if (i > 0) break;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Longest historical consecutive run
  const sortedKeys = Object.entries(activityDates)
    .filter(([, count]) => count > 0)
    .map(([key]) => key)
    .sort();
  let best = current;
  let run = 0;
  let prevTime: number | null = null;
  for (const key of sortedKeys) {
    const time = new Date(`${key}T00:00:00Z`).getTime();
    if (prevTime !== null && Math.round((time - prevTime) / 86_400_000) === 1) {
      run++;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prevTime = time;
  }

  return { current, best };
}

function getCoderRank(score: number): {
  title: string;
  nextTitle: string;
  nextAt: number;
  color: string;
} {
  if (score >= 1500) {
    return {
      title: "Stack2Heap Architect",
      nextTitle: "Max Rank Reached",
      nextAt: 2000,
      color: "text-amber-300",
    };
  }
  if (score >= 800) {
    return {
      title: "Algorithm Knight",
      nextTitle: "Stack2Heap Architect",
      nextAt: 1500,
      color: "text-cyan-300",
    };
  }
  if (score >= 350) {
    return {
      title: "Pattern Explorer",
      nextTitle: "Algorithm Knight",
      nextAt: 800,
      color: "text-violet-300",
    };
  }
  return {
    title: "Stack Apprentice",
    nextTitle: "Pattern Explorer",
    nextAt: 350,
    color: "text-emerald-300",
  };
}

export function ProfileClient({
  problems,
  topics,
  totalLessons,
}: ProfileClientProps) {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const profiles = useAuthStore((s) => s.profiles);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const saveCurrentProgressSnapshot = useAuthStore(
    (s) => s.saveCurrentProgressSnapshot
  );
  const logout = useAuthStore((s) => s.logout);

  const solvedProblems = useProgressStore((s) => s.solvedProblems);
  const completedLessons = useProgressStore((s) => s.completedLessons);
  const exploredVisualizers = useProgressStore((s) => s.exploredVisualizers);
  const activityDates = useProgressStore((s) => s.activityDates);
  const quizStats = useProgressStore((s) => s.quizStats);

  const arcadeXp = useArcadeStore((s) => s.xp);
  const starsByLevel = useArcadeStore((s) => s.starsByLevel);
  const arcadeStreak = useArcadeStore((s) => s.streakDays);

  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const activeProfile = currentUser ? profiles[currentUser.id] : null;

  const [editing, setEditing] = React.useState(false);
  const [savedToast, setSavedToast] = React.useState(false);

  const [draftName, setDraftName] = React.useState("");
  const [draftHandle, setDraftHandle] = React.useState("");
  const [draftBio, setDraftBio] = React.useState("");
  const [draftRole, setDraftRole] = React.useState("");
  const [draftGoal, setDraftGoal] = React.useState("");
  const [draftDailyGoal, setDraftDailyGoal] = React.useState(2);
  const [draftLang, setDraftLang] = React.useState<SupportedLanguage>("python");
  const [draftAvatarTheme, setDraftAvatarTheme] =
    React.useState<AvatarTheme>("cyan-orbit");
  const [draftGithub, setDraftGithub] = React.useState("");
  const [draftLinkedin, setDraftLinkedin] = React.useState("");
  const [draftWebsite, setDraftWebsite] = React.useState("");

  // Keep saved account snapshot in sync when solved count changes while logged in
  React.useEffect(() => {
    if (currentUser) {
      saveCurrentProgressSnapshot();
    }
  }, [currentUser, solvedProblems, completedLessons, activityDates, saveCurrentProgressSnapshot]);

  const openEditor = () => {
    if (!activeProfile) return;
    setDraftName(activeProfile.displayName);
    setDraftHandle(activeProfile.handle);
    setDraftBio(activeProfile.bio);
    setDraftRole(activeProfile.collegeOrRole);
    setDraftGoal(activeProfile.targetGoal);
    setDraftDailyGoal(activeProfile.dailyGoal);
    setDraftLang(activeProfile.preferredLang);
    setDraftAvatarTheme(activeProfile.avatarTheme);
    setDraftGithub(activeProfile.githubUrl);
    setDraftLinkedin(activeProfile.linkedinUrl);
    setDraftWebsite(activeProfile.websiteUrl);
    setEditing(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      displayName: draftName.trim() || "DSA Learner",
      handle: draftHandle.trim() || "coder",
      bio: draftBio.trim(),
      collegeOrRole: draftRole.trim(),
      targetGoal: draftGoal.trim(),
      dailyGoal: draftDailyGoal,
      preferredLang: draftLang,
      avatarTheme: draftAvatarTheme,
      githubUrl: draftGithub.trim(),
      linkedinUrl: draftLinkedin.trim(),
      websiteUrl: draftWebsite.trim(),
    });
    updateSettings({ defaultLanguage: draftLang });
    setEditing(false);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2200);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    logout();
    router.refresh();
  };

  // Compute rich stats across solved questions, languages, difficulties, streaks, and badges
  const problemById = React.useMemo(
    () => new Map(problems.map((p) => [p.id, p])),
    [problems]
  );

  const solvedEntries = Object.entries(solvedProblems);
  const solvedCount = solvedEntries.length;
  const lessonsCount = Object.keys(completedLessons).length;
  const totalStars = Object.values(starsByLevel).reduce((s, n) => s + n, 0);

  const difficultyCounts = React.useMemo(() => {
    const totals = { Easy: 0, Medium: 0, Hard: 0 };
    const done = { Easy: 0, Medium: 0, Hard: 0 };
    for (const p of problems) {
      totals[p.difficulty]++;
      if (solvedProblems[p.id]) done[p.difficulty]++;
    }
    return { totals, done };
  }, [problems, solvedProblems]);

  const langCounts = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const [, meta] of solvedEntries) {
      map[meta.language] = (map[meta.language] ?? 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [solvedEntries]);

  const streakStats = React.useMemo(
    () => computeStreak(activityDates),
    [activityDates]
  );
  const combinedStreak = Math.max(streakStats.current, currentUser ? arcadeStreak : 0);
  const todayKey = getLocalDateKey();
  const todayActions = activityDates[todayKey] ?? 0;

  const rankScore = solvedCount * 25 + lessonsCount * 30 + arcadeXp + quizStats.correct * 10;
  const rank = getCoderRank(rankScore);

  const badges = [
    {
      id: "verified",
      title: "OTP Verified",
      desc: "Verified Stack2Heap account",
      unlocked: Boolean(currentUser),
      emoji: "🛡️",
    },
    {
      id: "first-solve",
      title: "First Blood",
      desc: "Solve 1 coding problem",
      unlocked: solvedCount >= 1,
      emoji: "⚡",
    },
    {
      id: "five-club",
      title: "Momentum 5",
      desc: "Solve 5 DSA problems",
      unlocked: solvedCount >= 5,
      emoji: "🚀",
    },
    {
      id: "twentyfive",
      title: "Sheet Grinder",
      desc: "Solve 25 DSA problems",
      unlocked: solvedCount >= 25,
      emoji: "💎",
    },
    {
      id: "streak-3",
      title: "3-Day Flame",
      desc: "Keep a 3+ day streak",
      unlocked: streakStats.best >= 3,
      emoji: "🔥",
    },
    {
      id: "polyglot",
      title: "Polyglot Coder",
      desc: "Solve in 2+ languages",
      unlocked: langCounts.length >= 2,
      emoji: "🌐",
    },
    {
      id: "arcade-hero",
      title: "Arcade Star",
      desc: "Collect 3+ Arcade stars",
      unlocked: totalStars >= 3,
      emoji: "🎮",
    },
    {
      id: "memory-explorer",
      title: "RAM Detective",
      desc: "Explore 3+ Visualizers",
      unlocked: exploredVisualizers.length >= 3,
      emoji: "🧠",
    },
  ];

  const recentSolves = [...solvedEntries]
    .sort((a, b) => b[1].solvedAt.localeCompare(a[1].solvedAt))
    .slice(0, 6);

  const recentDays = React.useMemo(() => {
    const out: { key: string; label: string }[] = [];
    const today = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      out.push({ key: getLocalDateKey(d), label: d.toDateString() });
    }
    return out;
  }, []);

  if (!currentUser || !activeProfile) {
    return (
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-cyan-500/35 bg-gradient-to-br from-card via-card to-violet-950/30 p-8 text-center shadow-xl sm:p-12">
          <Badge variant="cyan" className="mb-4 px-3 py-1">
            <Sparkles className="mr-1 h-3.5 w-3.5" />
            Stack2Heap Developer Profile
          </Badge>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            Sign in with OTP to unlock your personalized profile
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Track your daily streaks, problem count ({solvedCount} solved so
            far in guest mode), unlocked achievement badges, custom @handle,
            and portfolio links.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/login?next=/profile">
              <Button size="lg">
                <UserPlus className="h-4 w-4" />
                Sign In with 6-Digit OTP
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" size="lg">
                View Guest Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const themeObj =
    AVATAR_THEMES.find((t) => t.id === activeProfile.avatarTheme) ??
    AVATAR_THEMES[0];
  const initials = activeProfile.displayName
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "S2";

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Profile Showcase Card */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-xl">
        {/* Banner Gradient */}
        <div
          className={cn(
            "h-32 w-full bg-gradient-to-r opacity-90 sm:h-40",
            themeObj.gradient
          )}
        />

        <div className="px-6 pb-7 sm:px-8">
          <div className="-mt-14 flex flex-col justify-between gap-5 sm:-mt-16 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              {/* Glowing Ringed Avatar */}
              <div
                className={cn(
                  "flex h-28 w-28 shrink-0 items-center justify-center rounded-3xl border-4 border-card bg-gradient-to-br text-3xl font-black text-white shadow-xl ring-4",
                  themeObj.gradient,
                  themeObj.ring
                )}
              >
                {initials}
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                    {activeProfile.displayName}
                  </h1>
                  <Badge variant="success">
                    <ShieldCheck className="h-3 w-3" />
                    OTP Verified
                  </Badge>
                  <Badge variant="cyan" className={rank.color}>
                    <Trophy className="h-3 w-3" />
                    {rank.title}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="font-mono font-semibold text-cyan-400">
                    @{activeProfile.handle}
                  </span>
                  {activeProfile.collegeOrRole && (
                    <span>{activeProfile.collegeOrRole}</span>
                  )}
                  {activeProfile.targetGoal && (
                    <span className="flex items-center gap-1">
                      <Target className="h-3.5 w-3.5 text-violet-400" />
                      {activeProfile.targetGoal}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {savedToast && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400">
                  <Check className="h-3.5 w-3.5" />
                  Profile Saved
                </span>
              )}
              <Button variant="secondary" size="sm" onClick={openEditor}>
                <Edit3 className="h-3.5 w-3.5" />
                Customize Profile
              </Button>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          </div>

          {/* Bio + Social Links */}
          <div className="mt-5 flex flex-col justify-between gap-4 border-t border-border/80 pt-5 md:flex-row md:items-center">
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {activeProfile.bio || "Learning algorithms visually on Stack2Heap."}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {activeProfile.githubUrl && (
                <a
                  href={activeProfile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium hover:border-cyan-400"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  GitHub
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              )}
              {activeProfile.linkedinUrl && (
                <a
                  href={activeProfile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium hover:border-cyan-400"
                >
                  <Briefcase className="h-3.5 w-3.5 text-sky-400" />
                  LinkedIn
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              )}
              {activeProfile.websiteUrl && (
                <a
                  href={activeProfile.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium hover:border-cyan-400"
                >
                  <Globe className="h-3.5 w-3.5 text-emerald-400" />
                  Portfolio
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Inline Profile Customizer */}
      {editing && (
        <Card className="border-cyan-500/40 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Edit3 className="h-4 w-4 text-cyan-400" />
              Customize Your Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Display Name
                  </label>
                  <Input
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Handle (@username)
                  </label>
                  <Input
                    value={draftHandle}
                    onChange={(e) => setDraftHandle(e.target.value)}
                    placeholder="coder_dev"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    College / Role
                  </label>
                  <Input
                    value={draftRole}
                    onChange={(e) => setDraftRole(e.target.value)}
                    placeholder="BTech CSE '27"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Target Goal
                  </label>
                  <Input
                    value={draftGoal}
                    onChange={(e) => setDraftGoal(e.target.value)}
                    placeholder="Crack Placements & SDE Roles"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Preferred Language
                  </label>
                  <select
                    value={draftLang}
                    onChange={(e) =>
                      setDraftLang(e.target.value as SupportedLanguage)
                    }
                    className="flex h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Daily Activity Target
                  </label>
                  <select
                    value={draftDailyGoal}
                    onChange={(e) => setDraftDailyGoal(Number(e.target.value))}
                    className="flex h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none"
                  >
                    {[1, 2, 3, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} actions / day
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Bio
                </label>
                <Input
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  placeholder="Share what topics or goals you're focused on..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    GitHub URL
                  </label>
                  <Input
                    value={draftGithub}
                    onChange={(e) => setDraftGithub(e.target.value)}
                    placeholder="https://github.com/username"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    LinkedIn URL
                  </label>
                  <Input
                    value={draftLinkedin}
                    onChange={(e) => setDraftLinkedin(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Portfolio URL
                  </label>
                  <Input
                    value={draftWebsite}
                    onChange={(e) => setDraftWebsite(e.target.value)}
                    placeholder="https://yourdomain.dev"
                  />
                </div>
              </div>

              {/* Avatar Color Theme Picker */}
              <div>
                <div className="mb-2 text-xs font-medium text-muted-foreground">
                  Avatar &amp; Banner Theme
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {AVATAR_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDraftAvatarTheme(t.id)}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all cursor-pointer",
                        draftAvatarTheme === t.id
                          ? "border-cyan-400 bg-cyan-500/10 text-foreground ring-1 ring-cyan-400/50"
                          : "border-border bg-muted/30 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "h-4 w-4 rounded-full bg-gradient-to-br",
                          t.gradient
                        )}
                      />
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  <Check className="h-4 w-4" />
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics & Streaks */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
              Daily Streak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 font-mono text-3xl font-black text-amber-400">
              <Flame className="h-7 w-7" />
              {combinedStreak}d
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Longest: {Math.max(combinedStreak, streakStats.best)}d • Today:{" "}
              {todayActions}/{activeProfile.dailyGoal} actions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
              Questions Solved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-3xl font-black text-foreground">
              {solvedCount}
              <span className="text-base text-muted-foreground">
                /{problems.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Easy {difficultyCounts.done.Easy} • Med{" "}
              {difficultyCounts.done.Medium} • Hard {difficultyCounts.done.Hard}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
              Arcade XP &amp; Stars
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 font-mono text-3xl font-black text-cyan-400">
              <Gamepad2 className="h-6 w-6" />
              {arcadeXp} XP
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {totalStars} ★ Stars • {lessonsCount}/{totalLessons} Lessons
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
              Rank Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="font-mono text-2xl font-bold text-violet-400">
              {rankScore} pts
            </div>
            <ProgressBar
              value={Math.min(rankScore, rank.nextAt)}
              max={rank.nextAt}
              label={`Next: ${rank.nextTitle}`}
              showPercentage
            />
          </CardContent>
        </Card>
      </div>

      {/* Difficulty Breakdown & Language Mix */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Terminal className="h-4 w-4 text-cyan-400" />
              Problem Difficulty Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ProgressBar
              value={difficultyCounts.done.Easy}
              max={difficultyCounts.totals.Easy}
              label={`Easy (${difficultyCounts.done.Easy}/${difficultyCounts.totals.Easy})`}
              showPercentage
            />
            <ProgressBar
              value={difficultyCounts.done.Medium}
              max={difficultyCounts.totals.Medium}
              label={`Medium (${difficultyCounts.done.Medium}/${difficultyCounts.totals.Medium})`}
              showPercentage
            />
            <ProgressBar
              value={difficultyCounts.done.Hard}
              max={difficultyCounts.totals.Hard}
              label={`Hard (${difficultyCounts.done.Hard}/${difficultyCounts.totals.Hard})`}
              showPercentage
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Code2 className="h-4 w-4 text-violet-400" />
              Languages Used
            </CardTitle>
          </CardHeader>
          <CardContent>
            {langCounts.length === 0 ? (
              <div className="flex flex-col items-start gap-3 text-sm text-muted-foreground">
                <p>
                  Solve your first problem in the Web IDE to start building your
                  language stats!
                </p>
                <Link href="/problems/pair-sum-indices">
                  <Button size="sm" variant="secondary">
                    Solve Pair Sum Indices
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {langCounts.map(([lang, count]) => (
                  <div
                    key={lang}
                    className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3.5 py-2 font-mono text-xs"
                  >
                    <span className="font-semibold text-foreground uppercase">
                      {lang}
                    </span>
                    <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 text-cyan-400">
                      {count} solved
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Achievement Badges */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Award className="h-4 w-4 text-amber-400" />
            Achievement Badges ({badges.filter((b) => b.unlocked).length}/
            {badges.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {badges.map((b) => (
              <div
                key={b.id}
                className={cn(
                  "rounded-2xl border p-4 transition-all",
                  b.unlocked
                    ? "border-cyan-500/40 bg-gradient-to-br from-cyan-500/10 to-violet-500/10 shadow-sm"
                    : "border-border/70 bg-muted/20 opacity-55"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{b.emoji}</span>
                  <Badge variant={b.unlocked ? "success" : "secondary"}>
                    {b.unlocked ? "Unlocked" : "Locked"}
                  </Badge>
                </div>
                <div className="mt-2 text-sm font-bold text-foreground">
                  {b.title}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {b.desc}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Streak Heatmap & Recent Solved Questions */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              12-Week Streak Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto pb-1">
              {recentDays.map((day) => {
                const count = activityDates[day.key] ?? 0;
                return (
                  <div
                    key={day.key}
                    title={`${day.label}: ${count} actions`}
                    className={cn(
                      "h-4 w-4 rounded-sm border border-border/50",
                      count === 0 && "bg-muted/50",
                      count === 1 && "bg-violet-500/35 border-violet-500/40",
                      count >= 2 &&
                        count <= 3 &&
                        "bg-violet-500/65 border-violet-400/60",
                      count >= 4 && "bg-cyan-400 border-cyan-300"
                    )}
                  />
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{topics.length} roadmap topics tracked</span>
              <span>Synced to @{activeProfile.handle}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Recent Solved Questions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentSolves.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No solved submissions recorded yet. Open{" "}
                <Link href="/problems" className="text-cyan-400 hover:underline">
                  Problems
                </Link>{" "}
                to start!
              </p>
            ) : (
              <ul className="space-y-2">
                {recentSolves.map(([id, meta]) => {
                  const p = problemById.get(id);
                  if (!p) return null;
                  return (
                    <li key={id}>
                      <Link
                        href={`/problems/${p.slug}`}
                        className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 text-xs hover:border-cyan-400"
                      >
                        <span className="flex items-center gap-2 font-medium text-foreground">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          {p.title}
                        </span>
                        <span className="font-mono text-[11px] text-cyan-400 uppercase">
                          {meta.language}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
