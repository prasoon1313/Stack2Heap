import { NextResponse } from "next/server";
import { getRuntimeCapabilities } from "@/lib/runner/executeEngine";

export async function GET() {
  const capabilities = await getRuntimeCapabilities();
  return NextResponse.json({
    ...capabilities,
    providers: {
      local: capabilities.runtimes.some((r) => r.localAvailable),
      browserJs: true,
      piston: capabilities.pistonConfigured,
      judge0: capabilities.judge0Configured,
    },
  });
}
