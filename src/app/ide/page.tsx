import type { Metadata } from "next";
import { PlaygroundWorkspace } from "@/features/ide/PlaygroundWorkspace";

export const metadata: Metadata = {
  title: "Web IDE — Run C, C++, Python, JS, TS, Go & More | Stack2Heap",
  description:
    "Interactive Stack2Heap Web IDE with Monaco Editor, live standard input, instant compilation, and DSA presets.",
};

export default function WebIdePage() {
  return <PlaygroundWorkspace />;
}
