"use client";

import Link from "next/link";
import { PageHero } from "@/components/colorful/page-hero";
import { TONE_CLASSES, type Tone } from "@/components/colorful/stat-tile";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Rocket,
  CalendarClock,
  ShieldCheck,
  Landmark,
  BrainCircuit,
  FlaskConical,
  KeyRound,
  Database,
  Calculator,
  ShieldAlert,
  Send,
  ClipboardCheck,
  LayoutDashboard,
  ArrowRight,
  Gamepad2,
  Bot,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CORE_FEATURES: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  oneLine: string;
  detail: string;
}[] = [
  {
    icon: Rocket,
    tone: "violet",
    title: "크로스 모멘텀 전략",
    oneLine: "요즘 잘 나가는 종목으로 매주 갈아타기",
    detail:
      "코스피·코스닥 약 172종목을 최근 수익률로 줄 세운 뒤 상위 20%만 보유합니다. 순위에서 빠진 종목은 팔고, 새로 들어온 종목은 삽니다.",
  },
  {
    icon: CalendarClock,
    tone: "pink",
    title: "자동 스케줄",
    oneLine: "매주 금요일 14:55, 알아서 리밸런스",
    detail:
      "한국거래소 휴장일을 미리 알고 건너뛰며, 매도 대금이 들어오는 T+2 결제도 고려해 다음 주문 금액을 계산합니다.",
  },
  {
    icon: ShieldCheck,
    tone: "emerald",
    title: "겹겹이 안전장치",
    oneLine: "문제가 생기면 즉시 멈춘다",
    detail:
      "킬 스위치(신규 주문만 정지 / 전체 정지), 1회 최대 주문금액, 하루 주문 횟수 제한, 장 시간 외 주문 차단, 낙폭 가드가 기본으로 켜져 있습니다.",
  },
  {
    icon: Landmark,
    tone: "amber",
    title: "증권사 잔고가 기준",
    oneLine: "가짜 숫자는 절대 쓰지 않는다",
    detail:
      "보유 종목과 현금은 항상 키움 계좌에서 직접 읽습니다. 조회가 실패하면 그럴듯한 값으로 메우지 않고 오류를 그대로 보여 줍니다.",
  },
  {
    icon: BrainCircuit,
    tone: "cyan",
    title: "AI는 조언만, 결정은 사람이",
    oneLine: "AI 제안은 승인해야만 반영",
    detail:
      "LLM과 AI 헤지펀드 실험실이 매수 보류·매도 검토 같은 의견을 낼 수 있지만, 'LLM 결정' 화면에서 사람이 승인하기 전에는 주문에 쓰이지 않습니다.",
  },
  {
    icon: FlaskConical,
    tone: "blue",
    title: "백테스트로 먼저 검증",
    oneLine: "과거에 통했는지부터 확인",
    detail:
      "운영 전략은 5년치 데이터로 walk-forward(구간을 나눠 반복 검증) 백테스트를 거쳐 채택되었습니다. 여기 백테스트 랩에서 직접 실험도 해 볼 수 있어요.",
  },
  {
    icon: KeyRound,
    tone: "red",
    title: "기본은 모의투자",
    oneLine: "진짜 돈은 마지막 단계에서만",
    detail:
      "처음 등록하는 API 키는 모의투자가 기본입니다. 실거래 전환은 사용자가 직접 실거래 키를 등록하고 두 번 확인해야만 가능합니다.",
  },
  {
    icon: Database,
    tone: "slate",
    title: "모든 기록이 남는다",
    oneLine: "주문·체결·로그를 전부 저장",
    detail:
      "누가, 언제, 어떤 종목을, 얼마에, 모의인지 실거래인지까지 기록합니다. 매매 이력과 실시간 로그는 '자동매매' 화면에서 볼 수 있어요.",
  },
];

