import crypto from "node:crypto";

export type OtpChannel = "email" | "phone";

export interface OtpChallengePayload {
  identifier: string;
  channel: OtpChannel;
  nonce: string;
  exp: number;
  otpHash: string;
}

export interface SessionPayload {
  sub: string;
  channel: OtpChannel;
  name: string;
  iat: number;
  exp: number;
}

export const SESSION_COOKIE_NAME = "s2h_session";
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

let fallbackSecret: string | null = null;

function getSigningSecret(): string {
  const envSecret =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (envSecret) return envSecret;

  // Fallback derived deterministically from Vercel deployment project ID or local dev key
  const machineSeed =
    process.env.VERCEL_PROJECT_ID ||
    process.env.VERCEL_URL ||
    "stack2heap-local-dev-secret-v1";
  if (!fallbackSecret) {
    fallbackSecret = crypto
      .createHash("sha256")
      .update(`s2h-hmac-key::${machineSeed}`)
      .digest("hex");
  }
  return fallbackSecret;
}

function hmacSign(data: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(data)
    .digest("base64url");
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function normalizeIdentifier(
  raw: string,
  channel: OtpChannel
): string | null {
  const trimmed = raw.trim();
  if (channel === "email") {
    const email = trimmed.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null;
  }
  const digits = trimmed.replace(/[\s\-()]/g, "");
  return /^\+?\d{8,15}$/.test(digits) ? digits : null;
}

export function createOtpChallenge(params: {
  identifier: string;
  channel: OtpChannel;
}): { otp: string; challengeToken: string; expiresInSec: number } {
  const otp = String(crypto.randomInt(100000, 1000000));
  const nonce = crypto.randomBytes(12).toString("base64url");
  const exp = Date.now() + CHALLENGE_TTL_MS;
  const otpHash = hmacSign(
    `${params.channel}:${params.identifier}:${otp}:${nonce}:${exp}`
  );

  const payload: OtpChallengePayload = {
    identifier: params.identifier,
    channel: params.channel,
    nonce,
    exp,
    otpHash,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = hmacSign(encoded);

  return {
    otp,
    challengeToken: `${encoded}.${sig}`,
    expiresInSec: Math.round(CHALLENGE_TTL_MS / 1000),
  };
}

export function verifyOtpChallenge(params: {
  challengeToken: string;
  identifier: string;
  channel: OtpChannel;
  otp: string;
}): { valid: true } | { valid: false; reason: string } {
  const parts = params.challengeToken.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "Invalid verification token." };
  }
  const [encoded, sig] = parts;
  const expectedSig = hmacSign(encoded);
  if (!safeEqualStrings(sig, expectedSig)) {
    return { valid: false, reason: "Tampered or invalid verification token." };
  }

  let parsed: OtpChallengePayload;
  try {
    parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as OtpChallengePayload;
  } catch {
    return { valid: false, reason: "Corrupted verification payload." };
  }

  if (Date.now() > parsed.exp) {
    return {
      valid: false,
      reason: "Verification code expired. Request a fresh OTP.",
    };
  }

  if (
    parsed.identifier !== params.identifier ||
    parsed.channel !== params.channel
  ) {
    return {
      valid: false,
      reason: "Identifier does not match the requested OTP.",
    };
  }

  const candidateHash = hmacSign(
    `${params.channel}:${params.identifier}:${params.otp.trim()}:${parsed.nonce}:${parsed.exp}`
  );
  if (!safeEqualStrings(candidateHash, parsed.otpHash)) {
    return { valid: false, reason: "Incorrect 6-digit OTP code." };
  }

  return { valid: true };
}

export function createSessionToken(params: {
  identifier: string;
  channel: OtpChannel;
  name: string;
}): string {
  const now = Date.now();
  const payload: SessionPayload = {
    sub: params.identifier,
    channel: params.channel,
    name: params.name,
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  return `${encoded}.${hmacSign(encoded)}`;
}

export function verifySessionToken(
  token: string | undefined | null
): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!safeEqualStrings(sig, hmacSign(encoded))) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!payload.sub || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function isSupabaseOtpConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}
