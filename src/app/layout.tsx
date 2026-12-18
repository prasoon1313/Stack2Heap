import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getAllProblems } from "@/features/problems/loader";
import type { SearchEntry } from "@/lib/catalog";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://stack2heap.dev"
  ),
  title: {
    default: "Stack2Heap — Visual DSA, Memory & Interview Roadmap",
    template: "%s | Stack2Heap",
  },
  description:
    "Learn Data Structures, Algorithms, and Stack vs Heap Memory through step-by-step interactive visualizations, MDX lessons, and a curated coding roadmap.",
  openGraph: {
    title: "Stack2Heap — Visual DSA, Memory & Interview Roadmap",
    description:
      "Interactive algorithm visualizers, C Stack vs Heap memory lab, MDX lessons, and pattern-based practice roadmap.",
    type: "website",
    siteName: "Stack2Heap",
  },
  twitter: {
    card: "summary_large_image",
    title: "Stack2Heap — Visual DSA, Memory & Interview Roadmap",
    description:
      "Learn Data Structures, Algorithms, and Memory step by step.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const problemSearchItems: SearchEntry[] = getAllProblems().map((p) => ({
    kind: "problem",
    slug: p.slug,
    title: p.title,
    subtitle: `${p.difficulty} • ${p.pattern}`,
    href: `/problems/${p.slug}`,
    tags: [p.difficulty.toLowerCase(), p.pattern.toLowerCase(), ...p.topics],
  }));

  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-violet-500/30">
        <Providers>
          <Navbar extraSearchItems={problemSearchItems} />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
