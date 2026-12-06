/**
 * 브라우저 내 백테스트 엔진 (학습/탐색용).
 *
 * - 단일 종목, 롱 온리, 전액 투자(정수 주식 수) 방식.
 * - 신호는 t일 종가 기준으로 계산하고 t+1일 시가에 체결한다 (look-ahead 방지).
 * - 수수료 / 매도세 / 슬리피지를 반영한다.
 * - 본 엔진은 서버의 `src/backtest/` 엔진(크로스 모멘텀 walk-forward)과 별개이며,
 *   실제 주문 / 브로커 호출과 무관한 순수 함수다.
 */

export interface Bar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type StrategyId =
  | "buy_hold"
  | "sma_cross"
  | "momentum"
  | "rsi_reversion"
  | "breakout";

export interface StrategyParams {
  /** 단기 이동평균 기간 */
  fast: number;
  /** 장기 이동평균 기간 */
  slow: number;
  /** 모멘텀 관찰 기간 (일) */
  lookback: number;
  /** RSI 기간 */
  rsiPeriod: number;
  /** RSI 매수 기준 (이하에서 매수) */
  rsiBuy: number;
  /** RSI 매도 기준 (이상에서 매도) */
  rsiSell: number;
  /** 돌파 진입 기간 (N일 신고가) */
  breakoutN: number;
  /** 돌파 청산 기간 (M일 신저가) */
  exitN: number;
}

export interface CostParams {
  /** 매수/매도 수수료 (%) */
  commissionPct: number;
  /** 매도 시 증권거래세 (%) */
  taxPct: number;
  /** 체결 슬리피지 (%) */
  slippagePct: number;
}

export interface RiskParams {
  /** 손절 (%) — 0 이면 미사용 */
  stopLossPct: number;
  /** 익절 (%) — 0 이면 미사용 */
  takeProfitPct: number;
}

export interface BacktestConfig {
  strategy: StrategyId;
  params: StrategyParams;
  costs: CostParams;
  risk: RiskParams;
  initialCapital: number;
}

export interface Trade {
  entryDate: string;
  entryPrice: number;
  exitDate: string;
  exitPrice: number;
  quantity: number;
  pnl: number;
  returnPct: number;
  holdingDays: number;
  reason: "signal" | "stop_loss" | "take_profit" | "end";
}

export interface EquityPoint {
  date: string;
  close: number;
  equity: number;
  benchmark: number;
  drawdownPct: number;
  inPosition: boolean;
}

export interface BacktestMetrics {
  finalEquity: number;
  totalReturnPct: number;
  cagrPct: number;
  mddPct: number;
  sharpe: number;
  winRatePct: number;
  tradeCount: number;
  avgTradePct: number;
  profitFactor: number;
  exposurePct: number;
  benchmarkReturnPct: number;
}

export interface BacktestReport {
  config: BacktestConfig;
  equity: EquityPoint[];
  trades: Trade[];
  metrics: BacktestMetrics;
}

export const DEFAULT_PARAMS: StrategyParams = {
  fast: 5,
  slow: 20,
  lookback: 20,
  rsiPeriod: 14,
  rsiBuy: 30,
  rsiSell: 70,
  breakoutN: 20,
  exitN: 10,
};

/** 국내 주식 기본 비용 가정 (수수료 0.015%, 거래세 0.18%, 슬리피지 0.05%) */
export const DEFAULT_COSTS: CostParams = {
  commissionPct: 0.015,
  taxPct: 0.18,
  slippagePct: 0.05,
};

export const DEFAULT_RISK: RiskParams = { stopLossPct: 0, takeProfitPct: 0 };

export const STRATEGY_META: Record<
  StrategyId,
  { name: string; emoji: string; summary: string; color: string }
