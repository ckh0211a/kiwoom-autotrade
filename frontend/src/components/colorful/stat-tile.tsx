import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** 색상 톤 — 아이콘 배경과 강조선에 사용 */
export type Tone = "violet" | "pink" | "amber" | "cyan" | "emerald" | "red" | "blue" | "slate";

export const TONE_CLASSES: Record<Tone, { icon: string; ring: string; soft: string }> = {
  violet: {
    icon: "bg-violet-500 text-white shadow-violet-500/30",
    ring: "from-violet-500/15",
    soft: "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300",
  },
  pink: {
    icon: "bg-pink-500 text-white shadow-pink-500/30",
    ring: "from-pink-500/15",
    soft: "bg-pink-50 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300",
  },
  amber: {
    icon: "bg-amber-500 text-white shadow-amber-500/30",
    ring: "from-amber-500/15",
    soft: "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  },
  cyan: {
    icon: "bg-cyan-500 text-white shadow-cyan-500/30",
    ring: "from-cyan-500/15",
    soft: "bg-cyan-50 text-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300",
  },
  emerald: {
    icon: "bg-emerald-500 text-white shadow-emerald-500/30",
    ring: "from-emerald-500/15",
    soft: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
  },
  red: {
    icon: "bg-red-500 text-white shadow-red-500/30",
    ring: "from-red-500/15",
    soft: "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300",
  },
  blue: {
    icon: "bg-blue-500 text-white shadow-blue-500/30",
    ring: "from-blue-500/15",
    soft: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
  },
  slate: {
    icon: "bg-slate-500 text-white shadow-slate-500/30",
    ring: "from-slate-500/10",
    soft: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
};

/** 아이콘 + 라벨 + 큰 숫자 KPI 타일 */
export function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  tone = "violet",
  valueClassName,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: Tone;
  valueClassName?: string;
}) {
  const t = TONE_CLASSES[tone];
  return (
    <div
      className={cn(
        "card-glow relative overflow-hidden rounded-2xl border bg-card bg-gradient-to-br to-transparent p-4",
        t.ring,
      )}
    >
      <div className="flex items-center gap-3">
        <div className={cn("flex size-9 items-center justify-center rounded-xl shadow-md", t.icon)}>
          <Icon className="size-4.5" />
        </div>
        <div className="text-sm font-medium text-muted-foreground">{label}</div>
      </div>
      <div className={cn("mt-3 text-2xl font-bold tracking-tight tabular-nums", valueClassName)}>
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}
