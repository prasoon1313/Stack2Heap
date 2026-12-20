import nodemailer from "nodemailer";

export interface SmtpOtpConfig {
  provider: "gmail" | "smtp";
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

/**
 * Resolves SMTP configuration from environment variables.
 * Prioritizes direct Gmail SMTP (`GMAIL_USER` + `GMAIL_APP_PASSWORD`),
 * then falls back to generic SMTP (`SMTP_HOST` + `SMTP_USER` + `SMTP_PASS`).
 */
export function getSmtpConfig(
  env: Record<string, string | undefined> = process.env
): SmtpOtpConfig | null {
  const gmailUser = env.GMAIL_USER?.trim();
  const gmailAppPassword = env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim();

  if (gmailUser && gmailAppPassword) {
    return {
      provider: "gmail",
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      user: gmailUser,
      pass: gmailAppPassword,
      from: env.GMAIL_FROM?.trim() || `Stack2Heap <${gmailUser}>`,
    };
  }

  const smtpHost = env.SMTP_HOST?.trim();
  const smtpUser = env.SMTP_USER?.trim();
  const smtpPass = env.SMTP_PASS?.trim();

  if (smtpHost && smtpUser && smtpPass) {
    const parsedPort = Number(env.SMTP_PORT || "465");
    const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 465;
    const secure =
      env.SMTP_SECURE !== undefined
        ? env.SMTP_SECURE.toLowerCase() === "true"
        : port === 465;

    return {
      provider: "smtp",
      host: smtpHost,
      port,
      secure,
      user: smtpUser,
      pass: smtpPass,
      from: env.SMTP_FROM?.trim() || `Stack2Heap <${smtpUser}>`,
    };
  }

  return null;
}

export async function sendOtpViaSmtp(params: {
  to: string;
  otp: string;
  expiresInSec: number;
  config?: SmtpOtpConfig | null;
}): Promise<{ ok: true; provider: "gmail" | "smtp" } | { ok: false; error: string }> {
  const config = params.config ?? getSmtpConfig();
  if (!config) {
    return { ok: false, error: "SMTP is not configured." };
  }

  const minutes = Math.max(1, Math.round(params.expiresInSec / 60));

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });

    await transporter.sendMail({
      from: config.from,
      to: params.to,
      subject: `${params.otp} is your Stack2Heap login OTP`,
      text: `Your Stack2Heap verification code is ${params.otp}. It expires in ${minutes} minutes.`,
      html: `<div style="font-family:Inter,Arial,sans-serif;padding:28px;background:#090d16;color:#f1f5f9;border-radius:14px;border:1px solid #1e293b;max-width:480px;margin:0 auto;">
        <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#22d3ee;font-weight:700;">Stack2Heap DSA Arena</p>
        <h2 style="margin:0 0 12px;font-size:20px;color:#ffffff;">Your Gmail Verification Code</h2>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#cbd5e1;">Use this 6-digit one-time password to sign in and sync your streak, solved problems, and badges:</p>
        <div style="font-size:34px;font-weight:800;letter-spacing:10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#ffffff;background:#111827;border:1px solid #334155;padding:16px 24px;border-radius:10px;text-align:center;">${params.otp}</div>
        <p style="margin:20px 0 0;font-size:12px;color:#94a3b8;">This code expires in ${minutes} minutes. If you didn&apos;t request this, you can safely ignore this email.</p>
      </div>`,
    });

    return { ok: true, provider: config.provider };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send SMTP email.";
    return { ok: false, error: message };
  }
}
