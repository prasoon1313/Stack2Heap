"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Edit3,
  KeyRound,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import {
  AVATAR_THEMES,
  useAuthStore,
} from "@/lib/stores/authStore";
import { useProgressStore } from "@/lib/stores/progressStore";
import {
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "@/features/problems/languages";
import { getLocalDateKey, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";

/**
 * Displays email OTP verification controls for guests and verified student
 * identity + inline dashboard target settings once verified.
 */
export function DashboardVerificationCard() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const profiles = useAuthStore((s) => s.profiles);
  const loginWithOtpUser = useAuthStore((s) => s.loginWithOtpUser);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const saveCurrentProgressSnapshot = useAuthStore(
    (s) => s.saveCurrentProgressSnapshot
  );

  const activityDates = useProgressStore((s) => s.activityDates);
  const solvedCount = useProgressStore(
    (s) => Object.keys(s.solvedProblems).length
  );

  const activeProfile = currentUser ? profiles[currentUser.id] : null;
  const activeTheme = activeProfile
    ? AVATAR_THEMES.find((t) => t.id === activeProfile.avatarTheme) ??
      AVATAR_THEMES[0]
    : AVATAR_THEMES[0];

  // Hydrate client auth store if HTTP-only session cookie is already present
  React.useEffect(() => {
    if (currentUser) return;
    let cancelled = false;
    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.authenticated || !data.user) return;
        loginWithOtpUser({
          id: data.user.id,
          channel: data.user.channel || "email",
          name: data.user.name || "DSA Learner",
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser, loginWithOtpUser]);

  // Inline OTP verification state for unverified students
  const [email, setEmail] = React.useState("");
  const [otpStep, setOtpStep] = React.useState<"email" | "code">("email");
  const [otpCode, setOtpCode] = React.useState("");
  const [challengeToken, setChallengeToken] = React.useState("");
  const [deliveryMode, setDeliveryMode] = React.useState<
    "supabase" | "gmail" | "smtp" | "email" | "preview"
  >("preview");
  const [previewOtp, setPreviewOtp] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Verified dashboard quick-edit state
  const [editing, setEditing] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);
  const [draftName, setDraftName] = React.useState("");
  const [draftCollege, setDraftCollege] = React.useState("");
  const [draftGoal, setDraftGoal] = React.useState("");
  const [draftDailyGoal, setDraftDailyGoal] = React.useState(2);
  const [draftLang, setDraftLang] =
    React.useState<SupportedLanguage>("python");

  const openEditor = () => {
    if (activeProfile) {
      setDraftName(activeProfile.displayName);
      setDraftCollege(activeProfile.collegeOrRole);
      setDraftGoal(activeProfile.targetGoal);
      setDraftDailyGoal(activeProfile.dailyGoal);
      setDraftLang(activeProfile.preferredLang);
    }
    setEditing((v) => !v);
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: "email", identifier: email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send verification email.");
        return;
      }
      setChallengeToken(data.challengeToken || "");
      setDeliveryMode(data.deliveryMode || "preview");
      setPreviewOtp(data.previewOtp || null);
      setOtpCode("");
      setOtpStep("code");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error sending OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = (codeOverride ?? otpCode).replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) {
      setError("Enter the 6-digit verification code.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "email",
          identifier: email,
          otp: code,
          challengeToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid or expired verification code.");
        return;
      }
      loginWithOtpUser({
        id: data.user.id,
        channel: data.user.channel,
        name: data.user.name,
        verifiedAt: data.user.verifiedAt,
      });
      setOtpStep("email");
      setSavedNotice("Email verified! Dashboard synced.");
      window.setTimeout(() => setSavedNotice(null), 3500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error verifying OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDashboardProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      displayName: draftName.trim() || activeProfile?.displayName || "DSA Learner",
      collegeOrRole: draftCollege.trim() || "BTech CSE",
      targetGoal: draftGoal.trim() || "Crack Placements & Top Interviews",
      dailyGoal: Math.min(20, Math.max(1, Number(draftDailyGoal) || 2)),
      preferredLang: draftLang,
    });
    saveCurrentProgressSnapshot();
    setEditing(false);
    setSavedNotice("Dashboard profile & goal updated.");
    window.setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleSyncSnapshot = () => {
    saveCurrentProgressSnapshot();
    setSavedNotice("Progress synced to verified account.");
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  if (!activeProfile) {
    return (
      <Card className="border-cyan-500/35 bg-gradient-to-br from-cyan-500/10 via-card to-violet-500/10">
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2 max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="cyan">
                  <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                  Email OTP Verification
                </Badge>
                {solvedCount > 0 && (
                  <Badge variant="secondary">
                    {solvedCount} guest solved ready to sync
                  </Badge>
                )}
              </div>
              <h2 className="text-lg font-bold tracking-tight">
                Verify your email to update &amp; sync your student dashboard
              </h2>
              <p className="text-xs text-muted-foreground">
                Verify with a 6-digit OTP to save your streak, customize your
                daily DSA goal, unlock badges, and keep your dashboard synced.
              </p>
            </div>

            {otpStep === "email" ? (
              <form
                onSubmit={handleSendOtp}
                className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-md"
              >
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="pl-9"
                    aria-label="Student email address"
                  />
                </div>
                <Button type="submit" disabled={loading} className="shrink-0">
                  <KeyRound className="h-4 w-4" />
                  {loading ? "Sending..." : "Send Code"}
                </Button>
                <Link href="/login?next=/dashboard" className="shrink-0">
                  <Button type="button" variant="outline" className="w-full">
                    Full Login
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </form>
            ) : (
              <div className="w-full space-y-2.5 lg:max-w-md">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {deliveryMode === "gmail" || deliveryMode === "smtp" || deliveryMode === "email"
                      ? `Code sent to ${email} (check Inbox/Spam)`
                      : `Preview OTP ready for ${email}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep("email");
                      setError(null);
                    }}
                    className="text-cyan-400 hover:underline cursor-pointer"
                  >
                    Change email
                  </button>
                </div>

                {previewOtp && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs">
                    <span>
                      Instant code:{" "}
                      <strong className="font-mono tracking-widest text-foreground">
                        {previewOtp}
                      </strong>
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setOtpCode(previewOtp);
                        void handleVerifyOtp(previewOtp);
                      }}
                    >
                      <Sparkles className="h-3 w-3" />
                      Auto-Verify
                    </Button>
                  </div>
                )}

                <div className="flex gap-2">
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) =>
                      setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="Enter 6-digit code"
                    className="font-mono tracking-widest"
                    aria-label="6-digit OTP verification code"
                  />
                  <Button
                    type="button"
                    disabled={loading || otpCode.length !== 6}
                    onClick={() => void handleVerifyOtp()}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {loading ? "Verifying..." : "Verify"}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
            >
              {error}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  const todayKey = getLocalDateKey(new Date());
  const todayActions = activityDates[todayKey] ?? 0;

  return (
    <Card className="border-emerald-500/35 bg-gradient-to-br from-emerald-500/10 via-card to-cyan-500/10">
      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3.5">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-lg font-black text-white shadow-md",
                activeTheme.gradient
              )}
            >
              {activeProfile.displayName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold">
                  {activeProfile.displayName}
                </span>
                <Badge variant="success">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  Verified • {activeProfile.id}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">
                  @{activeProfile.handle}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {activeProfile.collegeOrRole} • Goal: {activeProfile.targetGoal}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {savedNotice && (
              <Badge variant="cyan" className="gap-1">
                <Check className="h-3 w-3" />
                {savedNotice}
              </Badge>
            )}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleSyncSnapshot}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync Progress
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={openEditor}
            >
              <Edit3 className="h-3.5 w-3.5" />
              {editing ? "Close Editor" : "Update Dashboard"}
            </Button>
            <Link href="/profile">
              <Button type="button" size="sm">
                Full Profile
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>

        <ProgressBar
          value={Math.min(todayActions, activeProfile.dailyGoal)}
          max={activeProfile.dailyGoal}
          label={`Today's Verified Target: ${todayActions}/${activeProfile.dailyGoal} actions`}
          showPercentage
        />

        {editing && (
          <form
            onSubmit={handleSaveDashboardProfile}
            className="grid gap-3 rounded-2xl border border-border bg-background/70 p-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                Display Name
              </label>
              <Input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Your Name"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                College / Role
              </label>
              <Input
                value={draftCollege}
                onChange={(e) => setDraftCollege(e.target.value)}
                placeholder="BTech CSE"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                Target Goal
              </label>
              <Input
                value={draftGoal}
                onChange={(e) => setDraftGoal(e.target.value)}
                placeholder="SDE Placements"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                Daily Target (actions)
              </label>
              <div className="relative">
                <Target className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={draftDailyGoal}
                  onChange={(e) => setDraftDailyGoal(Number(e.target.value))}
                  className="pl-8"
                />
              </div>
            </div>
            <div className="flex flex-col justify-between gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                  Preferred Language
                </label>
                <select
                  value={draftLang}
                  onChange={(e) =>
                    setDraftLang(e.target.value as SupportedLanguage)
                  }
                  className="h-9 w-full rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.id} value={lang.id}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-5">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setEditing(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                <Check className="h-3.5 w-3.5" />
                Save Dashboard Changes
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