> = {
  buy_hold: {
    name: "매수 후 보유",
    emoji: "🧺",
    summary: "첫날 사서 끝까지 들고 간다. 모든 전략의 비교 기준(벤치마크).",
    color: "var(--chart-3)",
  },
  sma_cross: {
    name: "이동평균 교차",
    emoji: "✂️",
    summary: "단기 평균선이 장기 평균선 위에 있으면 보유, 아래로 내려가면 매도.",
    color: "var(--chart-1)",
  },
  momentum: {
    name: "모멘텀",
    emoji: "🚀",
    summary: "최근 N일 수익률이 플러스면 보유. 오르는 종목은 계속 오른다는 가정.",
    color: "var(--chart-2)",
  },
  rsi_reversion: {
    name: "RSI 역추세",
    emoji: "🎯",
    summary: "과매도(RSI 낮음)에 사서 과매수(RSI 높음)에 판다. 박스권에 강함.",
    color: "var(--chart-4)",
  },
  breakout: {
    name: "신고가 돌파",
    emoji: "⚡",
    summary: "N일 신고가를 넘으면 매수, M일 신저가를 깨면 매도 (터틀 방식).",
    color: "var(--chart-5)",
  },
};

/* ── 지표 ───────────────────────────────────────── */

/** 단순 이동평균. 기간 미달 구간은 NaN */
export function sma(values: number[], period: number): number[] {
  const out = new Array<number>(values.length).fill(Number.NaN);
  if (period <= 0) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

/** Wilder RSI. 기간 미달 구간은 NaN */
export function rsi(values: number[], period: number): number[] {
  const out = new Array<number>(values.length).fill(Number.NaN);
  if (period <= 0 || values.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(d, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-d, 0)) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

/** 직전 n개 구간(현재 제외)의 최댓값 */
function priorMax(values: number[], i: number, n: number): number {
  if (i < n) return Number.NaN;
  let m = -Infinity;
  for (let k = i - n; k < i; k++) m = Math.max(m, values[k]);
  return m;
}

/** 직전 n개 구간(현재 제외)의 최솟값 */
function priorMin(values: number[], i: number, n: number): number {
  if (i < n) return Number.NaN;
  let m = Infinity;
  for (let k = i - n; k < i; k++) m = Math.min(m, values[k]);
  return m;
}

/* ── 신호 ───────────────────────────────────────── */

/**
 * 각 봉의 종가 시점에서 "보유하고 싶은지" (목표 포지션) 를 계산한다.
 * 결과[i] 는 i일 종가까지의 정보만 사용한다.
 */
export function computeTargets(
  bars: Bar[],
  strategy: StrategyId,
  p: StrategyParams,
): boolean[] {
  const closes = bars.map((b) => b.close);
  const n = bars.length;
  const target = new Array<boolean>(n).fill(false);

  switch (strategy) {
    case "buy_hold":
      target.fill(true);
      break;
    case "sma_cross": {
      const f = sma(closes, p.fast);
      const s = sma(closes, p.slow);
      for (let i = 0; i < n; i++) {
        target[i] = !Number.isNaN(f[i]) && !Number.isNaN(s[i]) && f[i] > s[i];
      }
      break;
    }
    case "momentum":
      for (let i = p.lookback; i < n; i++) {
        target[i] = closes[i] / closes[i - p.lookback] - 1 > 0;
      }
      break;
    case "rsi_reversion": {
      const r = rsi(closes, p.rsiPeriod);
      let holding = false;
      for (let i = 0; i < n; i++) {
        if (!Number.isNaN(r[i])) {
          if (!holding && r[i] <= p.rsiBuy) holding = true;
          else if (holding && r[i] >= p.rsiSell) holding = false;
        }
        target[i] = holding;
      }
      break;
    }
    case "breakout": {
      const highs = bars.map((b) => b.high);
      const lows = bars.map((b) => b.low);
      let holding = false;
      for (let i = 0; i < n; i++) {
        const hi = priorMax(highs, i, p.breakoutN);
        const lo = priorMin(lows, i, p.exitN);
        if (!holding && !Number.isNaN(hi) && closes[i] > hi) holding = true;
        else if (holding && !Number.isNaN(lo) && closes[i] < lo) holding = false;
        target[i] = holding;
      }
      break;
    }
  }
  return target;
}

/* ── 엔진 ───────────────────────────────────────── */

/** 날짜 오름차순 정렬 + 비정상 봉 제거 */
export function normalizeBars(bars: Bar[]): Bar[] {
  return bars
    .filter((b) => b.close > 0 && b.open > 0)
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function runBacktest(input: Bar[], config: BacktestConfig): BacktestReport {
  const bars = normalizeBars(input);
  const { costs, risk, initialCapital } = config;
  const targets = computeTargets(bars, config.strategy, config.params);

  const comm = costs.commissionPct / 100;
  const tax = costs.taxPct / 100;
  const slip = costs.slippagePct / 100;

  let cash = initialCapital;
  let qty = 0;
  let entryPrice = 0;
  let entryDate = "";
  let entryIndex = 0;
  let entryCost = 0;
  /** 손절/익절로 청산된 경우, 신호가 한 번 꺼질 때까지 재진입 금지 */
  let lockout = false;
  /** t일 종가에 결정된, t+1일 시가에 실행할 주문 */
  let pending: { side: "buy" | "sell"; reason: Trade["reason"] } | null = null;

  const trades: Trade[] = [];
  const equity: EquityPoint[] = [];
  let peak = initialCapital;
  let daysInPosition = 0;
  const firstClose = bars[0]?.close ?? 0;

  const closePosition = (i: number, rawPrice: number, reason: Trade["reason"]) => {
    const price = rawPrice * (1 - slip);
    const gross = qty * price;
    const proceeds = gross - gross * comm - gross * tax;
    cash += proceeds;
    const pnl = proceeds - entryCost;
    trades.push({
      entryDate,
      entryPrice,
      exitDate: bars[i].date,
      exitPrice: price,
      quantity: qty,
      pnl,
      returnPct: entryCost > 0 ? (pnl / entryCost) * 100 : 0,
      holdingDays: i - entryIndex,
      reason,
    });
    qty = 0;
  };

  for (let i = 0; i < bars.length; i++) {
    const bar = bars[i];

    // 1) 전일 결정된 주문을 오늘 시가에 체결
    if (pending) {
      if (pending.side === "buy" && qty === 0) {
        const price = bar.open * (1 + slip);
        const shares = Math.floor(cash / (price * (1 + comm)));
        if (shares > 0) {
          const cost = shares * price * (1 + comm);
          cash -= cost;
          qty = shares;
          entryPrice = price;
          entryDate = bar.date;
          entryIndex = i;
          entryCost = cost;
        }
      } else if (pending.side === "sell" && qty > 0) {
        closePosition(i, bar.open, pending.reason);
      }
      pending = null;
    }

    // 2) 오늘 종가 기준 신호 판단 → 내일 시가 주문 예약
    const want = targets[i];
    if (!want) lockout = false;
    if (qty > 0) {
      const change = (bar.close / entryPrice - 1) * 100;
      if (risk.stopLossPct > 0 && change <= -risk.stopLossPct) {
        pending = { side: "sell", reason: "stop_loss" };
        lockout = true;
      } else if (risk.takeProfitPct > 0 && change >= risk.takeProfitPct) {
        pending = { side: "sell", reason: "take_profit" };
        lockout = true;
      } else if (!want) {
        pending = { side: "sell", reason: "signal" };
      }
    } else if (want && !lockout) {
      pending = { side: "buy", reason: "signal" };
    }

    if (qty > 0) daysInPosition++;
    const value = cash + qty * bar.close;
    peak = Math.max(peak, value);
    equity.push({
      date: bar.date,
      close: bar.close,
      equity: value,
      benchmark: firstClose > 0 ? (initialCapital * bar.close) / firstClose : initialCapital,
      drawdownPct: peak > 0 ? (value / peak - 1) * 100 : 0,
      inPosition: qty > 0,
    });
  }

  // 3) 기간 종료 시 보유분은 마지막 종가로 평가 청산 (거래 기록용)
  if (qty > 0 && bars.length > 0) {
    const last = bars.length - 1;
    closePosition(last, bars[last].close, "end");
    const lastPoint = equity[equity.length - 1];
    lastPoint.equity = cash;
    lastPoint.drawdownPct = peak > 0 ? (cash / Math.max(peak, cash) - 1) * 100 : 0;
  }

  return {
    config,
    equity,
    trades,
    metrics: computeMetrics(equity, trades, initialCapital, daysInPosition),
  };
}

export function computeMetrics(
  equity: EquityPoint[],
  trades: Trade[],
  initialCapital: number,
  daysInPosition: number,
): BacktestMetrics {
  const finalEquity = equity.length ? equity[equity.length - 1].equity : initialCapital;
  const totalReturn = finalEquity / initialCapital - 1;
  const days = Math.max(equity.length - 1, 1);
  const cagr = finalEquity > 0 ? Math.pow(finalEquity / initialCapital, 252 / days) - 1 : -1;

  const rets: number[] = [];
  for (let i = 1; i < equity.length; i++) {
    const prev = equity[i - 1].equity;
    if (prev > 0) rets.push(equity[i].equity / prev - 1);
  }
  const mean = rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : 0;
  const variance = rets.length > 1
    ? rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length - 1)
    : 0;
  const std = Math.sqrt(variance);
  const sharpe = std > 0 ? (mean / std) * Math.sqrt(252) : 0;

  const mdd = equity.reduce((m, p) => Math.min(m, p.drawdownPct), 0);
  const wins = trades.filter((t) => t.pnl > 0);
  const grossWin = wins.reduce((a, t) => a + t.pnl, 0);
  const grossLoss = trades.filter((t) => t.pnl < 0).reduce((a, t) => a - t.pnl, 0);
  const lastBench = equity.length ? equity[equity.length - 1].benchmark : initialCapital;

  return {
    finalEquity,
    totalReturnPct: totalReturn * 100,
    cagrPct: cagr * 100,
    mddPct: mdd,
    sharpe,
    winRatePct: trades.length ? (wins.length / trades.length) * 100 : 0,
    tradeCount: trades.length,
    avgTradePct: trades.length
      ? trades.reduce((a, t) => a + t.returnPct, 0) / trades.length
      : 0,
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0,
    exposurePct: equity.length ? (daysInPosition / equity.length) * 100 : 0,
    benchmarkReturnPct: (lastBench / initialCapital - 1) * 100,
  };
}

/** 모든 전략을 같은 데이터/비용으로 돌려 비교한다 */
export function compareStrategies(
  bars: Bar[],
  base: Omit<BacktestConfig, "strategy">,
): BacktestReport[] {
  return (Object.keys(STRATEGY_META) as StrategyId[]).map((strategy) =>
    runBacktest(bars, { ...base, strategy }),
  );
}

/* ── 학습용 샘플 시세 ───────────────────────────── */

/** 결정적 의사난수 (mulberry32) */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 학습용 가상 일봉을 생성한다 (상승/하락/횡보 국면이 번갈아 나타남).
 * 실제 시세가 아니며, 화면에 반드시 "샘플 데이터" 로 표시해야 한다.
 */
export function generateSampleBars(
  seed = 7,
  count = 500,
  startPrice = 50_000,
  startDate = "2024-01-02",
): Bar[] {
  const rand = mulberry32(seed);
  const gauss = () => {
    const u = Math.max(rand(), 1e-12);
    const v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const regimes = [
    { drift: 0.0012, vol: 0.016 },
    { drift: -0.0010, vol: 0.022 },
    { drift: 0.0, vol: 0.012 },
  ];
  let regime = regimes[0];
  let left = 60;
  let price = startPrice;
  const bars: Bar[] = [];
  const d = new Date(`${startDate}T00:00:00Z`);

  while (bars.length < count) {
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      if (left-- <= 0) {
        regime = regimes[Math.floor(rand() * regimes.length)];
        left = 30 + Math.floor(rand() * 70);
      }
      const open = price * (1 + gauss() * regime.vol * 0.3);
      const close = open * Math.exp(regime.drift + gauss() * regime.vol);
      const high = Math.max(open, close) * (1 + Math.abs(gauss()) * regime.vol * 0.5);
      const low = Math.min(open, close) * (1 - Math.abs(gauss()) * regime.vol * 0.5);
      bars.push({
        date: d.toISOString().slice(0, 10),
        open: Math.round(open),
        high: Math.round(high),
        low: Math.round(low),
        close: Math.round(close),
        volume: Math.round(100_000 + rand() * 900_000),
      });
      price = close;
    }
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return bars;
}