const PIPELINE: { icon: LucideIcon; title: string; desc: string; color: string }[] = [
  { icon: Database, title: "데이터 수집", desc: "일봉·종목 정보", color: "bg-violet-500" },
  { icon: Calculator, title: "신호 계산", desc: "모멘텀 순위", color: "bg-pink-500" },
  { icon: ShieldAlert, title: "리스크 체크", desc: "한도·킬스위치", color: "bg-amber-500" },
  { icon: Send, title: "주문", desc: "키움 REST API", color: "bg-emerald-500" },
  { icon: ClipboardCheck, title: "체결 확인", desc: "잔고와 대조", color: "bg-cyan-500" },
  { icon: LayoutDashboard, title: "대시보드", desc: "결과 확인", color: "bg-blue-500" },
];

const JOURNEY = [
  {
    step: "1",
    icon: FlaskConical,
    title: "백테스트",
    desc: "과거 데이터로 전략이 통했는지 확인",
    href: "/backtest",
    gradient: "from-cyan-500 to-violet-500",
  },
  {
    step: "2",
    icon: Gamepad2,
    title: "모의매매",
    desc: "가상 돈으로 연습하고, 키움 모의서버에서 리허설",
    href: "/paper",
    gradient: "from-emerald-500 to-cyan-500",
  },
  {
    step: "3",
    icon: Bot,
    title: "자동매매",
    desc: "충분히 관찰한 뒤 봇에게 맡기기",
    href: "/roadmap",
    gradient: "from-fuchsia-500 to-amber-500",
  },
];

const GLOSSARY: [string, string][] = [
  ["모멘텀", "오르던 것이 계속 오르는 경향. 최근 수익률이 높은 종목을 고르는 기준."],
  ["리밸런스", "정해진 날 보유 종목을 목표 구성에 맞게 다시 사고파는 것."],
  ["MDD (최대 낙폭)", "가장 높았던 시점 대비 가장 크게 떨어진 비율. 작을수록 마음이 편해요."],
  ["샤프 지수", "감수한 위험 대비 수익. 1 이상이면 괜찮은 편."],
  ["슬리피지", "원하던 가격과 실제 체결 가격의 차이."],
  ["킬 스위치", "비상 정지 버튼. 신규 주문만 막거나(소프트) 모든 동작을 멈춥니다(하드)."],
  ["Walk-forward", "기간을 잘게 나눠 '학습→검증'을 반복하는 백테스트. 과최적화를 줄여 줍니다."],
  ["T+2 결제", "주식을 판 돈이 2영업일 뒤에 실제 현금으로 들어오는 규칙."],
];

const MENU_MAP: { href: string; title: string; desc: string }[] = [
  { href: "/dashboard", title: "대시보드", desc: "계좌 잔고·보유 종목·봇 상태 한눈에" },
  { href: "/backtest", title: "백테스트 랩", desc: "전략 5종을 과거 시세로 즉시 실험" },
  { href: "/results", title: "백테스트 결과", desc: "서버에서 돌린 공식 백테스트 리포트" },
  { href: "/paper", title: "모의매매 연습장", desc: "과거 차트 리플레이로 가상 매매" },
  { href: "/trade", title: "트레이딩", desc: "시세·호가 보고 키움 모의서버에 주문" },
  { href: "/bot", title: "자동매매", desc: "봇 시작/정지, 실시간 로그, 매매 이력" },
  { href: "/strategy-config", title: "전략 설정", desc: "전략 파라미터·예산·한도 조정" },
  { href: "/strategy", title: "전략 흐름", desc: "지금 전략이 무엇을 하려는지 시각화" },
  { href: "/decisions", title: "LLM 결정", desc: "AI 제안을 승인/거절" },
  { href: "/settings", title: "설정", desc: "키움 API 키 등록·관리" },
];

