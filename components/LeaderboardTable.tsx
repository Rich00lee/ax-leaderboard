"use client";

import Link from "next/link";
import TokenDetail from "./TokenDetail";
import { formatCost } from "@/lib/pricing";
import { getTier } from "@/lib/tiers";
import type { LeaderboardEntry } from "@/lib/leaderboard";

interface LeaderboardTableProps {
  data: LeaderboardEntry[];
  period: string;
  currentUserId?: string | null;
}

/* 순위별 뱃지 설정 */
const RANK_CONFIG: Record<number, {
  emoji: string;
  glowClass: string;
  barGradient: string;
  nameClass: string;
  badge: string;
}> = {
  1: {
    emoji: "👑",
    glowClass: "box-glow-gold",
    barGradient: "from-[var(--rank-1)] to-[#f59e0b]",
    nameClass: "text-[var(--rank-1)] glow-gold",
    badge: "bg-gradient-to-r from-[rgba(251,191,36,0.1)] to-transparent border-l-2 border-[var(--rank-1)]",
  },
  2: {
    emoji: "⚔️",
    glowClass: "",
    barGradient: "from-[var(--rank-2)] to-[#64748b]",
    nameClass: "text-[var(--rank-2)]",
    badge: "bg-gradient-to-r from-[rgba(148,163,184,0.07)] to-transparent border-l-2 border-[var(--rank-2)]",
  },
  3: {
    emoji: "🛡️",
    glowClass: "",
    barGradient: "from-[var(--rank-3)] to-[#a0522d]",
    nameClass: "text-[var(--rank-3)]",
    badge: "bg-gradient-to-r from-[rgba(205,127,50,0.07)] to-transparent border-l-2 border-[var(--rank-3)]",
  },
};

function getBarWidth(tokens: number, maxTokens: number): number {
  if (maxTokens === 0) return 0;
  return Math.max(8, (tokens / maxTokens) * 100);
}

function RankChange({ value }: { value: number | null }) {
  if (value === null) {
    return (
      <span
        className="text-xs font-bold text-[var(--neon-cyan)]"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        NEW
      </span>
    );
  }
  if (value > 0) {
    return (
      <span
        className="text-xs font-bold text-[var(--neon-emerald)]"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        ▲{value}
      </span>
    );
  }
  if (value < 0) {
    return (
      <span
        className="text-xs font-bold text-[var(--neon-pink)]"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        ▼{Math.abs(value)}
      </span>
    );
  }
  return (
    <span
      className="text-xs text-[var(--text-muted)]"
      style={{ fontFamily: "var(--font-mono)" }}
    >
      —
    </span>
  );
}

