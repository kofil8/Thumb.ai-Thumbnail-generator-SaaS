"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type React from "react";
import Link from "next/link";
import { AlertCircle, CreditCard, ImagePlus, Sparkles, WandSparkles } from "lucide-react";

import { CreditMeter } from "@/components/credit-meter";
import { GenerationQueue } from "@/components/generation-queue";
import { Navbar } from "@/components/navbar";
import { StudioBriefForm } from "@/components/studio-brief-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import api from "@/lib/api";
import { fallbackStyles } from "@/lib/product";
import type { Job, StudioBrief, StyleOption, Thumbnail } from "@/lib/types";

const defaultBrief: StudioBrief = {
  topic: "",
  title_text: "",
  audience: "",
  emotion: "",
  color_mood: "",
  platform: "youtube",
  selected_styles: ["bold_dramatic", "vibrant_energetic", "clean_minimal"],
  headshot_url: "",
};

export default function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const [brief, setBrief] = useState<StudioBrief>(defaultBrief);
  const [styles, setStyles] = useState<StyleOption[]>(fallbackStyles);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const credits = user?.credits || 0;
  const planName = user?.plan_name || "free";
  const activeJobs = useMemo(() => jobs.filter((job) => ["pending", "processing"].includes(job.status)).length, [jobs]);

  const fetchJobs = useCallback(async () => {
    try {
      const response = await api.get("/api/jobs");
      setJobs(response.data);
    } catch (error) {
      console.error("Failed to fetch jobs", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/api/styles")
      .then((response) => {
        if (!cancelled) setStyles(response.data);
      })
      .catch((error) => {
        console.error("Failed to fetch styles", error);
      });

    void Promise.resolve().then(fetchJobs);
    return () => {
      cancelled = true;
    };
  }, [fetchJobs]);

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await api.post("/api/upload-headshot", formData);
      setBrief((current) => ({ ...current, headshot_url: response.data.url }));
    } catch (error) {
      const detail =
        typeof error === "object" && error !== null && "response" in error
          ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : null;
      setUploadError(detail || "Upload failed. Try a different image under 5MB.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function listenToJob(jobId: string) {
    const token = localStorage.getItem("token");
    const eventSource = new EventSource(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001"}/api/jobs/${jobId}/stream?token=${token}`);

    function updateThumbnail(data: Thumbnail) {
      setJobs((previous) =>
        previous.map((job) =>
          job.id === jobId
            ? {
                ...job,
                thumbnails: job.thumbnails.map((thumbnail) => (thumbnail.id === data.id ? { ...thumbnail, ...data } : thumbnail)),
              }
            : job,
        ),
      );
    }

    eventSource.addEventListener("thumbnail_success", (event) => updateThumbnail(JSON.parse(event.data) as Thumbnail));
    eventSource.addEventListener("thumbnail_failed", (event) => updateThumbnail(JSON.parse(event.data) as Thumbnail));
    eventSource.addEventListener("job_complete", () => {
      eventSource.close();
      fetchJobs();
    });
    eventSource.addEventListener("error", (event) => {
      console.error("SSE Error", event);
      eventSource.close();
    });
  }

  async function createJob() {
    if (!brief.topic.trim() || !brief.headshot_url || brief.selected_styles.length !== 3 || credits < 1 || creating) return;

    setCreating(true);
    setCreateError(null);
    try {
      const response = await api.post("/api/jobs", {
        topic: brief.topic.trim(),
        title_text: brief.title_text.trim() || null,
        audience: brief.audience.trim() || null,
        emotion: brief.emotion.trim() || null,
        color_mood: brief.color_mood.trim() || null,
        platform: brief.platform,
        selected_styles: brief.selected_styles,
        headshot_url: brief.headshot_url,
      });
      setBrief({ ...defaultBrief, selected_styles: brief.selected_styles });
      await refreshUser();
      await fetchJobs();
      listenToJob(response.data.job_id);
    } catch (error) {
      const detail =
        typeof error === "object" && error !== null && "response" in error
          ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : null;
      setCreateError(detail || "Generation could not be started. Please try again.");
    } finally {
      setCreating(false);
    }
  }

  async function deleteJob(jobId: string) {
    try {
      await api.delete(`/api/jobs/${jobId}`);
      setJobs((previous) => previous.filter((job) => job.id !== jobId));
    } catch (error) {
      console.error("Failed to delete job", error);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 px-4 py-6 md:py-8">
        <div className="container mx-auto">
          <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <Badge className="mb-3">
                <Sparkles className="size-3.5" />
                Creator studio
              </Badge>
              <h1 className="text-4xl font-black tracking-tight md:text-5xl">Generate your next thumbnail set.</h1>
              <p className="mt-3 max-w-2xl text-muted-foreground">Build a stronger brief, choose three directions, and watch every variant land in your review queue.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[520px]">
              <CreditMeter credits={credits} planName={planName} compact />
              <div className="rounded-md border bg-card px-3 py-2 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-black uppercase text-muted-foreground">
                  <WandSparkles className="size-4 text-primary" />
                  Active
                </div>
                <p className="mt-1 text-2xl font-black">{activeJobs}</p>
              </div>
              <Button asChild className="h-full min-h-14">
                <Link href="/pricing">
                  <CreditCard className="size-4" />
                  Upgrade
                </Link>
              </Button>
            </div>
          </div>

          {credits < 1 && (
            <Alert className="mb-6 flex items-start gap-3 border-destructive/20 bg-destructive/5 text-destructive">
              <AlertCircle className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-black">You are out of credits.</p>
                <p className="text-sm">Upgrade to Pro or Max to keep generating thumbnail sets.</p>
              </div>
            </Alert>
          )}

          <div className="grid gap-6 xl:grid-cols-[430px_1fr]">
            <StudioBriefForm
              brief={brief}
              styles={styles}
              credits={credits}
              creating={creating}
              uploading={uploading}
              uploadError={uploadError}
              createError={createError}
              onBriefChange={setBrief}
              onUpload={handleFileUpload}
              onSubmit={createJob}
            />

            <section className="space-y-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-sm font-black uppercase tracking-[0.18em] text-primary">Review queue</p>
                  <h2 className="mt-1 text-2xl font-black tracking-tight">Recent generations</h2>
                </div>
                <Badge variant="secondary">
                  <ImagePlus className="size-3.5" />
                  {jobs.length} sets
                </Badge>
              </div>
              <GenerationQueue jobs={jobs} loading={loading} onDelete={deleteJob} />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
