import { useMemo } from "react";
import { useDailyChartRange } from "@/hooks/queries/use-daily-chart-range";
import { generateSampleBars, normalizeBars, type Bar } from "@/lib/backtest";

/** 랩 데이터 소스 — 학습용 샘플 or 실제 종목 일봉 */
export type LabSource =
  | { kind: "sample"; seed: number }
  | { kind: "stock"; symbol: string; name: string; days: number };

export const DEFAULT_LAB_SOURCE: LabSource = { kind: "sample", seed: 7 };

/**
 * 선택된 소스의 일봉을 오름차순으로 돌려준다.
 * 실제 종목 조회 실패 시 샘플로 몰래 대체하지 않고 error 를 그대로 노출한다.
 */
export function useLabBars(source: LabSource): {
  bars: Bar[];
  isLoading: boolean;
  error: unknown;
  label: string;
  isSample: boolean;
} {
  const isStock = source.kind === "stock";
  const query = useDailyChartRange(
    isStock ? source.symbol : "",
    isStock ? source.days : 365,
    isStock,
  );
  const seed = source.kind === "sample" ? source.seed : 0;

  const bars = useMemo<Bar[]>(() => {
    if (!isStock) return generateSampleBars(seed, 500);
    return normalizeBars(query.data ?? []);
  }, [isStock, seed, query.data]);

  return {
    bars,
    isLoading: isStock && query.isLoading,
    error: isStock ? query.error : null,
    label: isStock ? `${source.name} (${source.symbol})` : `샘플 시세 #${seed}`,
    isSample: !isStock,
  };
}
