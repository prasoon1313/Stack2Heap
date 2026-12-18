import * as React from "react";
import { slugifyHeading } from "../loader";
import { Callout } from "./Callout";
import { CodeTabs } from "./CodeTabs";
import { ComplexityTable } from "./ComplexityTable";
import { MdxVisualizer } from "./MdxVisualizer";

function getTextContent(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getTextContent).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getTextContent(node.props.children);
  }
  return "";
}

export const mdxComponents = {
  Visualizer: MdxVisualizer,
  Callout,
  ComplexityTable,
  CodeTabs,
  h2: ({ children }: { children?: React.ReactNode }) => {
    const id = slugifyHeading(getTextContent(children));
    return (
      <h2
        id={id}
        className="mt-10 mb-3 scroll-mt-24 text-2xl font-bold tracking-tight text-foreground"
      >
        {children}
      </h2>
    );
  },
  h3: ({ children }: { children?: React.ReactNode }) => {
    const id = slugifyHeading(getTextContent(children));
    return (
      <h3
        id={id}
        className="mt-7 mb-2 scroll-mt-24 text-lg font-semibold text-foreground"
      >
        {children}
      </h3>
    );
  },
  p: ({ children }: { children?: React.ReactNode }) => (
    <p className="my-4 text-base leading-7 text-muted-foreground">{children}</p>
  ),
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="my-4 list-disc space-y-2 pl-6 text-base text-muted-foreground">
      {children}
    </ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="my-4 list-decimal space-y-2 pl-6 text-base text-muted-foreground">
      {children}
    </ol>
  ),
  li: ({ children }: { children?: React.ReactNode }) => (
    <li className="leading-7">{children}</li>
  ),
  strong: ({ children }: { children?: React.ReactNode }) => (
    <strong className="font-semibold text-foreground">{children}</strong>
  ),
  code: ({ children }: { children?: React.ReactNode }) => (
    <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[13px] text-violet-500 dark:text-cyan-300">
      {children}
    </code>
  ),
};
