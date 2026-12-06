/**
 * 신규 페이지 스모크 테스트 — 가이드 / 로드맵 / 백테스트 랩 / 모의매매 연습장 / 대시보드.
 * recharts ResponsiveContainer 는 jsdom 에서 크기 0 이므로 렌더 크래시 여부만 본다.
 */
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { TestWrapper } from "./helpers";

// jsdom 에 없는 ResizeObserver 스텁 (recharts ResponsiveContainer 용)
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

vi.mock("next/navigation", () => ({
  usePathname: () => "/guide",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const loadingQuery = { data: undefined, isLoading: true, error: null, isError: false };
const emptyQuery = { data: [], isLoading: false, error: null, isError: false };

vi.mock("@/hooks/queries/use-credentials", () => ({
  useCredentials: () => ({
    data: [{ id: "1", is_mock: true, is_active: true }],
    isLoading: false,
    isError: false,
    error: null,
  }),
}));
vi.mock("@/hooks/queries/use-results", () => ({
  useResults: () => ({
    data: { fileList: [{ filename: "a.json", modified_at: "0" }], resultsMap: new Map() },
    isLoading: false,
    isError: false,
  }),
}));
vi.mock("@/hooks/queries/use-kill-switch-status", () => ({
  useKillSwitchStatus: () => ({ data: { status: "normal", user_id: "u" }, isLoading: false, isError: false }),
}));
vi.mock("@/hooks/queries/use-strategy-current", () => ({
  useStrategyCurrent: () => ({ data: { active_strategy: "cross_momentum", cross_momentum: null }, isLoading: false, isError: false }),
}));
vi.mock("@/hooks/queries/use-trading-status", () => ({
  useTradingStatus: () => ({ data: { status: "idle", pid: null }, isLoading: false, isError: false }),
}));
vi.mock("@/hooks/queries/use-trade-history", () => ({ useTradeHistory: () => emptyQuery }));
vi.mock("@/hooks/queries/use-balance", () => ({ useBalance: () => loadingQuery }));
vi.mock("@/hooks/queries/use-search-stocks", () => ({ useSearchStocks: () => emptyQuery }));
vi.mock("@/hooks/queries/use-daily-chart-range", () => ({ useDailyChartRange: () => loadingQuery }));
vi.mock("@/hooks/use-realtime", () => ({ useRealtime: () => ({ ticks: new Map(), isConnected: false }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import GuidePage from "@/app/(authenticated)/guide/page";
import RoadmapPage from "@/app/(authenticated)/roadmap/page";
import BacktestLabPage from "@/app/(authenticated)/backtest/page";
import PaperTradingPage from "@/app/(authenticated)/paper/page";
import DashboardPage from "@/app/(authenticated)/dashboard/page";

describe("신규 페이지 스모크", () => {
  it("시작 가이드: 핵심 기능 8가지 렌더", () => {
    render(<TestWrapper><GuidePage /></TestWrapper>);
    expect(screen.getByText("핵심 기능 8가지", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("크로스 모멘텀 전략")).toBeInTheDocument();
  });

  it("로드맵: 자동 판정 항목이 서버 상태를 반영하고 실거래 단계는 잠겨 있다", () => {
    render(<TestWrapper><RoadmapPage /></TestWrapper>);
    expect(screen.getByText("활성 키가 모의투자 키다")).toBeInTheDocument();
    expect(screen.getByText(/실거래 전환 \(잠김\)/)).toBeInTheDocument();
  });

  it("백테스트 랩: 샘플 데이터로 결과/비교표 렌더", () => {
    render(<TestWrapper><BacktestLabPage /></TestWrapper>);
    expect(screen.getByText("전략 한눈에 비교", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("학습용 가상 시세", { exact: false })).toBeInTheDocument();
  });

  it("모의매매 연습장: 샘플 데이터로 리플레이 렌더", () => {
    render(<TestWrapper><PaperTradingPage /></TestWrapper>);
    expect(screen.getByText("주문 (가상)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /다음 날/ })).toBeInTheDocument();
  });

  it("대시보드: 시스템 상태 타일 렌더", () => {
    render(<TestWrapper><DashboardPage /></TestWrapper>);
    expect(screen.getByText("킬 스위치")).toBeInTheDocument();
    expect(screen.getByText("크로스 모멘텀")).toBeInTheDocument();
  });
});
