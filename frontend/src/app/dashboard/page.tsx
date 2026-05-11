/* eslint-disable @next/next/no-img-element */
"use client";

import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import api from "@/lib/api";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Download,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  Upload,
  WandSparkles,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

interface Thumbnail {
  id: string;
  style_name: string;
  status: string;
  url?: string;
  error_message?: string;
  variants?: Record<string, string>;
}

interface Job {
  id: string;
  prompt: string;
  status: string;
  headshot_url: string;
  num_thumbnails?: number;
  thumbnails: Thumbnail[];
}

function statusClass(status: string) {
  if (status === "uploaded" || status === "completed")
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (status === "failed") return "bg-rose-50 text-rose-700 border-rose-200";
  if (status === "processing" || status === "generating")
    return "bg-cyan-50 text-cyan-700 border-cyan-200";
  return "bg-slate-50 text-slate-600 border-slate-200";
}

function labelForStatus(status: string) {
  if (status === "uploaded") return "Ready";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const [prompt, setPrompt] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [headshotUrl, setHeadshotUrl] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const credits = user?.credits || 0;
  const canGenerate = Boolean(
    prompt.trim() && headshotUrl && credits > 0 && !creating,
  );

  const activeJobs = useMemo(
    () =>
      jobs.filter((job) => ["pending", "processing"].includes(job.status))
        .length,
    [jobs],
  );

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
      .get("/api/jobs")
      .then((response) => {
        if (!cancelled) setJobs(response.data);
      })
      .catch((error) => {
        console.error("Failed to fetch jobs", error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await api.post("/api/upload-headshot", formData);
      setHeadshotUrl(response.data.url);
    } catch (error) {
      const detail =
        typeof error === "object" && error !== null && "response" in error
          ? (error as { response?: { data?: { detail?: string } } }).response
              ?.data?.detail
          : null;
      setUploadError(
        detail || "Upload failed. Try a different image under 5MB.",
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const listenToJob = (jobId: string) => {
    const token = localStorage.getItem("token");
    const eventSource = new EventSource(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001"}/api/jobs/${jobId}/stream?token=${token}`,
    );

    eventSource.addEventListener("thumbnail_success", (e) => {
      const data = JSON.parse(e.data) as Thumbnail;
      setJobs((prev) =>
        prev.map((job) =>
          job.id === jobId
            ? {
                ...job,
                thumbnails: job.thumbnails.map((thumb) =>
                  thumb.id === data.id ? data : thumb,
                ),
              }
            : job,
        ),
      );
    });

    eventSource.addEventListener("thumbnail_failed", (e) => {
      const data = JSON.parse(e.data) as Thumbnail;
      setJobs((prev) =>
        prev.map((job) =>
          job.id === jobId
            ? {
                ...job,
                thumbnails: job.thumbnails.map((thumb) =>
                  thumb.id === data.id ? data : thumb,
                ),
              }
            : job,
        ),
      );
    });

    eventSource.addEventListener("job_complete", () => {
      eventSource.close();
      fetchJobs();
    });

    eventSource.addEventListener("error", (e) => {
      console.error("SSE Error", e);
      eventSource.close();
    });
  };

  const createJob = async () => {
    if (!canGenerate) return;
    setCreating(true);
    setCreateError(null);
    try {
      const response = await api.post("/api/jobs", {
        prompt: prompt.trim(),
        num_thumbnails: 3,
        headshot_url: headshotUrl,
      });
      setPrompt("");
      setHeadshotUrl("");
      await refreshUser();
      await fetchJobs();
      listenToJob(response.data.job_id);
    } catch (error) {
      const detail =
        typeof error === "object" && error !== null && "response" in error
          ? (error as { response?: { data?: { detail?: string } } }).response
              ?.data?.detail
          : null;
      setCreateError(
        detail || "Generation could not be started. Please try again.",
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className='flex min-h-screen flex-col'>
      <Navbar />
      <main className='flex-1 px-4 py-8 md:py-10'>
        <div className='container mx-auto'>
          <div className='mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between'>
            <div>
              <div className='mb-3 inline-flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm font-semibold text-primary shadow-sm'>
                <Sparkles className='size-4' />
                Creator studio
              </div>
              <h1 className='text-4xl font-black tracking-tight md:text-5xl'>
                Generate your next thumbnail set.
              </h1>
              <p className='mt-3 max-w-2xl text-muted-foreground'>
                Upload a reference image, describe the idea, and monitor every
                generated variant in one workspace.
              </p>
            </div>
            <div className='grid grid-cols-2 gap-3 sm:min-w-72'>
              <div className='rounded-lg border bg-card p-4 shadow-panel'>
                <div className='flex items-center gap-2 text-sm font-semibold text-muted-foreground'>
                  <CreditCard className='size-4 text-primary' />
                  Credits
                </div>
                <p className='mt-2 text-3xl font-black'>{credits}</p>
              </div>
              <div className='rounded-lg border bg-card p-4 shadow-panel'>
                <div className='flex items-center gap-2 text-sm font-semibold text-muted-foreground'>
                  <WandSparkles className='size-4 text-primary' />
                  Active
                </div>
                <p className='mt-2 text-3xl font-black'>{activeJobs}</p>
              </div>
            </div>
          </div>

          <div className='grid gap-6 lg:grid-cols-[390px_1fr]'>
            <Card className='h-fit'>
              <CardHeader>
                <CardTitle className='text-2xl font-black'>Create</CardTitle>
                <CardDescription>
                  One credit generates 3 thumbnail directions.
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-5'>
                <div className='space-y-2'>
                  <div className='flex items-center justify-between'>
                    <label className='text-sm font-bold'>Reference image</label>
                    {headshotUrl && (
                      <span className='text-xs font-semibold text-primary'>
                        Uploaded
                      </span>
                    )}
                  </div>
                  <div className='relative aspect-[4/3] overflow-hidden rounded-lg border-2 border-dashed bg-surface transition-colors hover:border-primary/50 hover:bg-secondary/50'>
                    {headshotUrl ? (
                      <img
                        src={headshotUrl}
                        alt='Uploaded headshot reference'
                        className='h-full w-full object-cover'
                      />
                    ) : (
                      <div className='flex h-full flex-col items-center justify-center p-6 text-center'>
                        {uploading ? (
                          <>
                            <Loader2 className='mb-3 size-8 animate-spin text-primary' />
                            <p className='text-sm font-semibold'>
                              Uploading image...
                            </p>
                          </>
                        ) : (
                          <>
                            <Upload className='mb-3 size-8 text-primary' />
                            <p className='text-sm font-bold'>
                              Drop in a clear headshot
                            </p>
                            <p className='mt-1 text-xs text-muted-foreground'>
                              PNG, JPG, or WEBP under 5MB
                            </p>
                          </>
                        )}
                      </div>
                    )}
                    <input
                      type='file'
                      className='absolute inset-0 cursor-pointer opacity-0'
                      onChange={handleFileUpload}
                      disabled={uploading}
                      accept='image/*'
                    />
                  </div>
                  {uploadError && (
                    <p className='flex items-center gap-2 text-sm font-medium text-destructive'>
                      <AlertCircle className='size-4' />
                      {uploadError}
                    </p>
                  )}
                </div>

                <div className='space-y-2'>
                  <label className='text-sm font-bold'>Video concept</label>
                  <Input
                    placeholder='Cyberpunk founder revealing an AI workflow'
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                  />
                  <p className='text-xs text-muted-foreground'>
                    Write the scene, mood, topic, or viewer hook.
                  </p>
                </div>

                {credits < 1 && (
                  <div className='rounded-md border border-destructive/20 bg-destructive/5 p-3 text-sm font-medium text-destructive'>
                    Insufficient credits. Upgrade your plan to continue
                    generating.
                  </div>
                )}
                {createError && (
                  <div className='rounded-md border border-destructive/20 bg-destructive/5 p-3 text-sm font-medium text-destructive'>
                    {createError}
                  </div>
                )}

                <Button
                  className='w-full'
                  onClick={createJob}
                  disabled={!canGenerate}
                >
                  {creating ? (
                    <>
                      <Loader2 className='size-4 animate-spin' />
                      Starting generation...
                    </>
                  ) : (
                    <>
                      <WandSparkles className='size-4' />
                      Generate 3 variants
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <section className='space-y-5'>
              <div className='flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between'>
                <div>
                  <h2 className='text-2xl font-black tracking-tight'>
                    Recent generations
                  </h2>
                  <p className='text-sm text-muted-foreground'>
                    Finished thumbnails stay available from your generation
                    history.
                  </p>
                </div>
              </div>

              {loading ? (
                <Card className='border-dashed'>
                  <CardContent className='flex min-h-72 flex-col items-center justify-center py-12 text-center'>
                    <Loader2 className='mb-4 size-10 animate-spin text-primary' />
                    <p className='font-semibold'>
                      Loading your studio history...
                    </p>
                  </CardContent>
                </Card>
              ) : jobs.length === 0 ? (
                <Card className='border-dashed bg-card/80'>
                  <CardContent className='flex min-h-72 flex-col items-center justify-center py-12 text-center'>
                    <div className='mb-4 flex size-14 items-center justify-center rounded-md bg-secondary text-primary'>
                      <ImageIcon className='size-7' />
                    </div>
                    <h3 className='text-xl font-black'>No thumbnails yet</h3>
                    <p className='mt-2 max-w-md text-muted-foreground'>
                      Upload a headshot and describe a video idea to create your
                      first set of thumbnail variants.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className='space-y-5'>
                  {jobs.map((job) => (
                    <Card key={job.id} className='overflow-hidden'>
                      <CardHeader className='border-b bg-card pb-5'>
                        <div className='flex gap-4'>
                          <img
                            src={job.headshot_url}
                            alt='Reference'
                            className='size-14 rounded-md border object-cover'
                          />
                          <div className='min-w-0 flex-1'>
                            <div className='mb-2 flex flex-wrap items-center gap-2'>
                              <span
                                className={`rounded-md border px-2 py-1 text-xs font-bold ${statusClass(job.status)}`}
                              >
                                {labelForStatus(job.status)}
                              </span>
                              <span className='text-xs font-semibold text-muted-foreground'>
                                {job.thumbnails.length ||
                                  job.num_thumbnails ||
                                  3}{" "}
                                variants
                              </span>
                            </div>
                            <CardTitle className='line-clamp-2 text-lg font-black leading-6'>
                              {job.prompt}
                            </CardTitle>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className='p-4 md:p-5'>
                        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
                          {job.thumbnails.map((thumb) => (
                            <div key={thumb.id} className='space-y-2'>
                              <div className='group relative aspect-video overflow-hidden rounded-lg border bg-surface'>
                                {thumb.status === "uploaded" && thumb.url ? (
                                  <>
                                    <img
                                      src={thumb.url}
                                      alt={thumb.style_name}
                                      className='h-full w-full object-cover'
                                    />
                                    <div className='absolute inset-0 flex items-center justify-center bg-slate-950/65 opacity-0 transition-opacity group-hover:opacity-100'>
                                      <Button
                                        variant='secondary'
                                        size='sm'
                                        asChild
                                      >
                                        <a
                                          href={thumb.url}
                                          target='_blank'
                                          rel='noopener noreferrer'
                                        >
                                          <Download className='size-4' />
                                          Download
                                        </a>
                                      </Button>
                                    </div>
                                  </>
                                ) : thumb.status === "failed" ? (
                                  <div className='flex h-full flex-col items-center justify-center p-4 text-center'>
                                    <AlertCircle className='mb-2 size-7 text-destructive' />
                                    <p className='text-xs font-black uppercase text-destructive'>
                                      Failed
                                    </p>
                                    {thumb.error_message && (
                                      <p className='mt-1 line-clamp-2 text-xs text-muted-foreground'>
                                        {thumb.error_message}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <div className='flex h-full flex-col items-center justify-center p-4 text-center'>
                                    <Loader2 className='mb-2 size-7 animate-spin text-primary' />
                                    <p className='text-xs font-black uppercase text-muted-foreground'>
                                      Processing
                                    </p>
                                  </div>
                                )}
                              </div>
                              <div className='flex items-center justify-between gap-2 px-1'>
                                <span className='truncate text-sm font-bold capitalize'>
                                  {thumb.style_name || "Variant"}
                                </span>
                                <span
                                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${statusClass(thumb.status)}`}
                                >
                                  {thumb.status === "uploaded" && (
                                    <CheckCircle2 className='mr-1 inline size-3' />
                                  )}
                                  {labelForStatus(thumb.status)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