export default function LeaderboardTable({
  data,
  period,
  currentUserId,
}: LeaderboardTableProps) {
  if (data.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="text-4xl mb-4 opacity-30">🎮</div>
        <p className="text-[var(--text-muted)] text-sm" style={{ fontFamily: "var(--font-mono)" }}>
          아직 데이터가 없습니다
        </p>
        <p className="text-[var(--text-muted)] text-xs mt-1 mb-4" style={{ fontFamily: "var(--font-mono)" }}>
          설정에서 collector를 실행해주세요
        </p>
        <Link
          href="/settings"
          className="inline-block px-5 py-2.5 rounded-lg bg-gradient-to-r from-[var(--neon-cyan)] to-[var(--neon-purple)]
                     text-xs font-bold tracking-wider uppercase text-white
                     hover:scale-105 transition-transform duration-200 box-glow-cyan"
          style={{ fontFamily: "var(--font-display)" }}
        >
          ⚡ 설정으로 이동
        </Link>
        <div className="mt-3">
          <Link
            href="/setup-guide"
            className="text-xs text-[var(--text-muted)] hover:text-[var(--neon-cyan)] transition-colors"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            처음이신가요? 가이드 보기
          </Link>
        </div>
      </div>
    );
  }

  const maxTokens = data[0]?.total_tokens || 1;

  return (
    <div className="space-y-2">
      {/* 테이블 헤더 */}
      <div
        className="flex items-center px-4 py-2 text-[8px] sm:text-[10px] text-[var(--text-muted)] tracking-widest uppercase"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        <span className="w-14">rank</span>
        <span className="flex-1">player</span>
        <span className="w-28 text-right">tokens</span>
        <span className="w-16 text-right hidden sm:block">sessions</span>
        <span className="w-20 text-right hidden sm:block">cost</span>
        {period !== "all" && (
          <span className="w-14 text-right hidden sm:block">delta</span>
        )}
      </div>

      {/* 데이터 행 */}
      {data.map((entry, idx) => {
        const rank = idx + 1;
        const config = RANK_CONFIG[rank];
        const barWidth = getBarWidth(entry.total_tokens, maxTokens);
        const isTopThree = rank <= 3;
        const isCurrentUser = entry.user_id === currentUserId;
        const tier = getTier(entry.cumulative_tokens);

        return (
          <div
            key={entry.user_id}
            className={`
              group relative flex items-center px-4 py-3 rounded-lg
              transition-all duration-300 ease-out
              hover:bg-[var(--bg-elevated)] hover:scale-[1.01]
              animate-slideInLeft
              ${config?.badge || "bg-[var(--bg-card)] border-l-2 border-transparent"}
              ${isCurrentUser ? "ring-1 ring-[rgba(0,240,255,0.35)] bg-[rgba(0,240,255,0.04)]" : ""}
              ${config?.glowClass || ""}
            `}
            style={{ animationDelay: `${idx * 0.06}s` }}
          >
            {/* 프로그레스 바 배경 */}
            <div className="absolute inset-0 rounded-lg overflow-hidden pointer-events-none">
              <div
                className={`
                  h-full rounded-lg opacity-[0.04] animate-barGrow
                  ${config ? `bg-gradient-to-r ${config.barGradient}` : "bg-gradient-to-r from-[var(--neon-cyan)] to-transparent"}
                `}
                style={{
                  width: `${barWidth}%`,
                  animationDelay: `${idx * 0.06 + 0.3}s`,
                }}
              />
            </div>

            {/* 순위 */}
            <span className="w-14 relative z-10">
              {isTopThree ? (
                <span
                  className={`text-xl ${rank === 1 ? "animate-floatBadge" : ""}`}
                  title={`${rank}위`}
                >
                  {config?.emoji}
                </span>
              ) : (
                <span
                  className="text-sm font-bold text-[var(--text-muted)]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {String(rank).padStart(2, "0")}
                </span>
              )}
            </span>

            {/* 이름 + 티어 */}
            <span
              className={`flex-1 font-bold text-base tracking-wide relative z-10 flex items-center gap-2 ${config?.nameClass || "text-[var(--text-primary)]"}`}
              style={{ fontFamily: "var(--font-body)" }}
            >
              {entry.name}
              {isCurrentUser && (
                <span
                  className="rounded-full border border-[rgba(0,240,255,0.25)] bg-[rgba(0,240,255,0.08)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--neon-cyan)]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  Me
                </span>
              )}
              <span
                className="text-[10px] font-medium px-1.5 py-0.5 rounded-full opacity-80"
                style={{
                  fontFamily: "var(--font-mono)",
                  backgroundColor: `${tier.color}18`,
                  color: tier.color,
                  border: `1px solid ${tier.color}30`,
                }}
                title={`${tier.label} (누적 토큰 기준)`}
              >
                {tier.emoji} {tier.label}
              </span>
            </span>

            {/* 토큰 */}
            <span className="w-28 text-right relative z-10">
              <TokenDetail
                totalTokens={entry.total_tokens}
                inputTokens={entry.input_tokens}
                outputTokens={entry.output_tokens}
                cacheCreationTokens={entry.cache_creation_tokens}
                cacheReadTokens={entry.cache_read_tokens}
              />
            </span>

            {/* 세션 수 */}
            <span
              className="w-16 text-right text-sm text-[var(--text-muted)] relative z-10 hidden sm:block"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {entry.sessions}
            </span>

            {/* 비용 */}
            <span
              className="w-20 text-right text-sm text-[var(--text-secondary)] relative z-10 hidden sm:block"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {formatCost(entry.estimated_cost)}
            </span>

            {/* 순위 변동 */}
            {period !== "all" && (
              <span className="w-14 text-right relative z-10 hidden sm:block">
                <RankChange value={entry.rank_change} />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
