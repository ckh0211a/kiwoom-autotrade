"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCredentials } from "@/hooks/queries/use-credentials";
import { useResults } from "@/hooks/queries/use-results";
import { useKillSwitchStatus } from "@/hooks/queries/use-kill-switch-status";
import { useStrategyCurrent } from "@/hooks/queries/use-strategy-current";
import { PageHero } from "@/components/colorful/page-hero";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Map,
  CheckCircle2,
  Circle,
  Loader2,
  CircleAlert,
  ArrowRight,
  Lock,
  FlaskConical,
  Gamepad2,
  Bot,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** 수동 체크 항목 저장 키 (브라우저별 편의 저장 — 실패해도 동작) */
const STORAGE_KEY = "roadmap-manual-checks-v1";

type AutoState = "ok" | "fail" | "loading" | "unknown";

interface CheckItem {
  id: string;
  label: string;
  hint: string;
  href?: string;
  /** 자동 판정 항목이면 상태, 수동이면 undefined */
  auto?: AutoState;
}

interface Stage {
  key: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  gradient: string;
  items: CheckItem[];
}

function loadManual(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function saveManual(v: Record<string, boolean>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
  } catch {
    // 저장 불가 환경(시크릿 모드 등) — 무시
  }
}

function autoFrom(isLoading: boolean, isError: boolean, ok: boolean): AutoState {
  if (isLoading) return "loading";
  if (isError) return "unknown";
  return ok ? "ok" : "fail";
}

function StatusIcon({ item, checked }: { item: CheckItem; checked: boolean }) {
  if (item.auto === "loading") return <Loader2 className="size-5 animate-spin text-muted-foreground" />;
  if (item.auto === "unknown") return <CircleAlert className="size-5 text-amber-500" />;
  const done = item.auto ? item.auto === "ok" : checked;
  return done ? (
    <CheckCircle2 className="size-5 text-emerald-500" />
  ) : (
    <Circle className="size-5 text-muted-foreground/50" />
  );
}

