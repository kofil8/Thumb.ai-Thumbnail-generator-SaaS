/* eslint-disable @next/next/no-img-element */
"use client";

import { AlertCircle, Loader2, Upload, WandSparkles } from "lucide-react";
import type React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { StylePicker } from "@/components/style-picker";
import type { StudioBrief, StyleOption } from "@/lib/types";

export function StudioBriefForm({
  brief,
  styles,
  credits,
  creating,
  uploading,
  uploadError,
  createError,
  onBriefChange,
  onUpload,
  onSubmit,
}: {
  brief: StudioBrief;
  styles: StyleOption[];
  credits: number;
  creating: boolean;
  uploading: boolean;
  uploadError: string | null;
  createError: string | null;
  onBriefChange: (brief: StudioBrief) => void;
  onUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: () => void;
}) {
  const canGenerate = Boolean(brief.topic.trim() && brief.headshot_url && brief.selected_styles.length === 3 && credits > 0 && !creating);

  function update<K extends keyof StudioBrief>(key: K, value: StudioBrief[K]) {
    onBriefChange({ ...brief, [key]: value });
  }

  return (
    <aside className="h-fit rounded-lg border bg-card shadow-panel">
      <div className="border-b p-5">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-primary">Brief builder</p>
        <h2 className="mt-2 text-2xl font-black tracking-tight">Create a thumbnail set</h2>
        <p className="mt-2 text-sm text-muted-foreground">Upload a face reference, shape the creative direction, then generate 3 variants.</p>
      </div>

      <div className="space-y-5 p-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-black">Reference image</label>
            {brief.headshot_url && <span className="text-xs font-bold text-primary">Uploaded</span>}
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-md border-2 border-dashed bg-surface transition-colors hover:border-primary/50">
            {brief.headshot_url ? (
              <img src={brief.headshot_url} alt="Uploaded creator reference" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                {uploading ? (
                  <>
                    <Loader2 className="mb-3 size-8 animate-spin text-primary" />
                    <p className="text-sm font-bold">Uploading image...</p>
                  </>
                ) : (
                  <>
                    <Upload className="mb-3 size-8 text-primary" />
                    <p className="text-sm font-black">Drop in a clear headshot</p>
                    <p className="mt-1 text-xs text-muted-foreground">PNG, JPG, or WEBP under 5MB</p>
                  </>
                )}
              </div>
            )}
            <input type="file" className="absolute inset-0 cursor-pointer opacity-0" onChange={onUpload} disabled={uploading} accept="image/*" />
          </div>
          {uploadError && (
            <p className="flex items-center gap-2 text-sm font-medium text-destructive">
              <AlertCircle className="size-4" />
              {uploadError}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-black">Video topic</label>
          <Textarea
            placeholder="I tested 7 AI tools and found the fastest workflow for creators"
            value={brief.topic}
            onChange={(event) => update("topic", event.target.value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-black">Title text</label>
            <Input placeholder="AI WORKFLOW" value={brief.title_text} onChange={(event) => update("title_text", event.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-black">Platform</label>
            <select
              className="flex h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              value={brief.platform}
              onChange={(event) => update("platform", event.target.value)}
            >
              <option value="youtube">YouTube</option>
              <option value="shorts">YouTube Shorts</option>
              <option value="instagram">Instagram</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-black">Audience</label>
            <Input placeholder="Solo creators, founders" value={brief.audience} onChange={(event) => update("audience", event.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-black">Emotion</label>
            <Input placeholder="Surprised but confident" value={brief.emotion} onChange={(event) => update("emotion", event.target.value)} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <label className="text-sm font-black">Color mood</label>
            <Input placeholder="Neon cyan, hot red, deep black" value={brief.color_mood} onChange={(event) => update("color_mood", event.target.value)} />
          </div>
        </div>

        <StylePicker styles={styles} selected={brief.selected_styles} onChange={(selected) => update("selected_styles", selected)} disabled={creating} />

        {credits < 1 && (
          <Alert className="border-destructive/20 bg-destructive/5 text-destructive">
            <p className="font-bold">No credits left. Upgrade to keep generating thumbnail sets.</p>
          </Alert>
        )}
        {createError && (
          <Alert className="border-destructive/20 bg-destructive/5 text-destructive">
            <p className="font-bold">{createError}</p>
          </Alert>
        )}

        <Button className="h-12 w-full" onClick={onSubmit} disabled={!canGenerate}>
          {creating ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Starting generation...
            </>
          ) : (
            <>
              <WandSparkles className="size-4" />
              Generate 3 variants
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}
