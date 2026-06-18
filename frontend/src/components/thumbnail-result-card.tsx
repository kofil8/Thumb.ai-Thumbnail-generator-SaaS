/* eslint-disable @next/next/no-img-element */
import { AlertCircle, CheckCircle2, Download, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Thumbnail } from "@/lib/types";

function statusVariant(status: string) {
  if (status === "uploaded" || status === "completed") return "success";
  if (status === "failed") return "destructive";
  if (status === "processing" || status === "generating" || status === "pending") return "warning";
  return "secondary";
}

function statusLabel(status: string) {
  if (status === "uploaded") return "Ready";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function ThumbnailResultCard({ thumbnail }: { thumbnail: Thumbnail }) {
  const ready = thumbnail.status === "uploaded" && thumbnail.url;

  return (
    <article className="overflow-hidden rounded-lg border bg-card shadow-panel">
      <div className="relative aspect-video overflow-hidden bg-ink">
        {ready ? (
          <img src={thumbnail.url} alt={thumbnail.style_display_name || thumbnail.style_name} className="h-full w-full object-cover" />
        ) : thumbnail.status === "failed" ? (
          <div className="flex h-full flex-col items-center justify-center p-4 text-center text-white">
            <AlertCircle className="mb-3 size-9 text-primary" />
            <p className="text-sm font-black uppercase">Generation failed</p>
            {thumbnail.error_message && <p className="mt-2 line-clamp-2 text-xs text-white/70">{thumbnail.error_message}</p>}
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-4 text-center text-white">
            <Loader2 className="mb-3 size-9 animate-spin text-accent" />
            <p className="text-sm font-black uppercase">Rendering direction</p>
            <p className="mt-1 text-xs text-white/65">This variant will appear here as soon as it finishes.</p>
          </div>
        )}

        <div className="absolute left-3 top-3">
          <Badge variant={statusVariant(thumbnail.status)}>
            {ready && <CheckCircle2 className="size-3" />}
            {statusLabel(thumbnail.status)}
          </Badge>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 p-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-black">{thumbnail.style_display_name || thumbnail.style_name.replaceAll("_", " ")}</p>
          {thumbnail.style_description && <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{thumbnail.style_description}</p>}
        </div>
        {ready && (
          <Button size="sm" asChild>
            <a href={thumbnail.url} target="_blank" rel="noopener noreferrer">
              <Download className="size-4" />
              Download
            </a>
          </Button>
        )}
      </div>
    </article>
  );
}
