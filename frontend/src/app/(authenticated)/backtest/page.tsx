"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DEFAULT_LAB_SOURCE, useLabBars, type LabSource } from "@/hooks/use-lab-bars";
import {
  DEFAULT_COSTS,
  DEFAULT_PARAMS,
  DEFAULT_RISK,
  STRATEGY_META,
  compareStrategies,
  type BacktestReport,
  type CostParams,
  type RiskParams,
  type StrategyId,
  type StrategyParams,
} from "@/lib/backtest";
import { resolveBrokerErrorType } from "@/lib/errors";
import { formatKRW, formatSignedPercent } from "@/lib/format";
import { PageHero } from "@/components/colorful/page-hero";
import { StatTile } from "@/components/colorful/stat-tile";
import { DataSourcePicker } from "@/components/lab/data-source-picker";
import { ErrorState } from "@/components/error-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FlaskConical,
  TrendingUp,
  CalendarRange,
  TrendingDown,
  Gauge,
  Trophy,
  Repeat,
  Info,
  Crown,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

const STRATEGY_IDS = Object.keys(STRATEGY_META) as StrategyId[];

/** 수익=빨강, 손실=파랑 (국내 관례) */
function pnlClass(v: number): string {
  if (v > 0) return "text-red-600 dark:text-red-400";
  if (v < 0) return "text-blue-600 dark:text-blue-400";
  return "";
}

function NumField({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  suffix?: string;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="relative">
        <Input
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? value : 0}
          step={step}
          min={min}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v) && v >= min) onChange(v);
          }}
          className={cn("tabular-nums", suffix && "pr-8")}
        />
        {suffix && (
          <span className="pointer-events-none absolute top-2 right-2.5 text-xs text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

function StrategyParamsFields({
  strategy,
  params,
  setParams,
}: {
  strategy: StrategyId;
  params: StrategyParams;
  setParams: (p: StrategyParams) => void;
}) {
  const set = (k: keyof StrategyParams) => (v: number) =>
    setParams({ ...params, [k]: Math.max(1, Math.round(v)) });
  switch (strategy) {
    case "sma_cross":
      return (
        <div className="grid grid-cols-2 gap-3">
          <NumField label="단기 이평 (일)" value={params.fast} onChange={set("fast")} min={1} />
          <NumField label="장기 이평 (일)" value={params.slow} onChange={set("slow")} min={2} />
        </div>
      );
    case "momentum":
      return <NumField label="관찰 기간 (일)" value={params.lookback} onChange={set("lookback")} min={1} />;
    case "rsi_reversion":
      return (
        <div className="grid grid-cols-3 gap-3">
          <NumField label="RSI 기간" value={params.rsiPeriod} onChange={set("rsiPeriod")} min={2} />
          <NumField label="매수 ≤" value={params.rsiBuy} onChange={set("rsiBuy")} min={1} />
          <NumField label="매도 ≥" value={params.rsiSell} onChange={set("rsiSell")} min={1} />
        </div>
      );
    case "breakout":
      return (
        <div className="grid grid-cols-2 gap-3">
          <NumField label="진입: N일 신고가" value={params.breakoutN} onChange={set("breakoutN")} min={2} />
          <NumField label="청산: M일 신저가" value={params.exitN} onChange={set("exitN")} min={2} />
        </div>
      );
    default:
      return (
        <p className="text-xs text-muted-foreground">
          파라미터가 없습니다. 다른 전략과 비교하는 기준선으로 쓰세요.
        </p>
      );
  }
}

function ResultTiles({ report }: { report: BacktestReport }) {
  const m = report.metrics;
  const beat = m.totalReturnPct - m.benchmarkReturnPct;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
      <StatTile
        icon={TrendingUp}
        tone="violet"
        label="총 수익률"
        value={formatSignedPercent(m.totalReturnPct)}
        valueClassName={pnlClass(m.totalReturnPct)}
        hint={`최종 ₩${formatKRW(Math.round(m.finalEquity))}`}
      />
      <StatTile
        icon={Crown}
        tone="amber"
        label="vs 매수 후 보유"
        value={formatSignedPercent(beat)}
        valueClassName={pnlClass(beat)}
        hint={`보유 시 ${formatSignedPercent(m.benchmarkReturnPct)}`}
      />
      <StatTile
        icon={CalendarRange}
        tone="cyan"
        label="연환산 수익률 (CAGR)"
        value={formatSignedPercent(m.cagrPct)}
        valueClassName={pnlClass(m.cagrPct)}
        hint="1년(252거래일) 기준 환산"
      />
      <StatTile
        icon={TrendingDown}
        tone="blue"
        label="최대 낙폭 (MDD)"
        value={`${m.mddPct.toFixed(2)}%`}
        hint="고점 대비 가장 크게 빠진 폭"
      />
      <StatTile
        icon={Gauge}
        tone="pink"
        label="샤프 지수"
        value={m.sharpe.toFixed(2)}
        hint="1 이상이면 위험 대비 양호"
      />
      <StatTile
        icon={Trophy}
        tone="emerald"
        label="승률 · 거래"
        value={`${m.winRatePct.toFixed(0)}%`}
        hint={`${m.tradeCount}회 · 보유비중 ${m.exposurePct.toFixed(0)}%`}
      />
    </div>
  );
}

const shortDate = (d: string) => d.slice(2).replace(/-/g, ".");
const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--popover)",
  color: "var(--popover-foreground)",
  fontSize: 12,
};

