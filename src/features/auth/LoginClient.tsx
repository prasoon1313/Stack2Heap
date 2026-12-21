"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
} from "lucide-react";
import type { OtpChannel } from "@/lib/auth/otpSession";
import { useAuthStore } from "@/lib/stores/authStore";
import { useProgressStore } from "@/lib/stores/progressStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/profile";

  const currentUser = useAuthStore((s) => s.currentUser);
  const loginWithOtpUser = useAuthStore((s) => s.loginWithOtpUser);
  const guestSolvedCount = useProgressStore(
    (s) => Object.keys(s.solvedProblems).length
  );

  const [channel, setChannel] = React.useState<OtpChannel>("email");
  const [identifier, setIdentifier] = React.useState("");
  const [displayName, setDisplayName] = React.useState("");
  const [step, setStep] = React.useState<"request" | "verify">("request");

  const [challengeToken, setChallengeToken] = React.useState<string>("");
  const [normalizedId, setNormalizedId] = React.useState<string>("");
  const [deliveryMode, setDeliveryMode] = React.useState<
    "supabase" | "gmail" | "smtp" | "email" | "preview"
  >("preview");
  const [previewOtp, setPreviewOtp] = React.useState<string | null>(null);

  const [otpDigits, setOtpDigits] = React.useState<string[]>([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = React.useState(0);

  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  React.useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP code.");
        return;
      }

      setNormalizedId(data.identifier || identifier.trim());
      setChallengeToken(data.challengeToken || "");
      setDeliveryMode(data.deliveryMode || "preview");
      setPreviewOtp(data.previewOtp || null);
      setOtpDigits(["", "", "", "", "", ""]);
      setResendCooldown(30);
      setStep("verify");
      window.setTimeout(() => inputRefs.current[0]?.focus(), 80);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error sending OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  const submitVerification = async (codeOverride?: string) => {
    const code = codeOverride ?? otpDigits.join("");
    if (!/^\d{6}$/.test(code)) {
      setError("Please enter all 6 digits of your OTP.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          identifier: normalizedId || identifier,
          otp: code,
          challengeToken,
          displayName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        return;
      }

      loginWithOtpUser({
        id: data.user.id,
        channel: data.user.channel,
        name: data.user.name,
        verifiedAt: data.user.verifiedAt,
      });

      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error verifying OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (idx: number, raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "");
    if (!digitsOnly) {
      const next = [...otpDigits];
      next[idx] = "";
      setOtpDigits(next);
      return;
    }

    // Handle paste of full 6-digit code
    if (digitsOnly.length > 1) {
      const chars = digitsOnly.slice(0, 6).split("");
      const next = Array.from({ length: 6 }, (_, i) => chars[i] ?? "");
      setOtpDigits(next);
      const focusIdx = Math.min(5, chars.length);
      inputRefs.current[focusIdx]?.focus();
      if (chars.length === 6) {
        void submitVerification(next.join(""));
      }
      return;
    }

    const next = [...otpDigits];
    next[idx] = digitsOnly;
    setOtpDigits(next);
    if (idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
    const joined = next.join("");
    if (joined.length === 6 && !next.includes("")) {
      void submitVerification(joined);
    }
  };

  const handleDigitKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const fillPreviewOtp = () => {
    if (!previewOtp) return;
    const chars = previewOtp.split("").slice(0, 6);
    setOtpDigits(chars);
    void submitVerification(chars.join(""));
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-2xl lg:grid-cols-[1.05fr_1fr]">
        {/* Left Feature Pitch */}
        <div className="relative flex flex-col justify-between overflow-hidden border-b border-border bg-gradient-to-br from-[#070b1c] via-[#0b1330] to-violet-950/50 p-8 text-white lg:border-r lg:border-b-0">
          <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />

          <div className="relative space-y-5">
            <Badge variant="cyan" className="px-3 py-1">
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
              Passwordless 6-Digit OTP Login
            </Badge>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              Build your DSA streak &amp; developer profile.
            </h1>

            <p className="text-sm leading-relaxed text-slate-300">
              Sign in quickly with a one-time verification code—no passwords to
              forget. All problems solved in guest mode merge seamlessly into
              your verified Stack2Heap profile.
            </p>

            <div className="space-y-3 pt-2">
              {[
                {
                  icon: Flame,
                  color: "text-amber-400",
                  title: "Daily Streak & Activity Heatmap",
                  desc: "Keep consecutive learning days, daily targets, and forgiving streak shields alive.",
                },
                {
                  icon: CheckCircle2,
                  color: "text-emerald-400",
                  title: "Solved Counter & Language Breakdown",
                  desc: "Showcase solved Easy / Medium / Hard counts across Python, C++, JS, and Go.",
                },
                {
                  icon: Trophy,
                  color: "text-cyan-400",
                  title: "Customizable CSE Profile & Badges",
                  desc: "Set your @handle, bio, target role, GitHub links, avatar ring, and unlock rank tiers.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm"
                  >
                    <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", item.color)} />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-300">{item.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {guestSolvedCount > 0 && (
            <div className="relative mt-6 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
              <strong className="text-emerald-300">
                {guestSolvedCount} solved problem{guestSolvedCount > 1 ? "s" : ""}
              </strong>{" "}
              currently in guest storage will automatically sync to your profile when you verify OTP.
            </div>
          )}
        </div>

        {/* Right OTP Login Panel */}
        <div className="flex flex-col justify-center p-6 sm:p-10">
          {currentUser && (
            <div className="mb-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-semibold text-emerald-400">
                  <UserCheck className="h-4 w-4" />
                  Already signed in as {currentUser.id}
                </span>
                <div className="flex items-center gap-2">
                  <Link href="/dashboard">
                    <Button size="sm" variant="outline">
                      Dashboard
                    </Button>
                  </Link>
                  <Link href="/profile">
                    <Button size="sm" variant="secondary">
                      Open Profile
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {step === "request" ? (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  Sign in with OTP
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Choose email or phone number to receive a 6-digit verification code.
                </p>
              </div>

              {/* Channel Selector */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-muted/40 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setChannel("email");
                    setError(null);
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer",
                    channel === "email"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Mail className="h-3.5 w-3.5 text-cyan-400" />
                  Email OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChannel("phone");
                    setError(null);
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer",
                    channel === "phone"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Phone className="h-3.5 w-3.5 text-violet-400" />
                  Phone OTP
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="otp-identifier"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    {channel === "email" ? "Email Address" : "Mobile Number"}
                  </label>
                  <Input
                    id="otp-identifier"
                    type={channel === "email" ? "email" : "tel"}
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      channel === "email"
                        ? "you@gmail.com"
                        : "+91 9876543210"
                    }
                  />
                </div>

                <div>
                  <label
                    htmlFor="otp-display-name"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Display Name (optional for returning accounts)
                  </label>
                  <Input
                    id="otp-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300"
                >
                  {error}
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={loading}
              >
                <KeyRound className="h-4 w-4" />
                {loading ? "Sending OTP..." : "Send 6-Digit OTP"}
              </Button>

              <p className="text-center text-[11px] text-muted-foreground">
                Or keep practicing without an account in{" "}
                <Link href="/dashboard" className="text-cyan-400 hover:underline">
                  Guest Mode
                </Link>
                .
              </p>
            </form>
          ) : (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => {
                  setStep("request");
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change {channel === "email" ? "email" : "number"}
              </button>

              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  Enter 6-digit OTP
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {deliveryMode === "gmail"
                    ? `Sent a 6-digit verification code via Gmail to ${normalizedId} (check Inbox or Spam).`
                    : deliveryMode === "smtp" || deliveryMode === "email"
                    ? `Sent a verification code to ${normalizedId} (check Inbox or Spam).`
                    : deliveryMode === "supabase"
                    ? `Sent verification code via Supabase Auth to ${normalizedId}.`
                    : `Instant Preview OTP generated for ${normalizedId} (configure GMAIL_USER + GMAIL_APP_PASSWORD for real Gmail delivery).`}
                </p>
              </div>

              {previewOtp && (
                <div className="rounded-2xl border border-cyan-500/40 bg-cyan-500/10 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-cyan-200">
                      <span className="flex items-center gap-1 font-semibold text-cyan-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        Instant OTP Code
                      </span>
                      <span className="mt-0.5 block text-[11px] text-slate-300">
                        No email provider key required—use code:{" "}
                        <strong className="font-mono text-sm tracking-widest text-white">
                          {previewOtp}
                        </strong>
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={fillPreviewOtp}
                    >
                      Auto-Fill &amp; Verify
                    </Button>
                  </div>
                </div>
              )}

              {/* 6-Digit Segmented OTP Input */}
              <div className="grid grid-cols-6 gap-2 sm:gap-3">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    aria-label={`OTP digit ${idx + 1}`}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                    className="h-12 w-full rounded-xl border border-border bg-background text-center font-mono text-lg font-bold text-foreground outline-none transition-colors focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25 sm:h-14"
                  />
                ))}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300"
                >
                  {error}
                </div>
              )}

              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={loading || otpDigits.join("").length !== 6}
                onClick={() => void submitVerification()}
              >
                <ShieldCheck className="h-4 w-4" />
                {loading ? "Verifying..." : "Verify & Open My Profile"}
              </Button>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Code valid for 5 minutes</span>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={() => void handleSendOtp()}
                  className="font-semibold text-cyan-400 disabled:opacity-45 cursor-pointer"
                >
                  {resendCooldown > 0
                    ? `Resend in ${resendCooldown}s`
                    : "Resend OTP"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
