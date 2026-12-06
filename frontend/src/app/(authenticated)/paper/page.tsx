"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DEFAULT_LAB_SOURCE, useLabBars, type LabSource } from "@/hooks/use-lab-bars";
import { DEFAULT_COSTS, sma, type Bar } from "@/lib/backtest";
import {
  REPLAY_WARMUP,
  createPaperState,
  maxBuyQuantity,
  paperBuy,
  paperEquity,
  paperSell,
  realizedPnl,
  type PaperState,
} from "@/lib/paper";
import { resolveBrokerErrorType } from "@/lib/errors";
import { formatKRW, formatNumber, formatSignedKRW, formatSignedPercent } from "@/lib/format";
import { PageHero } from "@/components/colorful/page-hero";
import { StatTile } from "@/components/colorful/stat-tile";
import { DataSourcePicker } from "@/components/lab/data-source-picker";
import { ErrorState } from "@/components/error-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Gamepad2,
  Wallet,
  TrendingUp,
  Coins,
  Crown,
  StepForward,
  FastForward,
  Play,
  Pause,
  RotateCcw,
  ArrowLeftRight,
  Bot,
  Flag,
} from "lucide-react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function pnlClass(v: number): string {
  if (v > 0) return "text-red-600 dark:text-red-400";
  if (v < 0) return "text-blue-600 dark:text-blue-400";
  return "";
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--popover)",
  color: "var(--popover-foreground)",
  fontSize: 12,
};

/** 현재 커서까지만 보이는 차트 (미래 봉은 숨김) */
function ReplayChart({ bars, state }: { bars: Bar[]; state: PaperState }) {
  const data = useMemo(() => {
    const visible = bars.slice(0, state.cursor + 1);
    const closes = visible.map((b) => b.close);
    const ma5 = sma(closes, 5);
    const ma20 = sma(closes, 20);
    const buys = new Map<string, number>();
    const sells = new Map<string, number>();
    for (const f of state.fills) (f.side === "buy" ? buys : sells).set(f.date, f.price);
    return visible.slice(-120).map((b, idx, arr) => {
      const i = visible.length - arr.length + idx;
      return {
        date: b.date,
        close: b.close,
        ma5: Number.isNaN(ma5[i]) ? undefined : ma5[i],
        ma20: Number.isNaN(ma20[i]) ? undefined : ma20[i],
        buy: buys.get(b.date),
        sell: sells.get(b.date),
      };
    });
  }, [bars, state.cursor, state.fills]);

  return (
    <ResponsiveContainer width="100%" height={320}>
      <ComposedChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} minTickGap={36} fontSize={11} stroke="var(--muted-foreground)" />
        <YAxis domain={["auto", "auto"]} width={60} fontSize={11} stroke="var(--muted-foreground)" tickFormatter={(v: number) => v.toLocaleString()} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v: number, name: string) => [`₩${formatKRW(Math.round(v))}`, name]} />
        <Line type="monotone" dataKey="ma20" name="20일선" stroke="var(--chart-3)" strokeWidth={1.2} dot={false} />
        <Line type="monotone" dataKey="ma5" name="5일선" stroke="var(--chart-4)" strokeWidth={1.2} dot={false} />
        <Line type="monotone" dataKey="close" name="종가" stroke="var(--chart-1)" strokeWidth={2.2} dot={false} isAnimationActive={false} />
        <Scatter dataKey="buy" name="매수" fill="#ef4444" shape="triangle" />
        <Scatter dataKey="sell" name="매도" fill="#3b82f6" shape="diamond" />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

const PRACTICE_MODES = [
  {
    icon: Gamepad2,
    color: "bg-emerald-500",
    title: "① 리플레이 연습 (이 화면)",
    desc: "과거 차트를 하루씩 넘기며 가상 현금으로 사고팔기. 서버 주문 0건.",
    href: null,
  },
  {
    icon: ArrowLeftRight,
    color: "bg-teal-500",
    title: "② 키움 모의투자 주문",
    desc: "키움 모의서버에 직접 주문. 실제 장 시간·호가·체결을 경험.",
    href: "/trade",
  },
  {
    icon: Bot,
    color: "bg-fuchsia-500",
    title: "③ 자동매매 모의 운영",
    desc: "봇이 전략대로 모의계좌에서 스스로 매매. 실거래 전 최종 리허설.",
    href: "/bot",
  },
] as const;

