"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SupportedLanguage } from "@/features/problems/types";

interface IdePreferences {
  fontSize: number;
  wordWrap: boolean;
}

interface IdeState {
  preferences: IdePreferences;
  problemDrafts: Record<string, string>;
  scratchLanguage: SupportedLanguage;
  scratchCodeByLang: Partial<Record<SupportedLanguage, string>>;
  scratchStdin: string;
  updatePreferences: (patch: Partial<IdePreferences>) => void;
  saveProblemDraft: (
    problemSlug: string,
    language: SupportedLanguage,
    code: string
  ) => void;
  clearProblemDraft: (problemSlug: string, language: SupportedLanguage) => void;
  setScratchLanguage: (language: SupportedLanguage) => void;
  saveScratchCode: (language: SupportedLanguage, code: string) => void;
  setScratchStdin: (stdin: string) => void;
}

export const useIdeStore = create<IdeState>()(
  persist(
    (set) => ({
      preferences: {
        fontSize: 13,
        wordWrap: false,
      },
      problemDrafts: {},
      scratchLanguage: "python",
      scratchCodeByLang: {},
      scratchStdin: "",

      updatePreferences: (patch) =>
        set((state) => ({
          preferences: { ...state.preferences, ...patch },
        })),

      saveProblemDraft: (problemSlug, language, code) =>
        set((state) => ({
          problemDrafts: {
            ...state.problemDrafts,
            [`${problemSlug}:${language}`]: code,
          },
        })),

      clearProblemDraft: (problemSlug, language) =>
        set((state) => {
          const next = { ...state.problemDrafts };
          delete next[`${problemSlug}:${language}`];
          return { problemDrafts: next };
        }),

      setScratchLanguage: (language) => set({ scratchLanguage: language }),

      saveScratchCode: (language, code) =>
        set((state) => ({
          scratchCodeByLang: {
            ...state.scratchCodeByLang,
            [language]: code,
          },
        })),

      setScratchStdin: (stdin) => set({ scratchStdin: stdin }),
    }),
    {
      name: "stack2heap-ide-v1",
    }
  )
);
