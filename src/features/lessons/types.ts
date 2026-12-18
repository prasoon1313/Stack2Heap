export interface LessonQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface LessonMeta {
  slug: string;
  title: string;
  description: string;
  chapter: string;
  order: number;
  readingTimeMinutes: number;
  relatedVisualizer?: string;
  relatedProblems?: string[];
  quiz: LessonQuizQuestion[];
}

export interface LessonDocument extends LessonMeta {
  headings: LessonHeading[];
  content: string;
}
