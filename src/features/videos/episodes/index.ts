import type { VideoEpisode } from "../types";
import { EPISODES_01_04 } from "./ep01_04";
import { EPISODES_05_08 } from "./ep05_08";
import { EPISODES_09_12 } from "./ep09_12";
import { EPISODES_13_16 } from "./ep13_16";

export const DSA_VIDEO_PLAYLIST: VideoEpisode[] = [
  ...EPISODES_01_04,
  ...EPISODES_05_08,
  ...EPISODES_09_12,
  ...EPISODES_13_16,
].sort((a, b) => a.order - b.order);

export function getVideoEpisodeBySlug(slug: string): VideoEpisode | null {
  return DSA_VIDEO_PLAYLIST.find((ep) => ep.slug === slug) ?? null;
}
