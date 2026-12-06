"use client";

import { useCredentials } from "@/hooks/queries/use-credentials";
import { cn } from "@/lib/utils";

/**
 * 활성 브로커 자격증명 기준 운영 모드 표시.
 * 추정하지 않는다 — 조회 실패/미등록이면 그대로 표시한다.
 */
export function TradingModeBadge({ className }: { className?: string }) {
  const { data, isLoading, isError } = useCredentials();
  const active = data?.find((c) => c.is_active);

  let label = "모드 확인 중";
  let tone = "bg-muted text-muted-foreground";
  let dot = "bg-muted-foreground";
  if (!isLoading) {
    if (isError) {
      label = "모드 확인 불가";
    } else if (!active) {
      label = "API 키 미등록";
      tone = "bg-amber-500/15 text-amber-800 dark:text-amber-300";
      dot = "bg-amber-500";
    } else if (active.is_mock) {
      label = "모의투자 모드";
      tone = "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
      dot = "bg-emerald-500 animate-pulse";
    } else {
      label = "실거래 모드";
      tone = "bg-red-500/15 text-red-700 dark:text-red-300";
      dot = "bg-red-500 animate-pulse";
    }
  }

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        tone,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", dot)} />
      {label}
    </div>
  );
}
