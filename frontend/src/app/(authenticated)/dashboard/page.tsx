"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRealtime, type TickData } from "@/hooks/use-realtime";
import { useBalance } from "@/hooks/queries/use-balance";
import { useTradingStatus } from "@/hooks/queries/use-trading-status";
import { useKillSwitchStatus } from "@/hooks/queries/use-kill-switch-status";
import { useStrategyCurrent } from "@/hooks/queries/use-strategy-current";
import { useTradeHistory } from "@/hooks/queries/use-trade-history";
import { resolveBrokerErrorType } from "@/lib/errors";
import {
  formatDate,
  formatKRW,
  formatNumber,
  formatRebalanceDate,
  formatSignedKRW,
  formatSignedPercent,
} from "@/lib/format";
import { ErrorState } from "@/components/error-state";
import { PageHero } from "@/components/colorful/page-hero";
import { StatTile, type Tone } from "@/components/colorful/stat-tile";
import type { AccountBalance } from "@/types/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Wallet,
  PiggyBank,
  CircleDollarSign,
  Percent,
  Package,
  LayoutDashboard,
  Bot,
  ShieldCheck,
  Rocket,
  CalendarClock,
  FlaskConical,
  Gamepad2,
  Map,
  ArrowRight,
  Sparkles,
  History,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { cn } from "@/lib/utils";

function pnlClass(v: number): string {
  if (v > 0) return "text-red-600 dark:text-red-400";
  if (v < 0) return "text-blue-600 dark:text-blue-400";
  return "text-muted-foreground";
}

const BOT_STATUS: Record<string, { label: string; tone: Tone }> = {
  idle: { label: "대기 중", tone: "slate" },
  starting: { label: "시작 중", tone: "amber" },
  running: { label: "실행 중", tone: "emerald" },
  stopping: { label: "정지 중", tone: "amber" },
  crashed: { label: "비정상 종료", tone: "red" },
  waiting_next: { label: "다음 실행 대기", tone: "cyan" },
};

const KILL_STATUS: Record<string, { label: string; tone: Tone; hint: string }> = {
  normal: { label: "정상", tone: "emerald", hint: "주문 가능 상태" },
  soft_stopped: { label: "소프트 정지", tone: "amber", hint: "신규 주문만 차단" },
  hard_stopped: { label: "하드 정지", tone: "red", hint: "모든 주문 차단" },
};

const STRATEGY_LABEL: Record<string, string> = {
  none: "없음",
  cross_momentum: "크로스 모멘텀",
  short_swing: "단기 스윙",
  multi_regime: "멀티 레짐",
};

/* ── 시스템 상태 ── */
function SystemStatusRow() {
  const bot = useTradingStatus();
  const kill = useKillSwitchStatus();
  const strategy = useStrategyCurrent();

  const botInfo = bot.data ? BOT_STATUS[bot.data.status] : undefined;
  const killInfo = kill.data ? KILL_STATUS[kill.data.status] : undefined;
  const nextRebalance = strategy.data?.cross_momentum?.next_rebalance_kst;

  const unknown = (loading: boolean) => (loading ? "확인 중…" : "확인 불가");

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile
        icon={Bot}
        tone={botInfo?.tone ?? "slate"}
        label="자동매매 봇"
        value={botInfo?.label ?? unknown(bot.isLoading)}
        valueClassName="text-xl"
        hint={bot.data?.pid ? `PID ${bot.data.pid}` : "자동매매 화면에서 시작/정지"}
      />
      <StatTile
        icon={ShieldCheck}
        tone={killInfo?.tone ?? "slate"}
        label="킬 스위치"
        value={killInfo?.label ?? unknown(kill.isLoading)}
        valueClassName="text-xl"
        hint={killInfo?.hint}
      />
      <StatTile
        icon={Rocket}
        tone="violet"
        label="활성 전략"
        value={strategy.data ? STRATEGY_LABEL[strategy.data.active_strategy] ?? strategy.data.active_strategy : unknown(strategy.isLoading)}
        valueClassName="text-xl"
        hint={
          strategy.data?.cross_momentum
            ? `${strategy.data.cross_momentum.universe_size}종목 중 ${strategy.data.cross_momentum.n_positions}개 보유 목표`
            : undefined
        }
      />
      <StatTile
        icon={CalendarClock}
        tone="pink"
        label="다음 리밸런스"
        value={nextRebalance ? formatRebalanceDate(nextRebalance).slice(5) : "—"}
        valueClassName="text-xl"
        hint={strategy.data?.cross_momentum ? `주기: ${strategy.data.cross_momentum.rebalance_freq}` : undefined}
      />
    </div>
  );
}

