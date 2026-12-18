import { describe, expect, it } from "vitest";
import { getAllProblems, getRoadmapNodes } from "@/features/problems/loader";
import {
  getStarterCodeForLanguage,
  SUPPORTED_LANGUAGES,
} from "@/features/problems/languages";

describe("Expanded Problems & 16-Language Support", () => {
  it("loads 300 schema-validated problems covering all 30 Striver/LeetCode topics", () => {
    const problems = getAllProblems();
    const topics = getRoadmapNodes();

    expect(topics.length).toBe(30);
    expect(problems.length).toBe(300);
    for (const topic of topics) {
      const count = problems.filter((p) => p.topics.includes(topic.id)).length;
      expect(count).toBeGreaterThanOrEqual(10);
    }
  });

  it("provides starter code in all 16 supported languages for every problem", () => {
    const problems = getAllProblems();
    expect(SUPPORTED_LANGUAGES).toHaveLength(16);

    for (const problem of problems) {
      for (const lang of SUPPORTED_LANGUAGES) {
        const code = getStarterCodeForLanguage(
          problem.starterCode,
          lang.id,
          problem.title
        );
        expect(code.trim().length).toBeGreaterThan(10);
      }
    }
  });
});
