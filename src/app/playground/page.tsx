import type { Metadata } from "next";
import { PlaygroundWorkspace } from "@/features/ide/PlaygroundWorkspace";

export const metadata: Metadata = {
  title: "Web IDE & Sandbox | Stack2Heap",
  description:
    "Write, compile, and run Python, C, C++, JavaScript, TypeScript, Go, Ruby, and Swift code directly inside Stack2Heap.",
};

export default function PlaygroundPage() {
  return <PlaygroundWorkspace />;
}
