import Link from "next/link";
import { CreditCard, Infinity, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";

export function CreditMeter({
  credits,
  planName = "free",
  compact = false,
}: {
  credits: number;
  planName?: string;
  compact?: boolean;
}) {
  const isMax = planName === "max";

  return (
    <div className="flex items-center gap-2 rounded-md border bg-card px-3 py-2 shadow-sm">
      <div className="flex size-9 items-center justify-center rounded-md bg-ink text-white">
        {isMax ? <Infinity className="size-4" /> : <CreditCard className="size-4" />}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase text-muted-foreground">{planName} plan</p>
        <p className="truncate text-sm font-black">{isMax ? "Unlimited" : `${credits} credits`}</p>
      </div>
      {!compact && planName === "free" && (
        <Button size="sm" asChild>
          <Link href="/pricing">
            <Zap className="size-3.5" />
            Upgrade
          </Link>
        </Button>
      )}
    </div>
  );
}
