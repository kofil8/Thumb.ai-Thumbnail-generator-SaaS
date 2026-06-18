/* eslint-disable @next/next/no-img-element */
import { ImageIcon, Loader2 } from "lucide-react";

import { JobHistoryItem } from "@/components/job-history-item";
import { Skeleton } from "@/components/ui/skeleton";
import { sampleThumbnails } from "@/lib/product";
import type { Job } from "@/lib/types";

export function GenerationQueue({
  jobs,
  loading,
  onDelete,
}: {
  jobs: Job[];
  loading: boolean;
  onDelete: (jobId: string) => void;
}) {
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border bg-card p-4 shadow-panel">
          <div className="mb-4 flex items-center gap-3">
            <Loader2 className="size-5 animate-spin text-primary" />
            <p className="font-bold">Loading your studio history...</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Skeleton className="aspect-video" />
            <Skeleton className="aspect-video" />
            <Skeleton className="aspect-video" />
          </div>
        </div>
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="overflow-hidden rounded-lg border bg-card shadow-panel">
        <div className="dark-panel p-5 text-white">
          <div className="mb-4 flex size-11 items-center justify-center rounded-md bg-white/10">
            <ImageIcon className="size-5" />
          </div>
          <h2 className="text-2xl font-black">Your first thumbnail set starts here.</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/72">Use the brief builder to upload a face reference, choose 3 visual directions, and turn one credit into a review-ready set.</p>
        </div>
        <div className="grid gap-4 p-4 md:grid-cols-3">
          {sampleThumbnails.map((sample) => (
            <div key={sample.src} className="overflow-hidden rounded-lg border bg-card thumbnail-frame">
              <img src={sample.src} alt={`${sample.title} sample thumbnail`} className="aspect-video w-full object-cover" />
              <div className="p-3">
                <p className="text-sm font-black">{sample.title}</p>
                <p className="text-xs font-bold uppercase text-muted-foreground">{sample.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {jobs.map((job) => (
        <JobHistoryItem key={job.id} job={job} onDelete={onDelete} />
      ))}
    </div>
  );
}
