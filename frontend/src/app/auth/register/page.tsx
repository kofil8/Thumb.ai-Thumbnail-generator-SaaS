/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

import { AuthForm } from "@/components/auth-form";
import { sampleThumbnails } from "@/lib/product";

export default function RegisterPage() {
  return (
    <main className="relative grid min-h-screen overflow-hidden px-4 py-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
      <div className="studio-grid absolute inset-0" />
      <Link href="/" className="absolute left-6 top-6 z-10 text-sm font-black text-foreground">
        ThumbnailAI
      </Link>
      <div className="relative z-10 mx-auto flex w-full justify-center">
        <AuthForm mode="register" />
      </div>
      <div className="relative z-10 mt-10 hidden gap-4 lg:grid">
        <div className="dark-panel rounded-lg p-5 text-white shadow-panel">
          <p className="text-sm font-black uppercase tracking-[0.18em] text-accent">After signup</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight">2 credits. 6 thumbnail options.</h1>
          <p className="mt-3 text-white/70">Use each free credit for a complete set of 3 creator-ready directions.</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {sampleThumbnails.slice(0, 2).map((sample) => (
            <img key={sample.src} src={sample.src} alt={`${sample.title} thumbnail sample`} className="aspect-video rounded-lg border object-cover shadow-panel" />
          ))}
        </div>
      </div>
    </main>
  );
}