export default function PaperTradingPage() {
  const [source, setSource] = useState<LabSource>(DEFAULT_LAB_SOURCE);
  const [startCash, setStartCash] = useState(10_000_000);
  const [state, setState] = useState<PaperState>(() => createPaperState(10_000_000));
  const [qty, setQty] = useState(10);
  const [playing, setPlaying] = useState(false);
  const costs = DEFAULT_COSTS;

  const { bars, isLoading, error, label, isSample } = useLabBars(source);
  const startCursor = Math.min(REPLAY_WARMUP, Math.max(bars.length - 1, 0));
  const lastIndex = bars.length - 1;
  const finished = bars.length > 0 && state.cursor >= lastIndex;

  // 데이터 소스가 바뀌면 처음부터 다시
  useEffect(() => {
    setPlaying(false);
    setState(createPaperState(startCash, startCursor));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bars]);

  // 자동 재생
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setState((s) => (s.cursor >= lastIndex ? s : { ...s, cursor: s.cursor + 1 }));
    }, 450);
    return () => clearInterval(id);
  }, [playing, lastIndex]);

  useEffect(() => {
    if (finished) setPlaying(false);
  }, [finished]);

  const bar = bars[state.cursor];
  const prev = bars[state.cursor - 1];

  const reset = () => {
    setPlaying(false);
    setState(createPaperState(startCash, startCursor));
  };

  const advance = (n: number) =>
    setState((s) => ({ ...s, cursor: Math.min(s.cursor + n, lastIndex) }));

  const trade = (side: "buy" | "sell", quantity: number) => {
    if (!bar) return;
    const res = side === "buy" ? paperBuy(state, bar, quantity, costs) : paperSell(state, bar, quantity, costs);
    if (!res.ok) {
      toast.error(res.reason);
      return;
    }
    setState(res.state);
    toast.success(`${side === "buy" ? "매수" : "매도"} ${formatNumber(quantity)}주 체결 (가상)`);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 w-full rounded-3xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  const equity = bar ? paperEquity(state, bar.close) : state.cash;
  const totalPct = (equity / state.initialCash - 1) * 100;
  const startBar = bars[startCursor];
  const holdPct = bar && startBar ? (bar.close / startBar.close - 1) * 100 : 0;
  const dayChange = bar && prev ? (bar.close / prev.close - 1) * 100 : 0;
  const progress = lastIndex > startCursor ? ((state.cursor - startCursor) / (lastIndex - startCursor)) * 100 : 0;
  const maxQty = bar ? maxBuyQuantity(state, bar.close, costs) : 0;

  return (
    <div className="space-y-6">
      <PageHero
        icon={Gamepad2}
        eyebrow="2단계 · 연습"
        title="모의매매 연습장"
        description="과거 차트를 하루씩 넘기며 매매 감각을 익혀요. 미래 차트는 가려져 있어요. 모든 거래는 브라우저 안의 가상 거래입니다."
      >
        <Badge className="border-white/30 bg-white/20 text-white">{label}</Badge>
      </PageHero>

      <div className="grid gap-3 md:grid-cols-3">
        {PRACTICE_MODES.map((m) => {
          const body = (
            <div className="flex h-full items-start gap-3 rounded-2xl border bg-card p-4 transition hover:shadow-md">
              <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl text-white", m.color)}>
                <m.icon className="size-4.5" />
              </div>
              <div>
                <div className="text-sm font-semibold">{m.title}</div>
                <div className="text-xs text-muted-foreground">{m.desc}</div>
              </div>
            </div>
          );
          return m.href ? (
            <Link key={m.title} href={m.href}>{body}</Link>
          ) : (
            <div key={m.title}>{body}</div>
          );
        })}
      </div>

      {error ? (
        <ErrorState error={resolveBrokerErrorType(error)} />
      ) : bars.length < REPLAY_WARMUP + 10 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            데이터가 부족합니다. 더 긴 기간이나 다른 종목을 선택하세요.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatTile icon={Wallet} tone="violet" label="평가 자산" value={`₩${formatKRW(Math.round(equity))}`} hint={`현금 ₩${formatKRW(Math.round(state.cash))}`} />
              <StatTile icon={TrendingUp} tone="pink" label="내 수익률" value={formatSignedPercent(totalPct)} valueClassName={pnlClass(totalPct)} />
              <StatTile icon={Coins} tone="amber" label="실현 손익" value={formatSignedKRW(Math.round(realizedPnl(state)))} valueClassName={pnlClass(realizedPnl(state))} />
              <StatTile icon={Crown} tone="cyan" label="그냥 보유했다면" value={formatSignedPercent(holdPct)} valueClassName={pnlClass(holdPct)} hint={totalPct > holdPct ? "🎉 보유보다 잘하고 있어요" : "보유 전략을 이겨보세요"} />
            </div>

            <Card className="card-glow gap-2">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base tabular-nums">
                      {bar?.date}{" "}
                      <span className="ml-1 text-lg font-bold">₩{formatKRW(bar?.close ?? 0)}</span>
                      <span className={cn("ml-2 text-sm", pnlClass(dayChange))}>{formatSignedPercent(dayChange)}</span>
                    </CardTitle>
                    <CardDescription>
                      {isSample ? "학습용 가상 시세" : "실제 과거 시세"} · {state.cursor - startCursor}일째 / {lastIndex - startCursor}일
                    </CardDescription>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => advance(1)} disabled={finished}>
                      <StepForward className="size-3.5" /> 다음 날
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => advance(5)} disabled={finished}>
                      <FastForward className="size-3.5" /> 5일
                    </Button>
                    <Button size="sm" onClick={() => setPlaying((p) => !p)} disabled={finished} className="bg-emerald-600 text-white hover:bg-emerald-700">
                      {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                      {playing ? "멈춤" : "자동"}
                    </Button>
                  </div>
                </div>
                <Progress value={progress} className="mt-2 h-1.5" />
              </CardHeader>
              <CardContent>
                <ReplayChart bars={bars} state={state} />
              </CardContent>
            </Card>

            {finished && (
              <div className="bg-brand flex items-center gap-3 rounded-2xl p-5 text-white">
                <Flag className="size-6" />
                <div className="flex-1">
                  <div className="font-bold">리플레이 완료!</div>
                  <div className="text-sm text-white/90">
                    내 수익률 {formatSignedPercent(totalPct)} vs 보유 {formatSignedPercent(holdPct)} · 거래 {state.fills.length}회
                  </div>
                </div>
                <Button variant="secondary" onClick={reset}>
                  <RotateCcw className="size-3.5" /> 다시 하기
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-4">
            <Card className="card-glow gap-4">
              <CardHeader>
                <CardTitle className="text-base">주문 (가상)</CardTitle>
                <CardDescription>오늘 종가로 체결 · 수수료/세금/슬리피지 반영</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between rounded-xl bg-muted p-3 text-sm">
                  <span className="text-muted-foreground">보유</span>
                  <span className="font-semibold tabular-nums">
                    {formatNumber(state.quantity)}주
                    {state.quantity > 0 && (
                      <span className="ml-1 text-xs text-muted-foreground">@ ₩{formatKRW(Math.round(state.avgPrice))}</span>
                    )}
                  </span>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">수량</Label>
                  <Input type="number" step={1} min={1} value={qty} onChange={(e) => setQty(Math.max(0, Math.floor(Number(e.target.value) || 0)))} className="tabular-nums" />
                  <div className="flex gap-1.5 pt-1">
                    <Button size="xs" variant="outline" onClick={() => setQty(Math.max(1, Math.floor(maxQty / 2)))}>매수 50%</Button>
                    <Button size="xs" variant="outline" onClick={() => setQty(Math.max(1, maxQty))}>매수 최대</Button>
                    <Button size="xs" variant="outline" onClick={() => setQty(Math.max(1, state.quantity))} disabled={!state.quantity}>전량</Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button className="bg-red-500 text-white hover:bg-red-600" onClick={() => trade("buy", qty)} disabled={finished}>
                    매수
                  </Button>
                  <Button className="bg-blue-500 text-white hover:bg-blue-600" onClick={() => trade("sell", qty)} disabled={finished || !state.quantity}>
                    매도
                  </Button>
                </div>
                <div className="text-[11px] text-muted-foreground">최대 매수 가능: {formatNumber(maxQty)}주</div>
              </CardContent>
            </Card>

            <Card className="gap-4">
              <CardHeader>
                <CardTitle className="text-base">데이터 · 초기화</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <DataSourcePicker value={source} onChange={setSource} />
                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">시작 자금 (원)</Label>
                    <Input type="number" step={1_000_000} min={100_000} value={startCash} onChange={(e) => setStartCash(Math.max(100_000, Number(e.target.value) || 0))} className="tabular-nums" />
                  </div>
                  <Button variant="outline" onClick={reset}>
                    <RotateCcw className="size-3.5" /> 초기화
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="gap-2">
              <CardHeader>
                <CardTitle className="text-base">체결 내역</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {state.fills.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">아직 거래가 없어요.</div>
                ) : (
                  <div className="max-h-72 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead>날짜</TableHead>
                          <TableHead>구분</TableHead>
                          <TableHead className="text-right">수량</TableHead>
                          <TableHead className="text-right">손익</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[...state.fills].reverse().map((f, i) => (
                          <TableRow key={i}>
                            <TableCell className="text-xs tabular-nums">{f.date.slice(5)}</TableCell>
                            <TableCell>
                              <Badge className={f.side === "buy" ? "bg-red-500 text-white" : "bg-blue-500 text-white"}>
                                {f.side === "buy" ? "매수" : "매도"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right text-xs tabular-nums">{formatNumber(f.quantity)}</TableCell>
                            <TableCell className={cn("text-right text-xs tabular-nums", pnlClass(f.realized))}>
                              {f.side === "sell" ? formatSignedKRW(Math.round(f.realized)) : "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