export default function RoadmapPage() {
  const credentials = useCredentials();
  const results = useResults();
  const killSwitch = useKillSwitchStatus();
  const strategy = useStrategyCurrent();
  const [manual, setManual] = useState<Record<string, boolean>>({});

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setManual(loadManual()), []);

  const toggle = (id: string) => {
    const next = { ...manual, [id]: !manual[id] };
    setManual(next);
    saveManual(next);
  };

  const active = credentials.data?.find((c) => c.is_active);

  const stages: Stage[] = [
    {
      key: "backtest",
      title: "1단계 · 백테스트",
      subtitle: "과거에 통했는지 확인",
      icon: FlaskConical,
      gradient: "from-cyan-500 to-violet-500",
      items: [
        {
          id: "server-results",
          label: "서버 백테스트 결과가 있다",
          hint: "운영 전략의 공식 검증 리포트",
          href: "/results",
          auto: autoFrom(results.isLoading, results.isError, (results.data?.fileList.length ?? 0) > 0),
        },
        { id: "lab-compare", label: "백테스트 랩에서 전략 5종을 비교해 봤다", hint: "비용·손절 값을 바꿔 보며 차이 체감", href: "/backtest" },
        { id: "lab-real", label: "실제 종목으로도 돌려 봤다", hint: "샘플이 아닌 실제 시세로", href: "/backtest" },
        { id: "understand-mdd", label: "MDD(최대 낙폭)를 견딜 수 있는지 생각해 봤다", hint: "-20%를 보고도 끄지 않을 수 있나요?" },
      ],
    },
    {
      key: "paper",
      title: "2단계 · 모의매매",
      subtitle: "가상 돈으로 리허설",
      icon: Gamepad2,
      gradient: "from-emerald-500 to-cyan-500",
      items: [
        {
          id: "credential",
          label: "키움 API 키가 등록되어 있다",
          hint: "설정 > 브로커 자격증명",
          href: "/settings",
          auto: autoFrom(credentials.isLoading, credentials.isError, !!active),
        },
        {
          id: "mock-key",
          label: "활성 키가 모의투자 키다",
          hint: "실거래 키라면 여기서 멈추고 확인하세요",
          href: "/settings",
          auto: autoFrom(credentials.isLoading, credentials.isError, !!active?.is_mock),
        },
        { id: "replay", label: "모의매매 연습장 리플레이를 1회 완주했다", hint: "보유 전략과 비교해 보기", href: "/paper" },
        { id: "mock-order", label: "키움 모의서버에 주문을 넣고 체결을 확인했다", hint: "트레이딩 화면에서 1주 매수/매도", href: "/trade" },
      ],
    },
    {
      key: "auto",
      title: "3단계 · 자동매매 (모의)",
      subtitle: "봇에게 맡기고 관찰",
      icon: Bot,
      gradient: "from-fuchsia-500 to-amber-500",
      items: [
        {
          id: "strategy-on",
          label: "활성 전략이 지정되어 있다",
          hint: "전략 설정 > 런타임 (현재 cross_momentum 단독)",
          href: "/strategy-config",
          auto: autoFrom(strategy.isLoading, strategy.isError, !!strategy.data && strategy.data.active_strategy !== "none"),
        },
        {
          id: "killswitch",
          label: "킬 스위치가 정상(해제) 상태다",
          hint: "정지 상태면 봇이 주문하지 않습니다",
          href: "/bot",
          auto: autoFrom(killSwitch.isLoading, killSwitch.isError, killSwitch.data?.status === "normal"),
        },
        { id: "limits", label: "1회 주문 한도 · 하루 주문 횟수를 정했다", hint: "전략 설정 > 런타임 예산", href: "/strategy-config" },
        { id: "observe", label: "모의 자동매매를 최소 2주(2회 리밸런스) 관찰했다", hint: "로그·매매 이력·잔고 대조", href: "/bot" },
        { id: "incident", label: "비상 시 킬 스위치 누르는 법을 연습했다", hint: "소프트 정지 → 재개까지", href: "/bot" },
      ],
    },
  ];

  const allItems = stages.flatMap((s) => s.items);
  const isDone = (it: CheckItem) => (it.auto ? it.auto === "ok" : !!manual[it.id]);
  const doneCount = allItems.filter(isDone).length;
  const pct = Math.round((doneCount / allItems.length) * 100);
  const currentStage = stages.findIndex((s) => !s.items.every(isDone));

  return (
    <div className="space-y-6">
      <PageHero
        icon={Map}
        eyebrow="실거래 전 체크리스트"
        title="자동매매 로드맵"
        description="자동 판정 항목은 서버 상태로 확인하고, 나머지는 직접 체크하세요. 체크 표시는 이 브라우저에만 저장됩니다."
      >
        <div className="min-w-56 rounded-2xl bg-white/15 p-3 ring-1 ring-white/25 backdrop-blur">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-white/80">전체 진행률</span>
            <span className="text-2xl font-black">{pct}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-1 text-[11px] text-white/80">
            {doneCount} / {allItems.length} 완료
          </div>
        </div>
      </PageHero>

      <div className="grid gap-5 lg:grid-cols-3">
        {stages.map((stage, si) => {
          const done = stage.items.filter(isDone).length;
          const stagePct = Math.round((done / stage.items.length) * 100);
          const isCurrent = si === currentStage;
          return (
            <Card key={stage.key} className={cn("card-glow gap-0 overflow-hidden pt-0", isCurrent && "ring-2 ring-violet-500/60")}>
              <div className={cn("bg-gradient-to-br p-5 text-white", stage.gradient)}>
                <div className="flex items-center justify-between">
                  <stage.icon className="size-6" />
                  {isCurrent && <Badge className="bg-white/25 text-white">지금 여기</Badge>}
                  {stagePct === 100 && <Badge className="bg-white text-emerald-700">완료 ✓</Badge>}
                </div>
                <div className="mt-3 text-lg font-bold">{stage.title}</div>
                <div className="text-sm text-white/85">{stage.subtitle}</div>
                <Progress value={stagePct} className="mt-3 h-1.5 bg-white/25 [&>div]:bg-white" />
              </div>
              <CardContent className="divide-y px-0">
                {stage.items.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 px-5 py-3">
                    <button
                      type="button"
                      disabled={!!item.auto}
                      onClick={() => toggle(item.id)}
                      aria-label={`${item.label} ${isDone(item) ? "체크 해제" : "체크"}`}
                      className="mt-0.5 disabled:cursor-default"
                    >
                      <StatusIcon item={item} checked={!!manual[item.id]} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                        {item.label}
                        {item.auto && (
                          <Badge variant="outline" className="text-[10px]">
                            {item.auto === "unknown" ? "확인 불가" : "자동"}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">{item.hint}</div>
                    </div>
                    {item.href && (
                      <Link href={item.href} className="text-muted-foreground hover:text-foreground" aria-label={`${item.label} 화면으로 이동`}>
                        <ArrowRight className="size-4" />
                      </Link>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-red-500/30 bg-gradient-to-br from-red-500/10 to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="size-4 text-red-500" /> 4단계 · 실거래 전환 (잠김)
          </CardTitle>
          <CardDescription>
            이 화면에서는 실거래로 전환할 수 없습니다. 위 체크리스트를 모두 마쳐도 자동으로 전환되지 않아요.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>실거래 전환은 다음을 모두 사람이 직접 해야 합니다.</p>
          <ul className="list-inside list-disc space-y-1">
            <li>설정에서 <b>실거래용</b> 키움 API 키를 별도로 등록 (모의 키와 구분)</li>
            <li>운영자 2중 확인 후 전환 — 처음에는 아주 작은 예산(budget)으로 시작</li>
            <li>첫 리밸런스는 반드시 실시간으로 지켜보고, 이상 시 즉시 킬 스위치</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
