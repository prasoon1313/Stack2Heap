import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionHeader } from "@/components/shared/SectionHeader";
import {
  DSA_VIDEO_PLAYLIST,
  getVideoEpisodeBySlug,
} from "@/features/videos/episodes";
import { VideoPlayerShell } from "@/features/videos/components/VideoPlayerShell";

interface VideoEpisodePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return DSA_VIDEO_PLAYLIST.map((ep) => ({ slug: ep.slug }));
}

export async function generateMetadata({
  params,
}: VideoEpisodePageProps): Promise<Metadata> {
  const { slug } = await params;
  const ep = getVideoEpisodeBySlug(slug);
  if (!ep) return { title: "Episode Not Found" };
  return {
    title: `Ep ${ep.order}: ${ep.title} — Video Course`,
    description: ep.subtitle,
  };
}

export default async function VideoSlugPage({ params }: VideoEpisodePageProps) {
  const { slug } = await params;
  const episode = getVideoEpisodeBySlug(slug);
  if (!episode) notFound();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <SectionHeader
        badge={`Episode ${String(episode.order).padStart(2, "0")} of ${DSA_VIDEO_PLAYLIST.length}`}
        title={episode.title}
        description={episode.subtitle}
      />

      <VideoPlayerShell
        key={episode.slug}
        episode={episode}
        playlist={DSA_VIDEO_PLAYLIST}
      />
    </div>
  );
}
