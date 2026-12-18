import { z } from "zod";
import { SupportedLanguageSchema } from "./languages";

export { SupportedLanguageSchema };
export type { SupportedLanguage } from "./languages";

export const DifficultySchema = z.enum(["Easy", "Medium", "Hard"]);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const ProblemExampleSchema = z.object({
  input: z.string(),
  output: z.string(),
  explanation: z.string().optional(),
});

export const ProblemTestCaseSchema = z.object({
  id: z.string(),
  input: z.string(),
  expectedOutput: z.string(),
  isSample: z.boolean(),
});

export const ProblemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  difficulty: DifficultySchema,
  topics: z.array(z.string()).min(1),
  pattern: z.string(),
  relatedVisualizer: z.string().optional(),
  sourceStyle: z.string().optional(),
  description: z.string(),
  constraints: z.array(z.string()),
  examples: z.array(ProblemExampleSchema).min(1),
  starterCode: z.record(z.string(), z.string()),
  testCases: z.array(ProblemTestCaseSchema).min(1),
  hints: z.array(z.string()),
  solution: z.object({
    approach: z.string(),
    timeComplexity: z.string(),
    spaceComplexity: z.string(),
    explanation: z.string(),
    code: z.record(z.string(), z.string()),
  }),
});

export type Problem = z.infer<typeof ProblemSchema>;
export type ProblemTestCase = z.infer<typeof ProblemTestCaseSchema>;

export const RoadmapNodeSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  prerequisites: z.array(z.string()),
  position: z.object({
    x: z.number(),
    y: z.number(),
  }),
});

export type RoadmapNode = z.infer<typeof RoadmapNodeSchema>;
