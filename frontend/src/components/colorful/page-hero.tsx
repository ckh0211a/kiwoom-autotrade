import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** 페이지 상단 그라디언트 배너 */
export function PageHero({
  icon: Icon,
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  icon: LucideIcon;
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "bg-brand relative overflow-hidden rounded-3xl p-6 text-white shadow-lg md:p-8",
        className,
      )}
    >
      {/* 장식용 빛 번짐 */}
      <div className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-white/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 size-64 rounded-full bg-amber-200/20 blur-3xl" />
      <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30 backdrop-blur">
            <Icon className="size-6" />
          </div>
          <div className="space-y-1">
            {eyebrow && (
              <div className="text-xs font-semibold tracking-wider text-white/80 uppercase">
                {eyebrow}
              </div>
            )}
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
            {description && (
              <p className="max-w-2xl text-sm text-white/85 md:text-base">{description}</p>
            )}
          </div>
        </div>
        {children && <div className="relative flex flex-wrap gap-2">{children}</div>}
      </div>
    </section>
  );
}