/* ── 3단계 여정 바로가기 ── */
const JOURNEY = [
  { href: "/backtest", icon: FlaskConical, title: "백테스트 랩", desc: "전략을 과거 데이터로 시험", gradient: "from-cyan-500 to-violet-500" },
  { href: "/paper", icon: Gamepad2, title: "모의매매 연습장", desc: "차트 리플레이로 가상 매매", gradient: "from-emerald-500 to-cyan-500" },
  { href: "/roadmap", icon: Map, title: "자동매매 로드맵", desc: "실거래 전 체크리스트", gradient: "from-fuchsia-500 to-amber-500" },
];

function JourneyStrip() {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {JOURNEY.map((j, i) => (
        <Link key={j.href} href={j.href} className="group">
          <div className={cn("relative flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r p-4 text-white shadow-md transition group-hover:-translate-y-0.5 group-hover:shadow-lg", j.gradient)}>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
              <j.icon className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white/80">STEP {i + 1}</div>
              <div className="font-bold">{j.title}</div>
              <div className="truncate text-xs text-white/85">{j.desc}</div>
            </div>
            <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
          </div>
        </Link>
      ))}
    </div>
  );
}

/* ── 잔고 ── */
function BalanceTiles({ balance }: { balance: AccountBalance }) {
  const has = balance.holdings.length > 0;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile icon={Wallet} tone="violet" label="총 평가금액" value={`₩${formatKRW(balance.total_eval)}`} hint="예수금 + 평가금액" />
      <StatTile
        icon={PiggyBank}
        tone="cyan"
        label="주문가능금액"
        value={`₩${formatKRW(balance.available_cash)}`}
        hint={`예수금 ₩${formatKRW(balance.deposit)}${balance.deposit < 0 ? " (정산 중)" : ""}`}
      />
      <StatTile
        icon={CircleDollarSign}
        tone={!has ? "slate" : balance.total_profit >= 0 ? "red" : "blue"}
        label="평가손익"
        value={has ? formatSignedKRW(balance.total_profit) : "—"}
        valueClassName={has ? pnlClass(balance.total_profit) : undefined}
        hint={has ? "보유 종목 합계" : "보유종목 없음"}
      />
      <StatTile
        icon={Percent}
        tone={!has ? "slate" : balance.total_profit_pct >= 0 ? "red" : "blue"}
        label="수익률"
        value={has ? formatSignedPercent(balance.total_profit_pct) : "—"}
        valueClassName={has ? pnlClass(balance.total_profit_pct) : undefined}
        hint={has ? "투자 원금 대비" : "보유종목 없음"}
      />
    </div>
  );
}

const PIE_COLORS = ["var(--chart-1)", "var(--chart-4)", "var(--chart-2)", "var(--chart-3)", "var(--chart-5)", "#f97316", "#14b8a6", "#a855f7"];

