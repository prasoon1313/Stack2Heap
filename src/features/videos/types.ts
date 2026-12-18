export interface VideoCodeBlock {
  lines: string[];
  highlightLines: number[];
  checkBadge?: {
    line: number;
    status: "pass" | "fail";
  };
}

export interface VideoPseudocodeBlock {
  lines: string[];
  highlightLines: number[];
}

export interface RamVariable {
  name: string;
  address: string;
  value: string;
  state?: "default" | "active" | "freed";
}

export interface RamHeapBlock {
  id: string;
  address: string;
  cells: {
    label?: string;
    value: string;
    state?: "default" | "active" | "null";
  }[];
}

export interface RamPointerArrow {
  from: string;
  to: string;
  color?: "cyan" | "violet";
}

export type VideoVisualState =
  | {
      kind: "ram";
      stack: RamVariable[];
      heap: RamHeapBlock[];
      arrows: RamPointerArrow[];
    }
  | {
      kind: "array";
      label?: string;
      items: {
        value: string | number;
        address?: string;
        state: "default" | "active" | "match" | "eliminated" | "sorted";
      }[];
      pointers?: Record<string, number>;
      formula?: string;
    }
  | {
      kind: "diagram";
      diagramTitle: string;
      nodes: {
        id: string;
        label: string;
        sublabel?: string;
        x: number;
        y: number;
        state: "default" | "active" | "done" | "dim";
      }[];
      edges: {
        from: string;
        to: string;
        label?: string;
        directed?: boolean;
        active?: boolean;
      }[];
      auxTitle?: string;
      auxItems?: { label: string; active?: boolean }[];
      nodeStyle?: "circle" | "linked-node";
    }
  | {
      kind: "concept";
      topicTag: string;
      centerTitle: string;
      blocks: {
        label: string;
        sub?: string;
        active?: boolean;
      }[];
      callout?: {
        targetLabel: string;
        pills: string[];
        summaryBadge?: string;
      };
      caption?: string;
    };

export interface VideoScene {
  id: string;
  kind: "title-card" | "stage";
  durationMs: number;
  chapterLabel: string;
  narration: string;
  complexityBadge?: string;
  titleCard?: {
    kicker: string;
    heading: string;
    subheading?: string;
    theme?: "white-intro" | "blue-wipe" | "dark-summary";
  };
  pseudocode?: VideoPseudocodeBlock;
  code?: VideoCodeBlock;
  visual?: VideoVisualState;
  output?: string[];
}

export interface VideoEpisode {
  order: number;
  slug: string;
  moduleGroup?: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  topicId: string;
  relatedVisualizer: string;
  scenes: VideoScene[];
}
