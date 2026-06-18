/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

import { AuthForm } from "@/components/auth-form";
import { sampleThumbnails } from "@/lib/product";

export default function LoginPage() {
  return (
    <main className="relative grid min-h-screen overflow-hidden px-4 py-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
      <div className="studio-grid absolute inset-0" />
      <Link href="/" className="absolute left-6 top-6 z-10 text-sm font-black text-foreground">
        ThumbnailAI
      </Link>
      <div className="relative z-10 mx-auto flex w-full justify-center">
        <AuthForm mode="login" />
      </div>
      <div className="relative z-10 mt-10 hidden grid-cols-2 gap-4 lg:grid">
        {sampleThumbnails.slice(0, 2).map((sample) => (
          <img key={sample.src} src={sample.src} alt={`${sample.title} thumbnail sample`} className="aspect-video rounded-lg border object-cover shadow-panel" />
        ))}
      </div>
    </main>
  );
}
