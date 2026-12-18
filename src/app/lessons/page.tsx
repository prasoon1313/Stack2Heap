import Link from "next/link";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAllLessons } from "@/features/lessons/loader";

export default function LessonsPage() {
  const lessons = getAllLessons();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeader
        badge="MDX Curriculum"
        title="Visual Data Structures & Memory Lessons"
        description="Read concise, visual-first explanations with embedded interactive algorithms, multi-language code tabs, and instant comprehension quizzes."
      />

      <div className="grid gap-5 md:grid-cols-2">
        {lessons.map((lesson) => (
          <Card
            key={lesson.slug}
            className="flex flex-col justify-between transition-all hover:border-violet-500/40"
          >
            <div>
              <CardHeader>
                <div className="mb-2 flex items-center justify-between">
                  <Badge variant="secondary">{lesson.chapter}</Badge>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {lesson.readingTimeMinutes} min read
                  </span>
                </div>
                <CardTitle>{lesson.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {lesson.description}
                </p>
              </CardContent>
            </div>

            <div className="border-t border-border/70 px-5 py-3">
              <Link
                href={`/lessons/${lesson.slug}`}
                className="inline-flex w-full items-center justify-between text-sm font-semibold text-violet-400 hover:text-cyan-400"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Read Lesson & Quiz ({lesson.quiz.length} MCQs)
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
