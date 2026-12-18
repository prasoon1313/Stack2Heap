import Link from "next/link";
import { ArrowRight, CheckCircle2, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";

interface CourseCardProps {
  title: string;
  description: string;
  category: string;
  badge: string;
  completedCount: number;
  totalCount: number;
  href: string;
  ctaLabel: string;
}

export function CourseCard({
  title,
  description,
  category,
  badge,
  completedCount,
  totalCount,
  href,
  ctaLabel,
}: CourseCardProps) {
  const done = totalCount > 0 && completedCount >= totalCount;
  return (
    <Card className="flex flex-col justify-between transition-all hover:border-violet-500/40">
      <div>
        <CardHeader>
          <div className="mb-2 flex items-center justify-between">
            <Badge variant="secondary">{category}</Badge>
            <Badge variant={done ? "success" : "cyan"}>
              {done && <CheckCircle2 className="h-3 w-3" />}
              {badge}
            </Badge>
          </div>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{description}</p>
          <ProgressBar
            value={completedCount}
            max={totalCount}
            label={`${completedCount}/${totalCount} completed`}
            showPercentage
          />
        </CardContent>
      </div>
      <div className="border-t border-border/70 px-5 py-3">
        <Link
          href={href}
          className="inline-flex w-full items-center justify-between text-sm font-semibold text-violet-400 hover:text-cyan-400"
        >
          <span className="flex items-center gap-1.5">
            <PlayCircle className="h-4 w-4" />
            {ctaLabel}
          </span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </Card>
  );
}
