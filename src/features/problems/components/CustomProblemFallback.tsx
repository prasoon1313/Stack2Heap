"use client";

import Link from "next/link";
import { useSettingsStore } from "@/lib/stores/settingsStore";
import { ProblemWorkspace } from "./ProblemWorkspace";
import { Button } from "@/components/ui/button";

export function CustomProblemFallback({ slug }: { slug: string }) {
  const customProblems = useSettingsStore((s) => s.customProblems);
  const found = customProblems.find((p) => p.slug === slug);

  if (!found) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Problem Not Found</h1>
        <p className="text-sm text-muted-foreground">
          This problem does not exist in the catalog or local custom list.
        </p>
        <Link href="/problems">
          <Button>Back to Problems</Button>
        </Link>
      </div>
    );
  }

  return <ProblemWorkspace problem={found} isCustom />;
}
