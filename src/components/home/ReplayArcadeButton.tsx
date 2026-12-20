"use client";

import { Gamepad2 } from "lucide-react";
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
      <Gamepad2 className="h-4 w-4 text-cyan-400" />
      Launch Intro Arcade
    </Button>
  );
}