function EquityChart({ report }: { report: BacktestReport }) {
  const color = STRATEGY_META[report.config.strategy].color;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={report.equity} margin={{ left: 8, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={40} fontSize={11} stroke="var(--muted-foreground)" />
        <YAxis
          tickFormatter={(v: number) => `${Math.round(v / 10_000).toLocaleString()}만`}
          width={56}
          fontSize={11}
          stroke="var(--muted-foreground)"
          domain={["auto", "auto"]}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v: number, name: string) => [`₩${formatKRW(Math.round(v))}`, name]}
        />
        <Area type="monotone" dataKey="benchmark" name="매수 후 보유" stroke="var(--chart-3)" strokeDasharray="5 4" fill="none" strokeWidth={1.5} dot={false} />
        <Area type="monotone" dataKey="equity" name={STRATEGY_META[report.config.strategy].name} stroke={color} fill="url(#eqFill)" strokeWidth={2.5} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function DrawdownChart({ report }: { report: BacktestReport }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={report.equity} margin={{ left: 8, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="ddFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0} />
            <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.5} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={40} fontSize={11} stroke="var(--muted-foreground)" />
        <YAxis tickFormatter={(v: number) => `${v.toFixed(0)}%`} width={44} fontSize={11} stroke="var(--muted-foreground)" />
        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v.toFixed(2)}%`, "낙폭"]} />
        <Area type="monotone" dataKey="drawdownPct" stroke="var(--chart-2)" fill="url(#ddFill)" strokeWidth={1.5} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function PriceSignalChart({ report }: { report: BacktestReport }) {
  const data = useMemo(() => {
    const buys = new Map(report.trades.map((t) => [t.entryDate, t.entryPrice]));
    const sells = new Map(
      report.trades.filter((t) => t.reason !== "end").map((t) => [t.exitDate, t.exitPrice]),
    );
    return report.equity.map((p) => ({
      date: p.date,
      close: p.close,
      buy: buys.get(p.date),
      sell: sells.get(p.date),
    }));
  }, [report]);
  return (
    <ResponsiveContainer width="100%" height={280}>
      <ComposedChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={40} fontSize={11} stroke="var(--muted-foreground)" />
        <YAxis domain={["auto", "auto"]} width={60} fontSize={11} stroke="var(--muted-foreground)" tickFormatter={(v: number) => v.toLocaleString()} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v: number, name: string) => [`₩${formatKRW(Math.round(v))}`, name]} />
        <Line type="monotone" dataKey="close" name="종가" stroke="var(--chart-1)" strokeWidth={1.8} dot={false} />
        <Scatter dataKey="buy" name="매수" fill="#ef4444" shape="triangle" />
        <Scatter dataKey="sell" name="매도" fill="#3b82f6" shape="diamond" />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function ComparisonTable({
  reports,
  selected,
  onSelect,
}: {
  reports: BacktestReport[];
  selected: StrategyId;
  onSelect: (s: StrategyId) => void;
}) {
  const best = Math.max(...reports.map((r) => r.metrics.totalReturnPct));
  const maxAbs = Math.max(1, ...reports.map((r) => Math.abs(r.metrics.totalReturnPct)));
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>전략</TableHead>
          <TableHead className="min-w-40">총 수익률</TableHead>
          <TableHead className="text-right">MDD</TableHead>
          <TableHead className="text-right">샤프</TableHead>
          <TableHead className="text-right">승률</TableHead>
          <TableHead className="text-right">거래</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reports.map((r) => {
          const meta = STRATEGY_META[r.config.strategy];
          const m = r.metrics;
          const width = (Math.abs(m.totalReturnPct) / maxAbs) * 100;
          return (
            <TableRow
              key={r.config.strategy}
              onClick={() => onSelect(r.config.strategy)}
              className={cn("cursor-pointer", selected === r.config.strategy && "bg-violet-500/10")}
            >
              <TableCell className="font-medium">
                <span className="mr-1.5">{meta.emoji}</span>
                {meta.name}
                {m.totalReturnPct === best && (
                  <Badge className="ml-2 bg-amber-500 text-white">1위</Badge>
                )}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", m.totalReturnPct >= 0 ? "bg-red-500" : "bg-blue-500")}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                  <span className={cn("w-16 text-right text-xs font-semibold tabular-nums", pnlClass(m.totalReturnPct))}>
                    {formatSignedPercent(m.totalReturnPct)}
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-right tabular-nums">{m.mddPct.toFixed(1)}%</TableCell>
              <TableCell className="text-right tabular-nums">{m.sharpe.toFixed(2)}</TableCell>
              <TableCell className="text-right tabular-nums">{m.winRatePct.toFixed(0)}%</TableCell>
              <TableCell className="text-right tabular-nums">{m.tradeCount}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

const REASON_LABEL: Record<string, string> = {
  signal: "신호",
  stop_loss: "손절",
  take_profit: "익절",
  end: "기간 종료",
};

function TradesTable({ report }: { report: BacktestReport }) {
  if (!report.trades.length) {
    return <div className="p-6 text-center text-sm text-muted-foreground">거래가 발생하지 않았습니다.</div>;
  }
  return (
    <div className="max-h-96 overflow-auto">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>매수일</TableHead>
            <TableHead>매도일</TableHead>
            <TableHead className="text-right">매수가</TableHead>
            <TableHead className="text-right">매도가</TableHead>
            <TableHead className="text-right">보유일</TableHead>
            <TableHead className="text-right">수익률</TableHead>
            <TableHead>사유</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {report.trades.map((t, i) => (
            <TableRow key={i}>
              <TableCell className="tabular-nums">{t.entryDate}</TableCell>
              <TableCell className="tabular-nums">{t.exitDate}</TableCell>
              <TableCell className="text-right tabular-nums">{formatKRW(Math.round(t.entryPrice))}</TableCell>
              <TableCell className="text-right tabular-nums">{formatKRW(Math.round(t.exitPrice))}</TableCell>
              <TableCell className="text-right tabular-nums">{t.holdingDays}</TableCell>
              <TableCell className={cn("text-right font-semibold tabular-nums", pnlClass(t.returnPct))}>
                {formatSignedPercent(t.returnPct)}
              </TableCell>
              <TableCell>
                <Badge variant="outline">{REASON_LABEL[t.reason]}</Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default function BacktestLabPage() {
  const [source, setSource] = useState<LabSource>(DEFAULT_LAB_SOURCE);
  const [strategy, setStrategy] = useState<StrategyId>("sma_cross");
  const [params, setParams] = useState<StrategyParams>(DEFAULT_PARAMS);
  const [costs, setCosts] = useState<CostParams>(DEFAULT_COSTS);
  const [risk, setRisk] = useState<RiskParams>(DEFAULT_RISK);
  const [capital, setCapital] = useState(10_000_000);

  const { bars, isLoading, error, label, isSample } = useLabBars(source);

  const reports = useMemo(
    () =>
      bars.length >= 30
        ? compareStrategies(bars, { params, costs, risk, initialCapital: Math.max(capital, 100_000) })
        : [],
    [bars, params, costs, risk, capital],
  );
  const report = reports.find((r) => r.config.strategy === strategy);

  return (
    <div className="space-y-6">
      <PageHero
        icon={FlaskConical}
        eyebrow="1단계 · 연구"
        title="백테스트 랩"
        description="과거 시세로 전략을 시험해 봅니다. 값을 바꾸면 즉시 다시 계산돼요. 주문은 전혀 나가지 않습니다."
      >
        <Badge className="border-white/30 bg-white/20 text-white">{label}</Badge>
        <Badge className="border-white/30 bg-white/20 text-white">{bars.length}거래일</Badge>
      </PageHero>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── 설정 ── */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="card-glow gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="flex size-6 items-center justify-center rounded-full bg-violet-500 text-xs font-bold text-white">1</span>
                데이터 고르기
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DataSourcePicker value={source} onChange={setSource} />
            </CardContent>
          </Card>

          <Card className="card-glow gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="flex size-6 items-center justify-center rounded-full bg-pink-500 text-xs font-bold text-white">2</span>
                전략 고르기
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-2">
                {STRATEGY_IDS.map((id) => {
                  const meta = STRATEGY_META[id];
                  const active = id === strategy;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setStrategy(id)}
                      className={cn(
                        "flex items-start gap-3 rounded-xl border p-3 text-left transition",
                        active ? "border-transparent ring-2" : "hover:bg-muted",
                      )}
                      style={
                        active
                          ? { background: `color-mix(in oklch, ${meta.color} 14%, transparent)`, boxShadow: `0 0 0 2px ${meta.color}` }
                          : undefined
                      }
                    >
                      <span className="text-xl leading-none">{meta.emoji}</span>
                      <span>
                        <span className="block text-sm font-semibold">{meta.name}</span>
                        <span className="block text-xs text-muted-foreground">{meta.summary}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <StrategyParamsFields strategy={strategy} params={params} setParams={setParams} />
            </CardContent>
          </Card>

          <Card className="card-glow gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="flex size-6 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">3</span>
                자금 · 비용 · 리스크
              </CardTitle>
              <CardDescription>국내 주식 기본값: 수수료 0.015%, 거래세 0.18%</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <NumField label="초기 자금" value={capital} onChange={setCapital} step={1_000_000} suffix="원" />
              </div>
              <NumField label="수수료" value={costs.commissionPct} step={0.005} suffix="%" onChange={(v) => setCosts({ ...costs, commissionPct: v })} />
              <NumField label="매도 거래세" value={costs.taxPct} step={0.01} suffix="%" onChange={(v) => setCosts({ ...costs, taxPct: v })} />
              <NumField label="슬리피지" value={costs.slippagePct} step={0.01} suffix="%" onChange={(v) => setCosts({ ...costs, slippagePct: v })} />
              <div />
              <NumField label="손절 (0=미사용)" value={risk.stopLossPct} step={1} suffix="%" onChange={(v) => setRisk({ ...risk, stopLossPct: v })} />
              <NumField label="익절 (0=미사용)" value={risk.takeProfitPct} step={1} suffix="%" onChange={(v) => setRisk({ ...risk, takeProfitPct: v })} />
            </CardContent>
          </Card>
        </div>

        {/* ── 결과 ── */}
        <div className="space-y-4 lg:col-span-8">
          {isSample && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
              <Info className="mt-0.5 size-4 shrink-0" />
              <span>
                지금은 <b>학습용 가상 시세</b>입니다. 실제 성과를 보려면 왼쪽에서 실제 종목을 검색하세요.
              </span>
            </div>
          )}

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-72 w-full rounded-2xl" />
            </div>
          ) : error ? (
            <ErrorState error={resolveBrokerErrorType(error)} />
          ) : !report ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                데이터가 부족합니다 (최소 30거래일 필요).
              </CardContent>
            </Card>
          ) : (
            <>
              <ResultTiles report={report} />

              <Card className="card-glow gap-2">
                <CardHeader>
                  <CardTitle className="text-base">
                    {STRATEGY_META[strategy].emoji} {STRATEGY_META[strategy].name} 결과
                  </CardTitle>
                  <CardDescription>신호는 당일 종가로 판단하고 다음 날 시가에 체결합니다.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="equity">
                    <TabsList>
                      <TabsTrigger value="equity">자산 곡선</TabsTrigger>
                      <TabsTrigger value="price">매매 시점</TabsTrigger>
                      <TabsTrigger value="dd">낙폭</TabsTrigger>
                      <TabsTrigger value="trades">거래 내역</TabsTrigger>
                    </TabsList>
                    <TabsContent value="equity" className="pt-3"><EquityChart report={report} /></TabsContent>
                    <TabsContent value="price" className="pt-3"><PriceSignalChart report={report} /></TabsContent>
                    <TabsContent value="dd" className="pt-3"><DrawdownChart report={report} /></TabsContent>
                    <TabsContent value="trades" className="pt-3"><TradesTable report={report} /></TabsContent>
                  </Tabs>
                </CardContent>
              </Card>

              <Card className="card-glow gap-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Repeat className="size-4 text-violet-500" /> 전략 한눈에 비교
                  </CardTitle>
                  <CardDescription>같은 데이터·같은 비용으로 5개 전략을 동시에 돌린 결과. 행을 누르면 위 차트가 바뀝니다.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <ComparisonTable reports={reports} selected={strategy} onSelect={setStrategy} />
                </CardContent>
              </Card>

              <div className="rounded-xl border bg-card p-4 text-xs leading-relaxed text-muted-foreground">
                ⚠️ 과거 성과가 미래 수익을 보장하지 않습니다. 이 랩은 단일 종목 학습용이며, 실제 운영 전략(크로스 모멘텀,
                172종목 주간 리밸런스)의 서버 walk-forward 검증 결과는{" "}
                <Link href="/results" className="font-medium text-violet-600 underline dark:text-violet-400">
                  백테스트 결과
                </Link>
                에서 확인하세요. 다음 단계는{" "}
                <Link href="/paper" className="font-medium text-emerald-600 underline dark:text-emerald-400">
                  모의매매 연습장
                </Link>
                입니다.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
