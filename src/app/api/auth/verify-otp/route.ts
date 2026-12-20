import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSessionToken,
  isSupabaseOtpConfigured,
  normalizeIdentifier,
  SESSION_COOKIE_NAME,
  verifyOtpChallenge,
} from "@/lib/auth/otpSession";

const VerifyOtpSchema = z.object({
  channel: z.enum(["email", "phone"]).default("email"),
  identifier: z.string().min(3).max(160),
  otp: z.string().regex(/^\d{6}$/, "OTP must be 6 digits."),
  challengeToken: z.string().optional(),
  displayName: z.string().max(80).optional(),
});

function defaultNameFromIdentifier(identifier: string, channel: "email" | "phone"): string {
  if (channel === "email") {
    const local = identifier.split("@")[0] || "Coder";
    return local.replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return `Coder ${identifier.slice(-4)}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = VerifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid 6-digit OTP code." },
        { status: 400 }
      );
    }

    const { channel, otp, challengeToken, displayName } = parsed.data;
    const normalized = normalizeIdentifier(parsed.data.identifier, channel);
    if (!normalized) {
      return NextResponse.json(
        { error: "Invalid email or phone identifier." },
        { status: 400 }
      );
    }

    let supabaseAccessToken: string | undefined;

    if (isSupabaseOtpConfigured()) {
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
      const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
      const verifyRes = await fetch(`${sbUrl}/auth/v1/verify`, {
        method: "POST",
        headers: {
          apikey: sbKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          channel === "email"
            ? { email: normalized, token: otp, type: "email" }
            : { phone: normalized, token: otp, type: "sms" }
        ),
      });

      if (!verifyRes.ok) {
        const err = await verifyRes.json().catch(() => ({}));
        return NextResponse.json(
          { error: err.msg || err.error_description || "Invalid or expired OTP." },
          { status: 401 }
        );
      }

      const data = (await verifyRes.json()) as { access_token?: string };
      supabaseAccessToken = data.access_token;
    } else {
      if (!challengeToken) {
        return NextResponse.json(
          { error: "Missing OTP challenge token. Request a new code." },
          { status: 400 }
        );
      }

      const check = verifyOtpChallenge({
        challengeToken,
        identifier: normalized,
        channel,
        otp,
      });

      if (!check.valid) {
        return NextResponse.json({ error: check.reason }, { status: 401 });
      }
    }

    const name =
      displayName?.trim() || defaultNameFromIdentifier(normalized, channel);
    const sessionToken = createSessionToken({
      identifier: normalized,
      channel,
      name,
    });

    const response = NextResponse.json({
      ok: true,
      user: {
        id: normalized,
        channel,
        name,
        verifiedAt: new Date().toISOString(),
        supabaseAccessToken,
      },
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "OTP verification failed.",
      },
      { status: 500 }
    );
  }
}
