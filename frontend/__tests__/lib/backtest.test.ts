import { describe, it, expect } from "vitest";
import {
  type Bar,
  DEFAULT_COSTS,
  DEFAULT_PARAMS,
  DEFAULT_RISK,
  compareStrategies,
  computeTargets,
  generateSampleBars,
  normalizeBars,
  rsi,
  runBacktest,
  sma,
} from "@/lib/backtest";

const NO_COSTS = { commissionPct: 0, taxPct: 0, slippagePct: 0 };

function bars(closes: number[]): Bar[] {
  return closes.map((c, i) => ({
    date: `2024-01-${String(i + 1).padStart(2, "0")}`,
    open: c,
    high: c,
    low: c,
    close: c,
    volume: 1000,
  }));
}

describe("지표", () => {
  it("sma 는 기간 미달 구간을 NaN 으로 둔다", () => {
    const out = sma([1, 2, 3, 4], 2);
    expect(Number.isNaN(out[0])).toBe(true);
    expect(out.slice(1)).toEqual([1.5, 2.5, 3.5]);
  });

  it("rsi 는 계속 오르면 100, 계속 내리면 0", () => {
    expect(rsi([1, 2, 3, 4, 5, 6], 3).at(-1)).toBe(100);
    expect(rsi([6, 5, 4, 3, 2, 1], 3).at(-1)).toBe(0);
  });
});

describe("runBacktest", () => {
  it("매수 후 보유는 다음날 시가에 진입해 벤치마크를 따라간다", () => {
    const report = runBacktest(bars([100, 100, 110, 120]), {
      strategy: "buy_hold",
      params: DEFAULT_PARAMS,
      costs: NO_COSTS,
      risk: DEFAULT_RISK,
      initialCapital: 1000,
    });
    // 0일 종가에 신호 → 1일 시가(100)에 10주 매수 → 마지막 120 청산
    expect(report.trades).toHaveLength(1);
    expect(report.trades[0].quantity).toBe(10);
    expect(report.trades[0].reason).toBe("end");
    expect(report.metrics.finalEquity).toBe(1200);
    expect(report.metrics.totalReturnPct).toBeCloseTo(20);
  });

  it("비용을 반영하면 수익이 줄어든다", () => {
    const data = bars([100, 100, 110, 120]);
    const base = { strategy: "buy_hold" as const, params: DEFAULT_PARAMS, risk: DEFAULT_RISK, initialCapital: 1_000_000 };
    const free = runBacktest(data, { ...base, costs: NO_COSTS });
    const paid = runBacktest(data, { ...base, costs: DEFAULT_COSTS });
    expect(paid.metrics.finalEquity).toBeLessThan(free.metrics.finalEquity);
  });

  it("손절 조건이면 다음날 시가에 stop_loss 로 청산한다", () => {
    const report = runBacktest(bars([100, 100, 80, 70, 60]), {
      strategy: "buy_hold",
      params: DEFAULT_PARAMS,
      costs: NO_COSTS,
      risk: { stopLossPct: 10, takeProfitPct: 0 },
      initialCapital: 1000,
    });
    expect(report.trades[0].reason).toBe("stop_loss");
    expect(report.trades[0].exitPrice).toBe(70);
    // 손절 후 buy_hold 신호가 계속 켜져 있어도 재진입하지 않는다
    expect(report.trades).toHaveLength(1);
  });

  it("MDD 는 0 이하이고 낙폭을 반영한다", () => {
    const report = runBacktest(bars([100, 100, 50, 100]), {
      strategy: "buy_hold",
      params: DEFAULT_PARAMS,
      costs: NO_COSTS,
      risk: DEFAULT_RISK,
      initialCapital: 1000,
    });
    expect(report.metrics.mddPct).toBeCloseTo(-50);
  });

  it("최신순 입력도 날짜 오름차순으로 정렬한다", () => {
    const sorted = normalizeBars(bars([1, 2, 3]).reverse());
    expect(sorted.map((b) => b.close)).toEqual([1, 2, 3]);
  });

  it("신호는 당일 종가까지의 정보만 사용한다 (look-ahead 없음)", () => {
    const data = generateSampleBars(3, 120);
    const full = computeTargets(data, "sma_cross", DEFAULT_PARAMS);
    const partial = computeTargets(data.slice(0, 80), "sma_cross", DEFAULT_PARAMS);
    expect(full.slice(0, 80)).toEqual(partial);
  });
});

describe("compareStrategies / 샘플 데이터", () => {
  it("샘플 데이터는 결정적이며 주말을 건너뛴다", () => {
    const a = generateSampleBars(11, 50);
    const b = generateSampleBars(11, 50);
    expect(a).toEqual(b);
    for (const bar of a) {
      const dow = new Date(`${bar.date}T00:00:00Z`).getUTCDay();
      expect(dow).not.toBe(0);
      expect(dow).not.toBe(6);
      expect(bar.high).toBeGreaterThanOrEqual(Math.max(bar.open, bar.close) - 1);
      expect(bar.low).toBeLessThanOrEqual(Math.min(bar.open, bar.close) + 1);
    }
  });

  it("5개 전략 모두 결과를 낸다", () => {
    const reports = compareStrategies(generateSampleBars(), {
      params: DEFAULT_PARAMS,
      costs: DEFAULT_COSTS,
      risk: DEFAULT_RISK,
      initialCapital: 10_000_000,
    });
    expect(reports).toHaveLength(5);
    for (const r of reports) {
      expect(Number.isFinite(r.metrics.finalEquity)).toBe(true);
      expect(r.metrics.finalEquity).toBeGreaterThan(0);
      expect(r.equity).toHaveLength(500);
    }
  });
});
