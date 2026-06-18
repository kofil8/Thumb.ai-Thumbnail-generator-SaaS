"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Sparkles } from "lucide-react";

import { Navbar } from "@/components/navbar";
import { PricingPlanCard } from "@/components/pricing-plan-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import api from "@/lib/api";
import { pricingPlans } from "@/lib/product";

export default function PricingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choosePlan(planId: string) {
    setError(null);
    if (planId === "free") {
      router.push(user ? "/dashboard" : "/auth/register");
      return;
    }
    if (!user) {
      router.push("/auth/register");
      return;
    }

    setLoadingPlan(planId);
    try {
      const origin = window.location.origin;
      const response = await api.post("/api/billing/checkout-session", {
        plan: planId,
        success_url: `${origin}/dashboard?checkout=success`,
        cancel_url: `${origin}/pricing?checkout=cancelled`,
      });
      window.location.href = response.data.url;
    } catch (err) {
      const detail =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : null;
      setError(detail || "Checkout could not be started. Check Stripe configuration and try again.");
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 px-4 py-12 md:py-16">
        <div className="container mx-auto">
          <div className="mx-auto mb-10 max-w-3xl text-center">
            <Badge className="mx-auto mb-5">
              <Sparkles className="size-3.5" />
              1 credit = 1 set of 3 thumbnails
            </Badge>
            <h1 className="text-4xl font-black tracking-tight sm:text-6xl">Credits that match your publishing rhythm.</h1>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              Start with 2 free credits, then upgrade when thumbnail testing becomes part of your weekly workflow.
            </p>
          </div>

          {error && <Alert className="mx-auto mb-6 max-w-3xl border-destructive/20 bg-destructive/5 text-destructive">{error}</Alert>}

          <div className="grid gap-5 lg:grid-cols-3">
            {pricingPlans.map((plan) => (
              <PricingPlanCard key={plan.id} plan={plan} loading={loadingPlan === plan.id} onChoose={choosePlan} />
            ))}
          </div>

          <div className="mt-10 rounded-lg border bg-ink p-6 text-white shadow-panel md:flex md:items-center md:justify-between">
            <div className="flex gap-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                <CreditCard className="size-5" />
              </div>
              <div>
                <h2 className="text-xl font-black">Every paid plan keeps the same studio workflow.</h2>
                <p className="mt-2 text-sm leading-6 text-white/70">Upload a reference, write an advanced brief, choose three styles, generate variants, and download the strongest thumbnails.</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
