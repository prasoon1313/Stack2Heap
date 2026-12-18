"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Play } from "lucide-react";
import { cn } from "@/lib/utils";

interface CodeTabsProps {
  c?: string;
  cpp?: string;
  java?: string;
  python?: string;
  javascript?: string;
}

const LANG_LABELS: { key: keyof CodeTabsProps; label: string }[] = [
  { key: "c", label: "C" },
  { key: "cpp", label: "C++" },
  { key: "java", label: "Java" },
  { key: "python", label: "Python" },
  { key: "javascript", label: "JavaScript" },
];

export function CodeTabs(props: CodeTabsProps) {
  const router = useRouter();
  const available = LANG_LABELS.filter((l) => Boolean(props[l.key]));
  const [active, setActive] = React.useState<keyof CodeTabsProps>(
    available[0]?.key ?? "c"
  );
  const [copied, setCopied] = React.useState(false);

  const code = props[active] ?? "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const handleRunInIde = () => {
    try {
      window.localStorage.setItem(
        "s2h:ide-handoff",
        JSON.stringify({ language: active, code, stdin: "" })
      );
    } catch {
      // Ignore storage errors
    }
    router.push("/playground");
  };

  return (
    <div className="my-6 overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2">
        <div className="flex flex-wrap gap-1" role="tablist">
          {available.map((lang) => (
            <button
              key={lang.key}
              type="button"
              role="tab"
              aria-selected={active === lang.key}
              onClick={() => setActive(lang.key)}
              className={cn(
                "rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition-colors",
                active === lang.key
                  ? "bg-violet-500/20 text-violet-400 ring-1 ring-violet-500/40"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {lang.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRunInIde}
            className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-300 transition-colors hover:bg-cyan-500/20 cursor-pointer"
          >
            <Play className="h-3 w-3" />
            Run in IDE
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Copy code snippet"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="overflow-x-auto bg-slate-950/90 p-4 font-mono text-xs leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}
