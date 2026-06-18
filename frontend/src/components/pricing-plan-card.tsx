import { Check, Loader2, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface PricingPlan {
  id: string;
  name: string;
  price: string;
  cadence: string;
  description: string;
  credits: string;
  features: string[];
  cta: string;
  popular?: boolean;
}

export function PricingPlanCard({
  plan,
  loading,
  onChoose,
}: {
  plan: PricingPlan;
  loading: boolean;
  onChoose: (planId: string) => void;
}) {
  return (
    <article className={`relative flex min-h-full flex-col rounded-lg border bg-card p-5 shadow-panel ${plan.popular ? "border-primary" : ""}`}>
      {plan.popular && <Badge className="absolute right-4 top-4">Recommended</Badge>}
      <div>
        <p className="text-sm font-black uppercase text-primary">{plan.name}</p>
        <p className="mt-3 text-5xl font-black tracking-tight">
          {plan.price}
          <span className="ml-2 text-sm font-bold text-muted-foreground">/{plan.cadence}</span>
        </p>
        <p className="mt-3 min-h-12 text-sm leading-6 text-muted-foreground">{plan.description}</p>
        <div className="mt-5 rounded-md bg-ink px-3 py-2 text-sm font-black text-white">{plan.credits}</div>
      </div>
      <ul className="mt-6 flex-1 space-y-3">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-sm font-medium">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
              <Check className="size-3.5" />
            </span>
            {feature}
          </li>
        ))}
      </ul>
      <Button className="mt-7 w-full" variant={plan.popular ? "default" : "outline"} onClick={() => onChoose(plan.id)} disabled={loading}>
        {loading ? <Loader2 className="size-4 animate-spin" /> : <Zap className="size-4" />}
        {plan.cta}
      </Button>
    </article>
  );
}
