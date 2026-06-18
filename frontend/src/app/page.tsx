/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowRight, CheckCircle2, ImagePlus, Layers3, Sparkles, Upload, WandSparkles, Zap } from "lucide-react";

import { Navbar } from "@/components/navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { sampleThumbnails } from "@/lib/product";

const workflow = [
  { icon: Upload, title: "Upload reference", body: "Start with a clear face or creator image so the AI keeps the person central." },
  { icon: WandSparkles, title: "Write the brief", body: "Add topic, title text, audience, emotion, color mood, and platform." },
  { icon: Layers3, title: "Choose 3 styles", body: "Pick three thumbnail directions and spend one credit for the full set." },
  { icon: ImagePlus, title: "Download winners", body: "Review finished variants, keep history organized, and download final images." },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="relative overflow-hidden px-4 py-12 md:py-16">
          <div className="studio-grid absolute inset-0" />
          <div className="container relative mx-auto grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <Badge className="mb-5">
                <Sparkles className="size-3.5" />
                2 free credits when you sign up
              </Badge>
              <h1 className="max-w-4xl text-5xl font-black leading-[0.95] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
                AI thumbnails built for creator deadlines.
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
                ThumbnailAI turns your face reference and video brief into three YouTube-ready directions. One credit creates one reviewable thumbnail set.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" asChild>
                  <Link href="/auth/register">
                    Start with 2 free credits
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/pricing">See credit plans</Link>
                </Button>
              </div>
              <div className="mt-8 grid max-w-xl gap-3 text-sm font-bold text-muted-foreground sm:grid-cols-3">
                {["1 credit = 3 variants", "Advanced creator brief", "Live generation queue"].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0 text-primary" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-[1fr_0.74fr] md:items-center">
              <div className="overflow-hidden rounded-lg border bg-card p-3 thumbnail-frame">
                <img src={sampleThumbnails[0].src} alt="AI workflow sample thumbnail" className="aspect-video w-full rounded-md object-cover" />
                <div className="flex items-center justify-between gap-3 px-1 pt-3">
                  <div>
                    <p className="font-black">Studio output preview</p>
                    <p className="text-sm text-muted-foreground">Generated from one creator brief</p>
                  </div>
                  <Badge variant="success">Ready</Badge>
                </div>
              </div>
              <div className="grid gap-4">
                {sampleThumbnails.slice(1).map((sample) => (
                  <div key={sample.src} className="overflow-hidden rounded-lg border bg-card p-2 shadow-panel">
                    <img src={sample.src} alt={`${sample.title} sample thumbnail`} className="aspect-video w-full rounded-md object-cover" />
                    <p className="mt-2 px-1 text-sm font-black">{sample.title}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-y bg-ink px-4 py-14 text-white">
          <div className="container mx-auto">
            <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.18em] text-accent">Creator workflow</p>
                <h2 className="mt-3 max-w-2xl text-3xl font-black tracking-tight md:text-4xl">From video idea to thumbnail options in one focused studio.</h2>
              </div>
              <Badge variant="dark">1 credit creates 3 thumbnails</Badge>
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              {workflow.map((item) => (
                <div key={item.title} className="rounded-lg border border-white/10 bg-white/[0.06] p-5">
                  <div className="mb-4 flex size-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                    <item.icon className="size-5" />
                  </div>
                  <h3 className="font-black">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/70">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-14">
          <div className="container mx-auto grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:items-center">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.18em] text-primary">Advanced brief</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight md:text-4xl">Give the AI the context designers ask for.</h2>
              <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
                Topic, title text, audience, expression, color mood, platform, and three style directions are built into the studio so every generation starts with a sharper creative brief.
              </p>
            </div>
            <div className="rounded-lg border bg-card p-5 shadow-panel">
              {["Topic: I rebuilt my workflow with AI", "Title: AI WORKFLOW", "Emotion: surprised but confident", "Styles: Bold, Vibrant, Clean"].map((line) => (
                <div key={line} className="border-b py-3 last:border-b-0">
                  <p className="font-mono text-sm font-bold text-foreground">{line}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-16">
          <div className="container mx-auto rounded-lg border bg-card p-6 shadow-panel md:flex md:items-center md:justify-between md:p-8">
            <div>
              <h2 className="text-2xl font-black tracking-tight">Open the studio and generate your first set.</h2>
              <p className="mt-2 text-muted-foreground">Create an account, get 2 credits, and use your first credit for three thumbnail directions.</p>
            </div>
            <Button className="mt-5 md:mt-0" size="lg" asChild>
              <Link href="/auth/register">
                Start creating
                <Zap className="size-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
