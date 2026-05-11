import Link from 'next/link';
import { ArrowRight, CheckCircle2, ImagePlus, Layers3, Sparkles, Timer, WandSparkles, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/navbar';

const features = [
  {
    icon: Timer,
    title: 'Fast creator workflow',
    body: 'Upload a reference, describe the video idea, and get three thumbnail directions in one focused run.',
  },
  {
    icon: WandSparkles,
    title: 'AI art direction',
    body: 'Prompts are turned into polished concepts with style variation, composition, and creator-first framing.',
  },
  {
    icon: Layers3,
    title: 'Readable review loop',
    body: 'Track every generation, inspect variants, and download finished thumbnails from the same studio surface.',
  },
];

const previewCards = [
  { title: 'Cinematic', tone: 'bg-cyan-500', text: 'High contrast face crop with neon edge light' },
  { title: 'Editorial', tone: 'bg-lime-300', text: 'Clean subject isolation with strong headline space' },
  { title: 'Creator', tone: 'bg-slate-900', text: 'Punchy expression, bold color, fast mobile read' },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="relative overflow-hidden px-4 pb-20 pt-16 md:pb-28 md:pt-24">
          <div className="studio-grid absolute inset-0" />
          <div className="container relative mx-auto grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr]">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm font-semibold text-primary shadow-sm">
                <Sparkles className="size-4" />
                AI thumbnail studio for creators
              </div>
              <h1 className="max-w-4xl text-5xl font-black leading-[0.95] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
                Create thumbnails that look ready for launch.
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
                ThumbnailAI turns a headshot and a video concept into polished thumbnail variants with fast generation,
                clear progress, and a workspace built for repeat creators.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" asChild>
                  <Link href="/auth/register">
                    Start with 2 free credits
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/pricing">View pricing</Link>
                </Button>
              </div>
              <div className="mt-8 grid max-w-xl grid-cols-3 gap-3 text-sm text-muted-foreground">
                {['No design setup', '3 variants per run', 'Creator-ready exports'].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0 text-primary" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="rounded-lg border bg-card p-3 shadow-soft">
                <div className="rounded-md border bg-slate-950 p-4 text-white">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">Studio preview</p>
                      <p className="text-lg font-black">Viral tech breakdown</p>
                    </div>
                    <div className="rounded-md bg-lime-300 px-3 py-1 text-xs font-black text-slate-950">3 ready</div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {previewCards.map((card, index) => (
                      <div key={card.title} className="overflow-hidden rounded-md border border-white/10 bg-white/10">
                        <div className="aspect-video bg-gradient-to-br from-white/20 to-white/5 p-3">
                          <div className={`mb-3 h-2 w-12 rounded-full ${card.tone}`} />
                          <div className="mt-auto flex h-full items-end">
                            <div className="space-y-1">
                              <div className="h-3 w-20 rounded-full bg-white/80" />
                              <div className="h-2 w-14 rounded-full bg-white/35" />
                            </div>
                          </div>
                        </div>
                        <div className="p-3">
                          <p className="text-sm font-bold">{index + 1}. {card.title}</p>
                          <p className="mt-1 text-xs leading-5 text-slate-300">{card.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y bg-card px-4 py-18">
          <div className="container mx-auto">
            <div className="mb-10 max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Workflow</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Built around the moment you need a better thumbnail.</h2>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="rounded-lg border bg-background p-6 shadow-panel">
                  <div className="mb-5 flex size-11 items-center justify-center rounded-md bg-secondary text-primary">
                    <feature.icon className="size-5" />
                  </div>
                  <h3 className="text-lg font-black">{feature.title}</h3>
                  <p className="mt-3 leading-7 text-muted-foreground">{feature.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-18">
          <div className="container mx-auto grid gap-8 rounded-lg border bg-slate-950 p-6 text-white shadow-soft md:grid-cols-[1fr_auto] md:items-center md:p-10">
            <div>
              <div className="mb-4 flex size-11 items-center justify-center rounded-md bg-lime-300 text-slate-950">
                <ImagePlus className="size-5" />
              </div>
              <h2 className="text-3xl font-black tracking-tight">Open the studio and generate your first set.</h2>
              <p className="mt-3 max-w-2xl text-slate-300">
                Start free, keep your generation history organized, and upgrade only when your production volume grows.
              </p>
            </div>
            <Button size="lg" asChild className="bg-lime-300 text-slate-950 hover:bg-lime-200">
              <Link href="/auth/register">
                Start creating
                <Zap className="size-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card px-4 py-8">
        <div className="container mx-auto flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>Copyright {new Date().getFullYear()} ThumbnailAI. All rights reserved.</p>
          <Link href="/pricing" className="font-semibold text-foreground hover:text-primary">Pricing</Link>
        </div>
      </footer>
    </div>
  );
}
