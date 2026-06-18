/* eslint-disable @next/next/no-img-element */
import { Calendar, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThumbnailResultCard } from "@/components/thumbnail-result-card";
import type { Job } from "@/lib/types";

function jobStatusVariant(status: string) {
  if (status === "completed") return "success";
  if (status === "failed") return "destructive";
  if (status === "processing" || status === "pending") return "warning";
  return "secondary";
}

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "Recent";
  }
}

export function JobHistoryItem({ job, onDelete }: { job: Job; onDelete: (jobId: string) => void }) {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-panel">
      <header className="flex flex-col gap-4 border-b p-4 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 gap-3">
          <img src={job.headshot_url} alt="Reference" className="size-14 shrink-0 rounded-md border object-cover" />
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant={jobStatusVariant(job.status)}>{job.status.charAt(0).toUpperCase() + job.status.slice(1)}</Badge>
              <span className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
                <Calendar className="size-3.5" />
                {formatDate(job.created_at)}
              </span>
            </div>
            <h3 className="line-clamp-2 text-lg font-black leading-6">{job.topic || job.prompt}</h3>
            {job.title_text && <p className="mt-1 text-sm font-bold text-primary">Title: {job.title_text}</p>}
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => onDelete(job.id)}>
          <Trash2 className="size-4" />
          Delete
        </Button>
      </header>
      <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
        {job.thumbnails.map((thumbnail) => (
          <ThumbnailResultCard key={thumbnail.id} thumbnail={thumbnail} />
        ))}
      </div>
    </section>
  );
}