export default function GuidePage() {
  return (
    <div className="space-y-8">
      <PageHero
        icon={Sparkles}
        eyebrow="처음이라면 여기부터"
        title="이 시스템은 무엇을 하나요?"
        description={
          <>
            한 줄 요약: <b>“요즘 강한 종목을 골라 매주 자동으로 갈아타되, 안전장치를 겹겹이 두고, 모의투자로 충분히
            검증한 뒤에만 진짜 돈을 쓴다.”</b>
          </>
        }
      >
        <Button asChild variant="secondary">
          <Link href="/roadmap">
            내 진행 상황 보기 <ArrowRight className="size-4" />
          </Link>
        </Button>
      </PageHero>

      {/* 3단계 여정 */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">🧭 3단계로 진행해요</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {JOURNEY.map((j, i) => (
            <Link key={j.step} href={j.href} className="group relative">
              <div
                className={cn(
                  "relative h-full overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-lg transition group-hover:-translate-y-0.5 group-hover:shadow-xl",
                  j.gradient,
                )}
              >
                <div className="absolute -right-3 -bottom-6 text-8xl font-black text-white/15">{j.step}</div>
                <j.icon className="size-7" />
                <div className="mt-3 text-lg font-bold">
                  {j.step}단계 · {j.title}
                </div>
                <div className="text-sm text-white/90">{j.desc}</div>
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold">
                  바로 가기 <ArrowRight className="size-3.5" />
                </div>
              </div>
              {i < JOURNEY.length - 1 && (
                <ArrowRight className="absolute top-1/2 -right-3.5 z-10 hidden size-5 -translate-y-1/2 text-muted-foreground md:block" />
              )}
            </Link>
          ))}
        </div>
      </section>

      {/* 핵심 기능 */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">✨ 핵심 기능 8가지</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CORE_FEATURES.map((f) => {
            const t = TONE_CLASSES[f.tone];
            return (
              <Card key={f.title} className={cn("card-glow gap-3 bg-gradient-to-br to-transparent", t.ring)}>
                <CardHeader className="gap-3">
                  <div className={cn("flex size-11 items-center justify-center rounded-2xl shadow-md", t.icon)}>
                    <f.icon className="size-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{f.title}</CardTitle>
                    <CardDescription className="mt-1 font-medium text-foreground/80">{f.oneLine}</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-muted-foreground">{f.detail}</CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 동작 흐름 */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">⚙️ 봇이 한 번 매매할 때 일어나는 일</h2>
        <Card className="card-glow">
          <CardContent>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {PIPELINE.map((p, i) => (
                <div key={p.title} className="relative flex flex-col items-center text-center">
                  <div className={cn("flex size-14 items-center justify-center rounded-2xl text-white shadow-lg", p.color)}>
                    <p.icon className="size-6" />
                  </div>
                  <div className="mt-2 text-sm font-semibold">
                    {i + 1}. {p.title}
                  </div>
                  <div className="text-xs text-muted-foreground">{p.desc}</div>
                  {i < PIPELINE.length - 1 && (
                    <ArrowRight className="absolute top-5 -right-3 hidden size-4 text-muted-foreground lg:block" />
                  )}
                </div>
              ))}
            </div>
            <p className="mt-6 rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
              💡 3번 리스크 체크에서 하나라도 걸리면 주문은 나가지 않습니다. 5번에서 증권사 잔고와 내부 기록이 다르면
              증권사 잔고를 믿습니다.
            </p>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 용어 사전 */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">📖 꼭 알아야 할 용어</h2>
          <Card className="gap-0 py-2">
            {GLOSSARY.map(([term, desc], i) => (
              <div key={term} className={cn("flex gap-3 px-5 py-3", i > 0 && "border-t")}>
                <Badge variant="secondary" className="h-fit shrink-0">
                  {term}
                </Badge>
                <span className="text-sm text-muted-foreground">{desc}</span>
              </div>
            ))}
          </Card>
        </section>

        {/* 메뉴 지도 */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">🗺️ 메뉴 지도</h2>
          <Card className="gap-0 py-2">
            {MENU_MAP.map((m, i) => (
              <Link
                key={m.href}
                href={m.href}
                className={cn("flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-muted", i > 0 && "border-t")}
              >
                <div>
                  <div className="text-sm font-semibold">{m.title}</div>
                  <div className="text-xs text-muted-foreground">{m.desc}</div>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </Card>
        </section>
      </div>
    </div>
  );
}
