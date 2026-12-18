import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getArrayAlgorithm,
  getInteractiveVisualizer,
} from "@/features/visualizer/algorithms/registry";
import { VisualizerWorkspace } from "@/features/visualizer/components/VisualizerWorkspace";
import { InteractiveVisualizerWorkspace } from "@/features/visualizer/components/InteractiveVisualizerWorkspace";

interface VisualizerPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: VisualizerPageProps): Promise<Metadata> {
  const { slug } = await params;
  const arr = getArrayAlgorithm(slug);
  const interactive = getInteractiveVisualizer(slug);
  const item = arr ?? interactive;
  if (!item) return { title: "Visualizer Not Found" };
  return {
    title: `${item.title} Visualizer`,
    description: item.description,
  };
}

export default async function VisualizerSlugPage({
  params,
}: VisualizerPageProps) {
  const { slug } = await params;
  if (getArrayAlgorithm(slug)) {
    return <VisualizerWorkspace key={slug} slug={slug} />;
  }
  if (getInteractiveVisualizer(slug)) {
    return <InteractiveVisualizerWorkspace key={slug} slug={slug} />;
  }
  notFound();
}
