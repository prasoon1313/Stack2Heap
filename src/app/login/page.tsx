import type { Metadata } from "next";
import * as React from "react";
import { LoginClient } from "@/features/auth/LoginClient";

export const metadata: Metadata = {
  title: "OTP Login — Stack2Heap Profile & Streak Sync",
  description:
    "Sign in to Stack2Heap using a 6-digit email or mobile OTP to save streaks, solved problems, XP, and customize your developer profile.",
};

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted-foreground">
          Loading OTP Sign-In...
        </div>
      }
    >
      <LoginClient />
    </React.Suspense>
  );
}