function AllocationCard({ balance }: { balance: AccountBalance }) {
  const data = useMemo(() => {
    const rows = balance.holdings
      .map((h) => ({ name: h.name, value: h.eval_amount }))
      .sort((a, b) => b.value - a.value);
    const top = rows.slice(0, 7);
    const rest = rows.slice(7).reduce((a, r) => a + r.value, 0);
    if (rest > 0) top.push({ name: "기타", value: rest });
    if (balance.available_cash > 0) top.push({ name: "현금", value: balance.available_cash });
    return top;
  }, [balance]);
  const total = data.reduce((a, d) => a + d.value, 0);

  return (
    <Card className="card-glow gap-2">
      <CardHeader>
        <CardTitle className="text-base">자산 구성</CardTitle>
        <CardDescription>종목별 평가금액 + 주문가능 현금</CardDescription>
      </CardHeader>
      <CardContent>
        {total <= 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">표시할 자산이 없습니다.</div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">
                  {data.map((d, i) => (
                    <Cell key={d.name} fill={d.name === "현금" ? "var(--muted-foreground)" : PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--popover)", fontSize: 12 }}
                  formatter={(v: number, n: string) => [`₩${formatKRW(v)} (${((v / total) * 100).toFixed(1)}%)`, n]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
              {data.map((d, i) => (
                <div key={d.name} className="flex items-center gap-1.5 text-xs">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: d.name === "현금" ? "var(--muted-foreground)" : PIE_COLORS[i % PIE_COLORS.length] }}
                  />
                  <span className="truncate">{d.name}</span>
                  <span className="ml-auto text-muted-foreground tabular-nums">{((d.value / total) * 100).toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

const AVATAR_COLORS = ["bg-violet-500", "bg-pink-500", "bg-cyan-500", "bg-amber-500", "bg-emerald-500", "bg-fuchsia-500", "bg-sky-500"];

function HoldingsTable({ holdings, ticks }: { holdings: AccountBalance["holdings"]; ticks: Map<string, TickData> }) {
  if (!holdings.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Package />
          </EmptyMedia>
          <EmptyTitle>보유 종목이 없습니다</EmptyTitle>
          <EmptyDescription>매수 주문을 실행하면 보유 종목이 표시됩니다.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>종목</TableHead>
          <TableHead className="text-right">수량</TableHead>
          <TableHead className="text-right">평균가</TableHead>
          <TableHead className="text-right">현재가</TableHead>
          <TableHead className="text-right">평가금액</TableHead>
          <TableHead className="text-right">손익</TableHead>
          <TableHead className="text-right">수익률</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {holdings.map((h, i) => {
          const liveTick = ticks.get(h.symbol);
          return (
            <TableRow key={h.symbol}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <div className={cn("flex size-8 items-center justify-center rounded-lg text-xs font-bold text-white", AVATAR_COLORS[i % AVATAR_COLORS.length])}>
                    {h.name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-medium">{h.name}</div>
                    <div className="text-xs text-muted-foreground">{h.symbol}</div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="text-right font-medium tabular-nums">{formatNumber(h.quantity)}</TableCell>
              <TableCell className="text-right tabular-nums">₩{formatKRW(h.avg_price)}</TableCell>
              <TableCell className="text-right font-medium tabular-nums">
                {liveTick ? (
                  <span className={pnlClass(liveTick.change ?? 0)}>₩{formatKRW(liveTick.price)}</span>
                ) : (
                  `₩${formatKRW(h.current_price)}`
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">₩{formatKRW(h.eval_amount)}</TableCell>
              <TableCell className={cn("text-right font-medium tabular-nums", pnlClass(h.profit))}>{formatSignedKRW(h.profit)}</TableCell>
              <TableCell className="text-right">
                <Badge
                  variant="outline"
                  className={
                    h.profit_pct > 0
                      ? "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
                      : h.profit_pct < 0
                        ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        : ""
                  }
                >
                  {formatSignedPercent(h.profit_pct)}
                </Badge>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function RecentTrades() {
  const { data, isLoading } = useTradeHistory();
  const rows = (data ?? []).slice(0, 6);
  return (
    <Card className="card-glow gap-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <History className="size-4 text-pink-500" /> 최근 매매
        </CardTitle>
        <CardDescription>봇이 남긴 최근 주문·체결 기록</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
        ) : rows.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">아직 매매 기록이 없습니다.</div>
        ) : (
          rows.map((t) => {
            const isBuy = t.side.toLowerCase().includes("buy") || t.side === "매수";
            return (
              <div key={t.id} className="flex items-center gap-3 rounded-xl border p-2.5">
                <Badge className={isBuy ? "bg-red-500 text-white" : "bg-blue-500 text-white"}>{isBuy ? "매수" : "매도"}</Badge>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium tabular-nums">
                    {t.symbol} · {formatNumber(t.filled_quantity || t.quantity)}주
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{formatDate(t.created_at)} · {t.event_type}</div>
                </div>
                {t.is_mock && <Badge variant="outline" className="text-[10px]">모의</Badge>}
              </div>
            );
          })
        )}
        <Button asChild variant="ghost" size="sm" className="w-full">
          <Link href="/bot">전체 보기 <ArrowRight className="size-3.5" /></Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function BalanceSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}

/* ── Main Page ── */
export default function DashboardPage() {
  const { data: balance, isLoading, error } = useBalance();
  const holdingSymbols = useMemo(() => balance?.holdings.map((h) => h.symbol) ?? [], [balance]);
  const { ticks, isConnected } = useRealtime(holdingSymbols);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <PageHero
        icon={LayoutDashboard}
        eyebrow="Kiwoom AutoTrade"
        title="대시보드"
        description="계좌, 봇, 전략 상태를 한눈에. 처음이라면 시작 가이드부터 보세요."
      >
        <Button asChild variant="secondary">
          <Link href="/guide">
            <Sparkles className="size-4" /> 시작 가이드
          </Link>
        </Button>
      </PageHero>

      <SystemStatusRow />
      <JourneyStrip />

      {isLoading ? (
        <BalanceSkeleton />
      ) : error ? (
        <ErrorState error={resolveBrokerErrorType(error)} />
      ) : balance ? (
        <>
          <BalanceTiles balance={balance} />
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="card-glow gap-0 overflow-hidden pb-0 lg:col-span-2">
              <CardHeader className="border-b pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">보유 종목</CardTitle>
                    <CardDescription>
                      {balance.holdings.length > 0 ? `${balance.holdings.length}개 종목 보유 중` : "보유 종목 없음"}
                    </CardDescription>
                  </div>
                  {isConnected && (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                      실시간
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <HoldingsTable holdings={balance.holdings} ticks={ticks} />
              </CardContent>
            </Card>
            <div className="space-y-6">
              <AllocationCard balance={balance} />
            </div>
          </div>
        </>
      ) : null}

      <RecentTrades />
    </div>
  );
}
