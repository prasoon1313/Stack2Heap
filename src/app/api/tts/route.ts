import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import os from "node:os";
import { access, mkdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";

const execFileAsync = promisify(execFile);

const CACHE_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "s2h-tts-cache")
  : path.join(process.cwd(), ".cache", "tts");

interface NeuralVoiceConfig {
  edgeVoice: string;
  rate: string;
  macFallback: "Tara" | "Aman" | "Rishi";
}

const VOICE_MAP: Record<string, NeuralVoiceConfig> = {
  NeerjaExpressive: {
    edgeVoice: "en-IN-NeerjaExpressiveNeural",
    rate: "-4%",
    macFallback: "Tara",
  },
  PrabhatNeural: {
    edgeVoice: "en-IN-PrabhatNeural",
    rate: "-3%",
    macFallback: "Aman",
  },
  NeerjaCalm: {
    edgeVoice: "en-IN-NeerjaNeural",
    rate: "-5%",
    macFallback: "Tara",
  },
  // Backwards-compatible aliases
  Tara: {
    edgeVoice: "en-IN-NeerjaExpressiveNeural",
    rate: "-4%",
    macFallback: "Tara",
  },
  Aman: {
    edgeVoice: "en-IN-PrabhatNeural",
    rate: "-3%",
    macFallback: "Aman",
  },
  Rishi: {
    edgeVoice: "en-IN-PrabhatNeural",
    rate: "-4%",
    macFallback: "Rishi",
  },
};

function normalizeSpeechText(raw: string): string {
  return raw
    .replace(/O\(1\)/g, "order of 1")
    .replace(/O\(n²\)/g, "order of n squared")
    .replace(/O\(n\^2\)/g, "order of n squared")
    .replace(/O\(n log n\)/gi, "order of n log n")
    .replace(/O\(log n\)/gi, "order of log n")
    .replace(/O\(V \+ E\)/g, "order of V plus E")
    .replace(/O\(m\s*[*·]\s*n\)/g, "order of m times n")
    .replace(/O\(2\^n\)/g, "order of 2 to the power n")
    .replace(/O\(n\)/g, "order of n")
    .replace(/O\(k\)/g, "order of k")
    .replace(/O\(h\)/g, "order of h")
    .replace(/([a-zA-Z_]+)->next/g, "$1's next")
    .replace(/([a-zA-Z_]+)->data/g, "$1's data")
    .replace(/([a-zA-Z_]+)->left/g, "$1's left")
    .replace(/([a-zA-Z_]+)->right/g, "$1's right")
    .replace(/([a-zA-Z_]+)->prev/g, "$1's previous")
    .replace(/->/g, " points to ")
    .replace(/!=/g, " is not equal to ")
    .replace(/==/g, " equals ")
    .replace(/<=/g, " is less than or equal to ")
    .replace(/>=/g, " is greater than or equal to ")
    .replace(/\bnums\[([a-zA-Z0-9+-]+)\]/g, "nums at $1")
    .replace(/\barr\[([a-zA-Z0-9+-]+)\]/g, "array at $1")
    .replace(/\bdp\[([^\]]+)\]\[([^\]]+)\]/g, "D P of $1 and $2")
    .replace(/\bdp\[([^\]]+)\]/g, "D P of $1")
    .replace(/\bmalloc\b/gi, "em-alloc")
    .replace(/\bprintf\b/gi, "print-f")
    .replace(/\bNULL\b/g, "null")
    .replace(/—/g, ", ")
    .replace(/[•|]/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

async function synthesizeAudio(
  text: string,
  voiceKey: string
): Promise<{ data: Buffer; contentType: string }> {
  await mkdir(CACHE_DIR, { recursive: true });

  const cfg = VOICE_MAP[voiceKey] ?? VOICE_MAP.NeerjaExpressive;
  const spoken = normalizeSpeechText(text).slice(0, 1800);
  const hash = createHash("sha256")
    .update(`v2:${cfg.edgeVoice}:${cfg.rate}:${spoken}`)
    .digest("hex")
    .slice(0, 24);

  const mp3Path = path.join(CACHE_DIR, `${hash}.mp3`);

  try {
    await access(mp3Path);
    return { data: await readFile(mp3Path), contentType: "audio/mpeg" };
  } catch {
    // Cache miss — try Edge Neural TTS first
  }

  try {
    await execFileAsync(
      "edge-tts",
      [
        "--voice",
        cfg.edgeVoice,
        "--rate",
        cfg.rate,
        "--text",
        spoken,
        "--write-media",
        mp3Path,
      ],
      { timeout: 15000 }
    );
    return { data: await readFile(mp3Path), contentType: "audio/mpeg" };
  } catch {
    await unlink(mp3Path).catch(() => {});
  }

  // Offline macOS fallback if edge-tts is unreachable
  const m4aPath = path.join(CACHE_DIR, `${hash}.m4a`);
  try {
    await access(m4aPath);
    return { data: await readFile(m4aPath), contentType: "audio/mp4" };
  } catch {
    // Generate m4a fallback
  }

  const tmpAiff = path.join(CACHE_DIR, `${hash}.tmp.aiff`);
  try {
    await execFileAsync(
      "say",
      ["-v", cfg.macFallback, "-r", "164", "-o", tmpAiff, "--", spoken],
      { timeout: 15000 }
    );
    await execFileAsync(
      "afconvert",
      ["-f", "m4af", "-d", "aac", tmpAiff, m4aPath],
      { timeout: 15000 }
    );
    return { data: await readFile(m4aPath), contentType: "audio/mp4" };
  } finally {
    await unlink(tmpAiff).catch(() => {});
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { text?: string; voice?: string };
    const text = (body.text ?? "").trim();
    const voice = body.voice && body.voice in VOICE_MAP
      ? body.voice
      : "NeerjaExpressive";

    if (!text) {
      return NextResponse.json({ error: "Missing text" }, { status: 400 });
    }

    const { data, contentType } = await synthesizeAudio(text, voice);
    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Speech synthesis unavailable";
    return NextResponse.json(
      { error: message, fallback: "speechSynthesis" },
      { status: 501 }
    );
  }
}
