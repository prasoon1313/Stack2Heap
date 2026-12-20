import { describe, expect, it, vi } from "vitest";
import nodemailer from "nodemailer";
import { getSmtpConfig, sendOtpViaSmtp } from "@/lib/auth/mailOtp";

describe("Gmail & SMTP OTP Delivery Helper", () => {
  it("resolves Gmail SMTP config and strips spaces from 16-char Google App Password", () => {
    const cfg = getSmtpConfig({
      GMAIL_USER: "  prasoon@gmail.com ",
      GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop",
    });

    expect(cfg).toEqual({
      provider: "gmail",
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      user: "prasoon@gmail.com",
      pass: "abcdefghijklmnop",
      from: "Stack2Heap <prasoon@gmail.com>",
    });
  });

  it("falls back to generic SMTP config when Gmail env vars are absent", () => {
    const cfg = getSmtpConfig({
      SMTP_HOST: "smtp.mailprovider.dev",
      SMTP_PORT: "587",
      SMTP_USER: "mailer@stack2heap.dev",
      SMTP_PASS: "secret-pass",
    });

    expect(cfg).toEqual({
      provider: "smtp",
      host: "smtp.mailprovider.dev",
      port: 587,
      secure: false,
      user: "mailer@stack2heap.dev",
      pass: "secret-pass",
      from: "Stack2Heap <mailer@stack2heap.dev>",
    });
  });

  it("returns null when no SMTP provider env vars are configured", () => {
    expect(getSmtpConfig({})).toBeNull();
  });

  it("sends OTP email via nodemailer when configured", async () => {
    const sendMailMock = vi.fn().mockResolvedValue({ messageId: "msg_123" });
    const spy = vi
      .spyOn(nodemailer, "createTransport")
      .mockReturnValue({ sendMail: sendMailMock } as unknown as ReturnType<
        typeof nodemailer.createTransport
      >);

    const result = await sendOtpViaSmtp({
      to: "student@gmail.com",
      otp: "482913",
      expiresInSec: 300,
      config: {
        provider: "gmail",
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        user: "sender@gmail.com",
        pass: "abcdefghijklmnop",
        from: "Stack2Heap <sender@gmail.com>",
      },
    });

    expect(result).toEqual({ ok: true, provider: "gmail" });
    expect(spy).toHaveBeenCalledWith({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: "sender@gmail.com",
        pass: "abcdefghijklmnop",
      },
    });
    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const mailArgs = sendMailMock.mock.calls[0]?.[0];
    expect(mailArgs.to).toBe("student@gmail.com");
    expect(mailArgs.subject).toContain("482913");
    expect(mailArgs.html).toContain("482913");

    spy.mockRestore();
  });
});
