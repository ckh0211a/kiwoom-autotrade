import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { OHLCVData } from "@/types/api";
import { QUERY_KEYS, API_PATHS } from "@/lib/constants";

/**
 * 기간 지정 일봉 조회 훅 (백테스트 랩 / 모의매매 연습장 용).
 * 서버 엔드포인트 상한은 365일. 읽기 전용 시세 조회만 수행한다.
 */
export function useDailyChartRange(symbol: string, days: number, enabled = true) {
  const safeDays = Math.min(Math.max(Math.round(days), 30), 365);
  return useQuery({
    queryKey: QUERY_KEYS.DAILY_CHART_RANGE(symbol, safeDays),
    queryFn: () =>
      api.get<OHLCVData[]>(`${API_PATHS.DAILY_CHART(symbol)}?days=${safeDays}`),
    enabled: enabled && /^\d{6}$/.test(symbol),
    staleTime: 5 * 60_000,
    retry: 1,
  });
}
