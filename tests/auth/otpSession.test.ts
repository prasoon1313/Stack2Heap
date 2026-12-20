import { describe, expect, it } from "vitest";
import {
  createOtpChallenge,
  createSessionToken,
  normalizeIdentifier,
  verifyOtpChallenge,
  verifySessionToken,
} from "@/lib/auth/otpSession";

describe("Stateless OTP Authentication & Session Tokens", () => {
  it("normalizes email and mobile phone identifiers", () => {
    expect(normalizeIdentifier("  Student@College.EDU ", "email")).toBe(
      "student@college.edu"
    );
    expect(normalizeIdentifier("not-an-email", "email")).toBeNull();
    expect(normalizeIdentifier("+91 98765-43210", "phone")).toBe(
      "+919876543210"
    );
    expect(normalizeIdentifier("123", "phone")).toBeNull();
  });

  it("issues and verifies a 6-digit HMAC OTP challenge while rejecting wrong/tampered inputs", () => {
    const challenge = createOtpChallenge({
      identifier: "coder@stack2heap.dev",
      channel: "email",
    });
    expect(challenge.otp).toMatch(/^\d{6}$/);

    const ok = verifyOtpChallenge({
      challengeToken: challenge.challengeToken,
      identifier: "coder@stack2heap.dev",
      channel: "email",
      otp: challenge.otp,
    });
    expect(ok.valid).toBe(true);

    const wrongOtp = verifyOtpChallenge({
      challengeToken: challenge.challengeToken,
      identifier: "coder@stack2heap.dev",
      channel: "email",
      otp: challenge.otp === "000000" ? "111111" : "000000",
    });
    expect(wrongOtp.valid).toBe(false);

    const wrongEmail = verifyOtpChallenge({
      challengeToken: challenge.challengeToken,
      identifier: "other@stack2heap.dev",
      channel: "email",
      otp: challenge.otp,
    });
    expect(wrongEmail.valid).toBe(false);

    const tampered = verifyOtpChallenge({
      challengeToken: `${challenge.challengeToken}x`,
      identifier: "coder@stack2heap.dev",
      channel: "email",
      otp: challenge.otp,
    });
    expect(tampered.valid).toBe(false);
  });

  it("creates and verifies signed session tokens", () => {
    const token = createSessionToken({
      identifier: "coder@stack2heap.dev",
      channel: "email",
      name: "Coder",
    });
    const decoded = verifySessionToken(token);
    expect(decoded?.sub).toBe("coder@stack2heap.dev");
    expect(decoded?.name).toBe("Coder");
    expect(verifySessionToken(`${token}tamper`)).toBeNull();
  });
});
