"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReplayArcadeButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={() =>
        window.dispatchEvent(new CustomEvent("s2h:open-welcome-arcade"))
      }
    >
      <Sparkles className="h-4 w-4 text-cyan-400" />
      Replay Opening
    </Button>
  );
}
