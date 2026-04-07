"use client";

import type { Period } from "@/lib/leaderboard";

const PERIODS = [
  { key: "daily", label: "일간", shortLabel: "1D" },
  { key: "weekly", label: "주간", shortLabel: "1W" },
  { key: "monthly", label: "월간", shortLabel: "1M" },
  { key: "all", label: "전체", shortLabel: "ALL" },
] as const;

interface PeriodTabsProps {
  selected: Period;
  pendingPeriod?: Period | null;
  onSelect: (period: Period) => void;
}

export default function PeriodTabs({ selected, pendingPeriod = null, onSelect }: PeriodTabsProps) {
  return (
    <div
      className="inline-flex gap-1 p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
    >
      {PERIODS.map((p) => {
        const isActive = selected === p.key;
        const isPending = pendingPeriod === p.key;
        return (
          <button
            key={p.key}
            onClick={() => onSelect(p.key)}
            className={`
              relative px-5 py-2 rounded-md text-sm font-semibold tracking-wider uppercase
              transition-all duration-300 ease-out
              ${isActive
                ? "bg-gradient-to-b from-[rgba(0,240,255,0.15)] to-[rgba(0,240,255,0.05)] text-[var(--neon-cyan)] box-glow-cyan"
                : "text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              }
            `}
            style={{ fontFamily: "var(--font-display)", fontSize: "11px" }}
          >
            {isActive && (
              <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[var(--neon-cyan)] rounded-full opacity-60" />
            )}
            <span className="inline-flex items-center gap-1">
              <span className="hidden sm:inline">{p.label}</span>
              <span className="sm:hidden">{p.shortLabel}</span>
              {isPending && (
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-70 animate-pulse" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
