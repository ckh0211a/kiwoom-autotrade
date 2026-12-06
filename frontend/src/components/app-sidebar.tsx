"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Bot,
  BarChart3,
  Settings,
  Workflow,
  Settings2,
  BrainCircuit,
  Sparkles,
  FlaskConical,
  Gamepad2,
  Map,
  type LucideIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  /** 아이콘 배경 색 */
  color: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "홈",
    items: [
      { title: "대시보드", href: "/dashboard", icon: LayoutDashboard, color: "bg-violet-500" },
      { title: "시작 가이드", href: "/guide", icon: Sparkles, color: "bg-pink-500" },
      { title: "자동매매 로드맵", href: "/roadmap", icon: Map, color: "bg-amber-500" },
    ],
  },
  {
    label: "① 연구 · 백테스트",
    items: [
      { title: "백테스트 랩", href: "/backtest", icon: FlaskConical, color: "bg-cyan-500" },
      { title: "백테스트 결과", href: "/results", icon: BarChart3, color: "bg-sky-500" },
    ],
  },
  {
    label: "② 연습 · 모의매매",
    items: [
      { title: "모의매매 연습장", href: "/paper", icon: Gamepad2, color: "bg-emerald-500" },
      { title: "트레이딩 (모의주문)", href: "/trade", icon: ArrowLeftRight, color: "bg-teal-500" },
    ],
  },
  {
    label: "③ 운영 · 자동매매",
    items: [
      { title: "자동매매", href: "/bot", icon: Bot, color: "bg-fuchsia-500" },
      { title: "전략 설정", href: "/strategy-config", icon: Settings2, color: "bg-purple-500" },
      { title: "전략 흐름", href: "/strategy", icon: Workflow, color: "bg-indigo-500" },
      { title: "LLM 결정", href: "/decisions", icon: BrainCircuit, color: "bg-rose-500" },
    ],
  },
  {
    label: "시스템",
    items: [{ title: "설정", href: "/settings", icon: Settings, color: "bg-slate-500" }],
  },
];

/** "/strategy" 가 "/strategy-config" 에 매칭되지 않도록 경계까지 비교 */
function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="bg-brand flex size-9 items-center justify-center rounded-xl text-sm font-black text-white shadow-md shadow-violet-500/30">
            K
          </div>
          <div className="flex flex-col">
            <span className="text-brand text-sm font-extrabold leading-none">키움 자동매매</span>
            <span className="mt-0.5 text-[10px] leading-tight text-muted-foreground">
              Kiwoom AutoTrade
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {NAV_GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActivePath(pathname, item.href)}
                      tooltip={item.title}
                    >
                      <Link href={item.href}>
                        <span
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-md text-white",
                            item.color,
                          )}
                        >
                          <item.icon className="size-3" />
                        </span>
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-4">
        <div className="rounded-xl bg-gradient-to-br from-violet-500/10 via-pink-500/10 to-amber-500/10 p-3 text-[11px] leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">백테스트 → 모의매매 → 자동매매</span>
          <br />
          순서대로 검증한 뒤 실거래를 고려하세요.
        </div>
        <div className="text-[10px] text-muted-foreground/60">v0.2.0</div>
      </SidebarFooter>
    </Sidebar>
  );
}
