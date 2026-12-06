/**
 * 모의매매 연습장 (리플레이) 상태 로직.
 *
 * 과거 일봉을 하루씩 넘기며 가상 현금으로 매수/매도를 연습한다.
 * 브라우저 안에서만 동작하며 서버 주문 / 브로커 호출이 전혀 없다.
 */

import type { Bar, CostParams } from "@/lib/backtest";

export interface PaperFill {
  date: string;
  side: "buy" | "sell";
  price: number;
  quantity: number;
  amount: number;
  fee: number;
  /** 매도 시 실현손익 */
  realized: number;
}

export interface PaperState {
  initialCash: number;
  cash: number;
  quantity: number;
  avgPrice: number;
  /** 현재 보고 있는 봉 인덱스 */
  cursor: number;
  fills: PaperFill[];
}

export type PaperResult =
  | { ok: true; state: PaperState }
  | { ok: false; reason: string };

/** 리플레이 시작 시 앞쪽 일부 봉은 차트 맥락용으로 미리 보여준다 */
export const REPLAY_WARMUP = 40;

export function createPaperState(initialCash: number, cursor = REPLAY_WARMUP): PaperState {
  return { initialCash, cash: initialCash, quantity: 0, avgPrice: 0, cursor, fills: [] };
}

/** 현재 가격으로 살 수 있는 최대 수량 */
export function maxBuyQuantity(state: PaperState, price: number, costs: CostParams): number {
  const unit = price * (1 + costs.slippagePct / 100) * (1 + costs.commissionPct / 100);
  return unit > 0 ? Math.floor(state.cash / unit) : 0;
}

export function paperBuy(
  state: PaperState,
  bar: Bar,
  quantity: number,
  costs: CostParams,
): PaperResult {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { ok: false, reason: "수량은 1주 이상 정수로 입력하세요." };
  }
  const price = bar.close * (1 + costs.slippagePct / 100);
  const amount = price * quantity;
  const fee = amount * (costs.commissionPct / 100);
  if (amount + fee > state.cash + 1e-6) {
    return { ok: false, reason: "가상 현금이 부족합니다." };
  }
  const newQty = state.quantity + quantity;
  return {
    ok: true,
    state: {
      ...state,
      cash: state.cash - amount - fee,
      quantity: newQty,
      avgPrice: (state.avgPrice * state.quantity + price * quantity) / newQty,
      fills: [
        ...state.fills,
        { date: bar.date, side: "buy", price, quantity, amount, fee, realized: 0 },
      ],
    },
  };
}

export function paperSell(
  state: PaperState,
  bar: Bar,
  quantity: number,
  costs: CostParams,
): PaperResult {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { ok: false, reason: "수량은 1주 이상 정수로 입력하세요." };
  }
  if (quantity > state.quantity) {
    return { ok: false, reason: "보유 수량보다 많이 팔 수 없습니다." };
  }
  const price = bar.close * (1 - costs.slippagePct / 100);
  const amount = price * quantity;
  const fee = amount * ((costs.commissionPct + costs.taxPct) / 100);
  const realized = amount - fee - state.avgPrice * quantity;
  const newQty = state.quantity - quantity;
  return {
    ok: true,
    state: {
      ...state,
      cash: state.cash + amount - fee,
      quantity: newQty,
      avgPrice: newQty === 0 ? 0 : state.avgPrice,
      fills: [
        ...state.fills,
        { date: bar.date, side: "sell", price, quantity, amount, fee, realized },
      ],
    },
  };
}

export function paperEquity(state: PaperState, price: number): number {
  return state.cash + state.quantity * price;
}

export function realizedPnl(state: PaperState): number {
  return state.fills.reduce((a, f) => a + f.realized, 0);
}
