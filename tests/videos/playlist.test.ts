import { describe, expect, it } from "vitest";
import {
  DSA_VIDEO_PLAYLIST,
  getVideoEpisodeBySlug,
} from "@/features/videos/episodes";

describe("Chronological DSA Video Playlist", () => {
  it("contains 16 ordered company-round episodes from Arrays to 2D DP", () => {
    expect(DSA_VIDEO_PLAYLIST).toHaveLength(16);
    expect(DSA_VIDEO_PLAYLIST.map((ep) => ep.order)).toEqual(
      Array.from({ length: 16 }, (_, i) => i + 1)
    );
  });

  it("ensures every episode runs 5+ minutes (>= 300s), includes pseudocode, and resolves by slug", () => {
    for (const ep of DSA_VIDEO_PLAYLIST) {
      expect(getVideoEpisodeBySlug(ep.slug)?.title).toBe(ep.title);
      expect(ep.moduleGroup).toBeTruthy();
      expect(ep.scenes.length).toBeGreaterThanOrEqual(8);

      const hasConcept = ep.scenes.some((s) => s.visual?.kind === "concept");
      expect(hasConcept).toBe(true);

      const totalMs = ep.scenes.reduce((sum, s) => sum + s.durationMs, 0);
      expect(totalMs).toBeGreaterThanOrEqual(300_000);

      const stageScenesWithPseudo = ep.scenes.filter(
        (s) => s.kind === "stage" && (s.pseudocode?.lines.length ?? 0) >= 3
      );
      expect(stageScenesWithPseudo.length).toBeGreaterThanOrEqual(4);

      for (const scene of ep.scenes) {
        expect(scene.narration.trim().length).toBeGreaterThan(15);
        expect(scene.durationMs).toBeGreaterThanOrEqual(1500);
      }
    }
  });
});
