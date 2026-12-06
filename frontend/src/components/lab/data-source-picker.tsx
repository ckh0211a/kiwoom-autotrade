"use client";

import { useRef, useState } from "react";
import { useSearchStocks } from "@/hooks/queries/use-search-stocks";
import type { LabSource } from "@/hooks/use-lab-bars";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dices, Search, LineChart } from "lucide-react";
import { cn } from "@/lib/utils";

/** 데이터 소스 선택 — 샘플 시세 / 실제 종목 (키움 일봉, 최대 365일) */
export function DataSourcePicker({
  value,
  onChange,
}: {
  value: LabSource;
  onChange: (next: LabSource) => void;
}) {
  const [q, setQ] = useState("");
  const [days, setDays] = useState(value.kind === "stock" ? value.days : 365);
  const { data: results, isFetching } = useSearchStocks(q);
  const searchRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onChange({ kind: "sample", seed: value.kind === "sample" ? value.seed : 7 })}
          className={cn(
            "flex items-center gap-2 rounded-xl border p-3 text-left text-sm transition",
            value.kind === "sample"
              ? "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/30"
              : "hover:bg-muted",
          )}
        >
          <Dices className="size-4 text-violet-500" />
          <div>
            <div className="font-semibold">샘플 시세</div>
            <div className="text-[11px] text-muted-foreground">로그인/API 없이 연습</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => searchRef.current?.focus()}
          className={cn(
            "flex items-center gap-2 rounded-xl border p-3 text-left text-sm transition",
            value.kind === "stock"
              ? "border-cyan-500 bg-cyan-500/10 ring-2 ring-cyan-500/30"
              : "hover:bg-muted",
          )}
        >
          <LineChart className="size-4 text-cyan-500" />
          <div>
            <div className="font-semibold">실제 종목</div>
            <div className="text-[11px] text-muted-foreground">키움 일봉 (아래에서 검색)</div>
          </div>
        </button>
      </div>

      {value.kind === "sample" && (
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">시나리오 #{value.seed}</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onChange({ kind: "sample", seed: Math.floor(Math.random() * 9000) + 1 })}
          >
            <Dices className="size-3.5" /> 다른 시나리오
          </Button>
        </div>
      )}

      <div className="space-y-1.5">
        <Label className="text-xs">종목 검색 (이름 또는 6자리 코드)</Label>
        <div className="relative">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            ref={searchRef}
            value={q}
            onChange={(e) => setQ(e.target.value.trim())}
            placeholder="예: 삼성전자, 005930"
            className="pl-8"
          />
        </div>
        {q && (
          <div className="max-h-44 overflow-auto rounded-lg border bg-card">
            {isFetching && <div className="p-2 text-xs text-muted-foreground">검색 중…</div>}
            {!isFetching && (results?.length ?? 0) === 0 && (
              <div className="p-2 text-xs text-muted-foreground">
                결과가 없습니다. 로그인/종목 DB 상태를 확인하세요.
              </div>
            )}
            {results?.map((r) => (
              <button
                key={r.symbol}
                type="button"
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => {
                  onChange({ kind: "stock", symbol: r.symbol, name: r.name, days });
                  setQ("");
                }}
              >
                <span className="font-medium">{r.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{r.symbol}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {value.kind === "stock" && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-cyan-500/10 p-3 text-sm">
          <div>
            <div className="font-semibold">{value.name}</div>
            <div className="text-xs text-muted-foreground tabular-nums">{value.symbol}</div>
          </div>
          <Select
            value={String(days)}
            onValueChange={(v) => {
              const d = Number(v);
              setDays(d);
              onChange({ ...value, days: d });
            }}
          >
            <SelectTrigger size="sm" className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="120">최근 120일</SelectItem>
              <SelectItem value="250">최근 250일</SelectItem>
              <SelectItem value="365">최근 365일</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
