import { Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { StyleOption } from "@/lib/types";

export function StylePicker({
  styles,
  selected,
  onChange,
  disabled,
}: {
  styles: StyleOption[];
  selected: string[];
  onChange: (styles: string[]) => void;
  disabled?: boolean;
}) {
  function toggleStyle(styleKey: string) {
    if (disabled) return;
    if (selected.includes(styleKey)) {
      onChange(selected.filter((item) => item !== styleKey));
      return;
    }
    if (selected.length >= 3) return;
    onChange([...selected, styleKey]);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label className="text-sm font-black">Style directions</label>
        <Badge variant={selected.length === 3 ? "success" : "secondary"}>{selected.length}/3 selected</Badge>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {styles.map((style) => {
          const active = selected.includes(style.key);
          return (
            <button
              key={style.key}
              type="button"
              onClick={() => toggleStyle(style.key)}
              disabled={disabled || (!active && selected.length >= 3)}
              className={cn(
                "min-h-28 rounded-md border bg-card p-3 text-left transition-all hover:border-primary/50 hover:shadow-panel disabled:cursor-not-allowed disabled:opacity-55",
                active && "border-primary bg-primary/5 shadow-panel",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-black">{style.display_name}</p>
                  <p className="mt-1 text-xs font-bold uppercase text-primary">{style.preview_label}</p>
                </div>
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-md border",
                    active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted",
                  )}
                >
                  {active && <Check className="size-4" />}
                </span>
              </div>
              <p className="mt-3 text-sm leading-5 text-muted-foreground">{style.description}</p>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">One credit creates one set with exactly 3 selected directions.</p>
    </div>
  );
}
