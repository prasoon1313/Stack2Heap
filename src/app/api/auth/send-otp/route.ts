import { NextResponse } from "next/server";
import { z } from "zod";
import { getSmtpConfig, sendOtpViaSmtp } from "@/lib/auth/mailOtp";
import {
  createOtpChallenge,
  isSupabaseOtpConfigured,
  normalizeIdentifier,
} from "@/lib/auth/otpSession";

const SendOtpSchema = z.object({
  channel: z.enum(["email", "phone"]).default("email"),
  identifier: z.string().min(3).max(160),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = SendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email or phone number." },
        { status: 400 }
      );
    }

    const { channel } = parsed.data;
    const normalized = normalizeIdentifier(parsed.data.identifier, channel);
    if (!normalized) {
      return NextResponse.json(
        {
          error:
            channel === "email"
              ? "Please enter a valid email address (e.g. you@example.com)."
              : "Please enter a valid phone number (8–15 digits, optional +country code).",
        },
        { status: 400 }
      );
    }

    // Option 1: Real Supabase OTP when env vars are configured
    if (isSupabaseOtpConfigured()) {
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
      const res = await fetch(`${sbUrl}/auth/v1/otp`, {
        method: "POST",
        headers: {
          apikey: sbKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          channel === "email"
            ? { email: normalized, create_user: true }
            : { phone: normalized, create_user: true }
        ),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return NextResponse.json(
          { error: err.msg || err.error_description || "Failed to send Supabase OTP." },
          { status: res.status }
        );
      }
      return NextResponse.json({
        ok: true,
        channel,
        identifier: normalized,
        deliveryMode: "supabase",
        expiresInSec: 300,
      });
    }

    const { otp, challengeToken, expiresInSec } = createOtpChallenge({
      identifier: normalized,
      channel,
    });

    // Option 2: Direct Gmail SMTP (or custom SMTP) when GMAIL_USER + GMAIL_APP_PASSWORD are set
    if (channel === "email") {
      const smtpConfig = getSmtpConfig();
      if (smtpConfig) {
        const mailResult = await sendOtpViaSmtp({
          to: normalized,
          otp,
          expiresInSec,
          config: smtpConfig,
        });

        if (!mailResult.ok) {
          return NextResponse.json(
            {
              error: `Email delivery failed (${mailResult.error}). Check your Gmail App Password in environment variables.`,
            },
            { status: 502 }
          );
        }

        return NextResponse.json({
          ok: true,
          channel,
          identifier: normalized,
          challengeToken,
          deliveryMode: mailResult.provider,
          expiresInSec,
        });
      }
    }

    // Option 3: Real Resend Email API when RESEND_API_KEY is configured
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey && channel === "email") {
      const fromAddr =
        process.env.RESEND_FROM_EMAIL?.trim() ||
        "Stack2Heap <onboarding@resend.dev>";
      const mailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [normalized],
          subject: `${otp} is your Stack2Heap login code`,
          html: `<div style="font-family:sans-serif;padding:24px;background:#0b1020;color:#f1f5f9;border-radius:12px;">
            <h2 style="color:#22d3ee;margin:0 0 12px;">Stack2Heap Verification Code</h2>
            <p style="margin:0 0 16px;">Enter this 6-digit OTP to sign in and sync your DSA streak:</p>
            <div style="font-size:32px;font-weight:bold;letter-spacing:8px;font-family:monospace;color:#fff;background:#11192e;padding:16px 24px;border-radius:8px;display:inline-block;">${otp}</div>
            <p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">Expires in 5 minutes.</p>
          </div>`,
        }),
      });

      if (mailRes.ok) {
        return NextResponse.json({
          ok: true,
          channel,
          identifier: normalized,
          challengeToken,
          deliveryMode: "email",
          expiresInSec,
        });
      }
    }

    // Option 4: Zero-Config Instant Preview OTP (works everywhere without keys)
    return NextResponse.json({
      ok: true,
      channel,
      identifier: normalized,
      challengeToken,
      deliveryMode: "preview",
      previewOtp: otp,
      expiresInSec,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate OTP code.",
      },
      { status: 500 }
    );
  }
}
