import type { ElementState, RawStep } from "./types";

export interface InteractiveOperationSpec {
  id: string;
  label: string;
  needsValue?: boolean;
  valuePlaceholder?: string;
  needsIndex?: boolean;
  indexPlaceholder?: string;
  needsSecondValue?: boolean;
  secondPlaceholder?: string;
}

export interface OperationPayload {
  value?: string;
  index?: number;
  secondValue?: string;
  mode?: string;
  presetId?: string;
}

export interface InteractiveVisualizerDefinition<TContext = unknown> {
  slug: string;
  title: string;
  phase: "B" | "C" | "D" | "E";
  category: string;
  description: string;
  pseudocode: string[];
  timeComplexity: {
    best: string;
    average: string;
    worst: string;
  };
  spaceComplexity: string;
  whenToUse: string[];
  relatedLesson?: { slug: string; title: string };
  relatedProblems?: { slug: string; title: string }[];
  legendStates: ElementState[];
  modes?: { id: string; label: string }[];
  presets?: { id: string; label: string }[];
  operations: InteractiveOperationSpec[];
  createInitialContext: () => TContext;
  executeOperation: (
    ctx: TContext,
    opId: string,
    payload: OperationPayload
  ) => { nextContext: TContext; steps: RawStep[] };
}
