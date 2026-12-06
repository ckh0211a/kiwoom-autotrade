import { describe, it, expect } from "vitest";
import type { Bar } from "@/lib/backtest";
import {
  createPaperState,
  maxBuyQuantity,
  paperBuy,
  paperEquity,
  paperSell,
  realizedPnl,
} from "@/lib/paper";

const NO_COSTS = { commissionPct: 0, taxPct: 0, slippagePct: 0 };
const bar = (close: number): Bar => ({ date: "2024-01-02", open: close, high: close, low: close, close, volume: 1 });

describe("paper 리플레이", () => {
  it("매수 → 매도 시 평균가와 실현손익을 계산한다", () => {
    let s = createPaperState(10_000, 0);
    const b1 = paperBuy(s, bar(100), 10, NO_COSTS);
    expect(b1.ok).toBe(true);
    if (!b1.ok) return;
    s = b1.state;
    const b2 = paperBuy(s, bar(200), 10, NO_COSTS);
    if (!b2.ok) throw new Error();
    s = b2.state;
    expect(s.quantity).toBe(20);
    expect(s.avgPrice).toBe(150);

    const sell = paperSell(s, bar(180), 20, NO_COSTS);
    if (!sell.ok) throw new Error();
    s = sell.state;
    expect(s.quantity).toBe(0);
    expect(s.avgPrice).toBe(0);
    expect(realizedPnl(s)).toBe(600);
    expect(paperEquity(s, 999)).toBe(10_600);
  });

  it("현금 부족 / 초과 매도 / 잘못된 수량은 거부한다", () => {
    const s = createPaperState(1000, 0);
    expect(paperBuy(s, bar(100), 11, NO_COSTS).ok).toBe(false);
    expect(paperBuy(s, bar(100), 0, NO_COSTS).ok).toBe(false);
    expect(paperBuy(s, bar(100), 1.5, NO_COSTS).ok).toBe(false);
    expect(paperSell(s, bar(100), 1, NO_COSTS).ok).toBe(false);
  });

  it("최대 매수 수량은 비용을 포함해 계산한다", () => {
    const s = createPaperState(10_000, 0);
    expect(maxBuyQuantity(s, 100, NO_COSTS)).toBe(100);
    expect(maxBuyQuantity(s, 100, { commissionPct: 1, taxPct: 0, slippagePct: 0 })).toBe(99);
  });
});
