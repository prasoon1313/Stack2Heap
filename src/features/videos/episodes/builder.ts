import type { VideoScene, VideoVisualState } from "../types";

export function formatDurationMs(totalMs: number): string {
  const totalSec = Math.round(totalMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function computeEpisodeDurationLabel(scenes: VideoScene[]): string {
  const sum = scenes.reduce((acc, s) => acc + s.durationMs, 0);
  return formatDurationMs(sum);
}

/**
 * Generates an expanded Log2Base2-style chronological 5+ minute episode:
 * 1. White Intro Card -> 2. Visual Concept Anatomy -> 3. Pseudocode Blueprint ->
 * 4. Step-by-Step Live Trace (with blue wipe transitions & progressive Output) ->
 * 5. Edge Cases -> 6. Complexity & Key Interview Takeaway.
 */
export function buildDeepEpisodeScenes(config: {
  prefix: string;
  order: number;
  title: string;
  subtitle: string;
  intuitionNarration: string;
  conceptVisual?: Extract<VideoVisualState, { kind: "concept" }>;
  pseudocodeLines: string[];
  codeLines: string[];
  visualSteps: {
    chapter: string;
    actTitle?: { kicker: string; heading: string; subheading?: string };
    pseudoHighlight: number[];
    codeHighlight: number[];
    checkBadge?: { line: number; status: "pass" | "fail" };
    narration: string;
    visual: NonNullable<VideoScene["visual"]>;
    output?: string[];
    complexityBadge?: string;
  }[];
  edgeCaseNarration: string;
  complexityNarration: string;
  complexityBadge: string;
  interviewTakeaway: string;
}): VideoScene[] {
  const defaultConcept: Extract<VideoVisualState, { kind: "concept" }> =
    config.conceptVisual ?? {
      kind: "concept",
      topicTag: config.title,
      centerTitle: "Core Building Block in Memory",
      blocks: [
        { label: "Input / State", sub: "Structured Data", active: true },
        { label: "Invariant Rule", sub: config.complexityBadge },
      ],
      callout: {
        targetLabel: "Why Learn This Pattern",
        pills: config.subtitle.split(/[,&•]/).slice(0, 3).map((s) => s.trim()),
        summaryBadge: `Ep ${String(config.order).padStart(2, "0")}`,
      },
      caption: config.subtitle,
    };

  const scenes: VideoScene[] = [
    {
      id: `${config.prefix}-intro`,
      kind: "title-card",
      durationMs: 14000,
      chapterLabel: "1. Welcome & Overview",
      narration: `Hi friends! Welcome to Episode ${config.order} on ${config.title}. In this step-by-step visual class, we will build the core intuition first, walk through clean pseudocode, trace memory and variables line by line, and wrap up with edge cases and Big-O complexity.`,
      complexityBadge: config.complexityBadge,
      titleCard: {
        kicker: "DATA STRUCTURES & ALGORITHMS",
        heading: config.title,
        subheading: config.subtitle,
        theme: "white-intro",
      },
    },
    {
      id: `${config.prefix}-concept`,
      kind: "stage",
      durationMs: 32000,
      chapterLabel: "2. Visual Concept",
      narration: config.intuitionNarration,
      complexityBadge: "Core Intuition",
      pseudocode: { lines: config.pseudocodeLines, highlightLines: [1] },
      visual: defaultConcept,
    },
    {
      id: `${config.prefix}-pseudocode-overview`,
      kind: "stage",
      durationMs: 38000,
      chapterLabel: "3. Pseudocode Blueprint",
      narration: `Now friends, before writing any language syntax, let us read the pseudocode blueprint carefully. Look at each line: first we initialize our pointers or state, next we enforce the loop invariant, and finally we handle clean termination.`,
      complexityBadge: "Pseudocode First",
      pseudocode: {
        lines: config.pseudocodeLines,
        highlightLines: config.pseudocodeLines.map((_, idx) => idx + 1),
      },
      code: { lines: config.codeLines, highlightLines: [] },
      visual: config.visualSteps[0].visual,
    },
  ];

  for (let i = 0; i < config.visualSteps.length; i++) {
    const step = config.visualSteps[i];
    if (step.actTitle) {
      scenes.push({
        id: `${config.prefix}-act-${i}`,
        kind: "title-card",
        durationMs: 13000,
        chapterLabel: step.actTitle.heading,
        narration: `Now let us move to the next step: ${step.actTitle.heading}. Watch the highlighted line and memory diagram closely as we trace it together.`,
        titleCard: {
          ...step.actTitle,
          theme: "blue-wipe",
        },
      });
    }

    scenes.push({
      id: `${config.prefix}-step-${i}`,
      kind: "stage",
      durationMs: 39000,
      chapterLabel: step.chapter,
      narration: step.narration,
      complexityBadge: step.complexityBadge,
      pseudocode: {
        lines: config.pseudocodeLines,
        highlightLines: step.pseudoHighlight,
      },
      code: {
        lines: config.codeLines,
        highlightLines: step.codeHighlight,
        checkBadge: step.checkBadge,
      },
      visual: step.visual,
      output: step.output,
    });
  }

  const lastStep = config.visualSteps[config.visualSteps.length - 1];

  scenes.push(
    {
      id: `${config.prefix}-variant`,
      kind: "stage",
      durationMs: 36000,
      chapterLabel: "Interview Variant",
      narration: `Now friends, in company interviews, once you explain this core logic, the interviewer will ask about follow-up variations and optimizations. Remember: ${config.interviewTakeaway}`,
      complexityBadge: "Company Follow-Up",
      pseudocode: {
        lines: config.pseudocodeLines,
        highlightLines: config.pseudocodeLines.map((_, i) => i + 1),
      },
      code: {
        lines: config.codeLines,
        highlightLines: config.codeLines.map((_, i) => i + 1),
      },
      visual: lastStep.visual,
      output: lastStep.output,
    },
    {
      id: `${config.prefix}-edge-cases`,
      kind: "title-card",
      durationMs: 12000,
      chapterLabel: "Edge Cases",
      narration:
        "Now friends, let us double check the important edge cases and boundary conditions that interviewers always test.",
      titleCard: {
        kicker: "INTERVIEW CHECKLIST",
        heading: "Edge Cases & Boundary Guards",
        subheading: "Empty inputs, single-element cases & pointer safety",
        theme: "blue-wipe",
      },
    },
    {
      id: `${config.prefix}-edge-stage`,
      kind: "stage",
      durationMs: 32000,
      chapterLabel: "Boundary Analysis",
      narration: config.edgeCaseNarration,
      complexityBadge: "Boundary Safe",
      pseudocode: {
        lines: config.pseudocodeLines,
        highlightLines: [1, 2],
      },
      code: {
        lines: config.codeLines,
        highlightLines: [1, 2],
        checkBadge: { line: 2, status: "pass" },
      },
      visual: lastStep.visual,
      output: lastStep.output,
    },
    {
      id: `${config.prefix}-complexity`,
      kind: "stage",
      durationMs: 34000,
      chapterLabel: "Time & Space Complexity",
      narration: `Finally friends, let us analyze Time and Space complexity. ${config.complexityNarration}`,
      complexityBadge: config.complexityBadge,
      pseudocode: {
        lines: config.pseudocodeLines,
        highlightLines: config.pseudocodeLines.map((_, i) => i + 1),
      },
      code: {
        lines: config.codeLines,
        highlightLines: [config.codeLines.length],
      },
      visual: lastStep.visual,
      output: [config.complexityBadge, ...(lastStep.output ?? [])],
    },
    {
      id: `${config.prefix}-takeaway`,
      kind: "title-card",
      durationMs: 18000,
      chapterLabel: "Summary & Next",
      narration: `So that is all for ${config.title}, friends! Remember this key takeaway: ${config.interviewTakeaway} Thank you for watching, and try the interactive playground next.`,
      titleCard: {
        kicker: `EPISODE ${String(config.order).padStart(2, "0")} COMPLETE`,
        heading: config.complexityBadge,
        subheading: config.interviewTakeaway,
        theme: "dark-summary",
      },
    }
  );

  return scenes;
}
