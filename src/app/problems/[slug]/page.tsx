import type { Metadata } from "next";
import { getAllProblems, getProblemBySlug } from "@/features/problems/loader";
import { ProblemWorkspace } from "@/features/problems/components/ProblemWorkspace";
import { CustomProblemFallback } from "@/features/problems/components/CustomProblemFallback";

interface ProblemPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getAllProblems().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: ProblemPageProps): Promise<Metadata> {
  const { slug } = await params;
  const problem = getProblemBySlug(slug);
  if (!problem) return { title: "Problem Workspace" };
  return {
    title: `${problem.title} (${problem.difficulty})`,
    description: problem.description,
  };
}

export default async function ProblemSlugPage({ params }: ProblemPageProps) {
  const { slug } = await params;
  const problem = getProblemBySlug(slug);
  if (!problem) {
    return <CustomProblemFallback slug={slug} />;
  }

  return <ProblemWorkspace problem={problem} />;
}
