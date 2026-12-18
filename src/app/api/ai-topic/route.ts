import { NextResponse } from "next/server";
import { z } from "zod";

const AiTopicRequestSchema = z.object({
  topicTitle: z.string().min(1),
  topicDescription: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = AiTopicRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const { topicTitle, topicDescription } = parsed.data;
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (!geminiKey && !openaiKey) {
      return NextResponse.json(
        {
          error:
            "No AI API key configured in .env.local (GEMINI_API_KEY or OPENAI_API_KEY). You can still paste or write your own AI-generated explanation directly in Part 1.",
          configMissing: true,
        },
        { status: 503 }
      );
    }

    const prompt = `Explain the DSA topic "${topicTitle}" (${topicDescription ?? ""}) clearly for a learner. Return JSON only with keys: summary (string), keyPatterns (string[] of 3 items), commonPitfalls (string[] of 2 items), aiNotesMarkdown (concise explanation string).`;

    if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );
      if (!res.ok) throw new Error(`Gemini API status ${res.status}`);
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
      return NextResponse.json(JSON.parse(text));
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API status ${res.status}`);
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content ?? "{}";
    return NextResponse.json(JSON.parse(content));
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate topic guide.",
      },
      { status: 500 }
    );
  }
}
