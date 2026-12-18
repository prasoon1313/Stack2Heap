import type { Metadata } from "next";
import { Scene3Doors } from "@/features/story/Scene3Doors";

export const metadata: Metadata = {
  title: "Why DSA? — Interactive Short Film (Scene 3 Preview)",
  description:
    "Interactive GSAP + Canvas film experience: feel why 1,000 sorted doors shatter exponentially into binary search.",
};

export default function IntroFilmPage() {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#040711]">
      <Scene3Doors skipHref="/problems/classic-binary-search" />
    </div>
  );
}
