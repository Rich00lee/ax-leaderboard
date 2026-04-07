"use client";

import Link from "next/link";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PeriodTabs from "@/components/PeriodTabs";
import LeaderboardTable from "@/components/LeaderboardTable";
import TierUpCelebration from "@/components/TierUpCelebration";
import EventBanner from "@/components/EventBanner";
import { formatTokens } from "@/lib/pricing";
import { TIERS, getTier } from "@/lib/tiers";
import type { LeaderboardPayload } from "@/lib/leaderboard-data";
import type { Period } from "@/lib/leaderboard";
import { APP_CONFIG } from "@/lib/config";

const CACHE_TTL_MS = 60_000;
const POLL_INTERVAL_MS = 60_000;

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return "데이터 없음";
  const now = Date.now();
  const diff = now - new Date(dateStr).getTime();
  if (diff < 0) return "방금 전";

  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "방금 전";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}일 전`;
  const months = Math.floor(days / 30);
  return `${months}개월 전`;
}

function getPeriodLabel(period: Period): string {
  switch (period) {
    case "daily":
      return "일간";
    case "weekly":
      return "주간";
    case "monthly":
      return "월간";
    case "all":
      return "전체";
    default:
      return period;
  }
}

interface LeaderboardClientProps {
  currentUserId: string;
  initialPayload: LeaderboardPayload;
  initialPeriod: Period;
}

export default function LeaderboardClient({
  currentUserId,
  initialPayload,
  initialPeriod,
}: LeaderboardClientProps) {
  const router = useRouter();
  const [selectedPeriod, setSelectedPeriod] = useState<Period>(initialPeriod);
  const [displayPeriod, setDisplayPeriod] = useState<Period>(initialPeriod);
  const [payload, setPayload] = useState(initialPayload);
  const [error, setError] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ emoji: string; label: string } | null>(null);
  const [refreshingPeriod, setRefreshingPeriod] = useState<Period | null>(null);
  const cacheRef = useRef(
    new Map<Period, { payload: LeaderboardPayload; fetchedAt: number }>([
      [initialPeriod, { payload: initialPayload, fetchedAt: Date.now() }],
    ])
  );
  const selectedPeriodRef = useRef(initialPeriod);

  useEffect(() => {
    selectedPeriodRef.current = selectedPeriod;
  }, [selectedPeriod]);

  const cachePayload = useCallback((period: Period, nextPayload: LeaderboardPayload) => {
    cacheRef.current.set(period, { payload: nextPayload, fetchedAt: Date.now() });
  }, []);

  const applyPayload = useCallback((period: Period, nextPayload: LeaderboardPayload) => {
    cachePayload(period, nextPayload);
    setPayload(nextPayload);
    setDisplayPeriod(period);
    setError(null);
  }, [cachePayload]);

  const fetchPeriod = useCallback(async (period: Period) => {
    setRefreshingPeriod(period);

    try {
      const response = await fetch(`/api/leaderboard?period=${period}`, { cache: "no-store" });
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        throw new Error("leaderboard fetch failed");
      }

      const nextPayload = (await response.json()) as LeaderboardPayload;
      if (selectedPeriodRef.current !== period) {
        cachePayload(period, nextPayload);
        return;
      }

      applyPayload(period, nextPayload);
    } catch {
      setError("데이터를 불러오는데 실패했습니다. 다시 시도해주세요.");
    } finally {
      setRefreshingPeriod((current) => (current === period ? null : current));
    }
  }, [applyPayload, cachePayload, router]);

  useEffect(() => {
    const me = payload.leaderboard.find((entry) => entry.user_id === currentUserId);
    if (!me) return;

    const currentTier = getTier(me.cumulative_tokens);
    const storageKey = `tier_${currentUserId}`;
    const prevMinTokens = localStorage.getItem(storageKey);

    if (prevMinTokens !== null) {
      const prevMin = Number(prevMinTokens);
      const currentMin = TIERS.find((tier) => tier.name === currentTier.name)?.minTokens ?? 0;
      const prevLevel = Number(localStorage.getItem(`tier_level_${currentUserId}`) || "0");
      if (currentMin > prevMin || (currentMin === prevMin && currentTier.level > prevLevel)) {
        setCelebration({ emoji: currentTier.emoji, label: currentTier.label });
      }
    }

    const currentMinTokens = TIERS.find((tier) => tier.name === currentTier.name)?.minTokens ?? 0;
    localStorage.setItem(storageKey, String(currentMinTokens));
    localStorage.setItem(`tier_level_${currentUserId}`, String(currentTier.level));
  }, [currentUserId, payload.leaderboard]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!document.hidden) {
        void fetchPeriod(selectedPeriod);
      }
    }, POLL_INTERVAL_MS);

    function handleVisibilityChange() {
      if (!document.hidden) {
        void fetchPeriod(selectedPeriod);
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchPeriod, selectedPeriod]);

  function handlePeriodSelect(period: Period) {
    if (period === selectedPeriod) return;

    startTransition(() => {
      setSelectedPeriod(period);
      setRefreshingPeriod(period);
    });

    const cached = cacheRef.current.get(period);
    if (!cached) {
      void fetchPeriod(period);
      return;
    }

    applyPayload(period, cached.payload);
    if (Date.now() - cached.fetchedAt >= CACHE_TTL_MS) {
      void fetchPeriod(period);
    } else {
      setRefreshingPeriod(null);
    }
  }

  const data = payload.leaderboard;
  const activeUsers = data.filter((entry) => entry.total_tokens > 0);
  const totalTokens = data.reduce((sum, entry) => sum + entry.total_tokens, 0);
  const me = data.find((entry) => entry.user_id === currentUserId) ?? null;
  const myRank = me ? data.findIndex((entry) => entry.user_id === currentUserId) + 1 : null;
  const hasEventEntries = data.some((entry) => entry.event !== null);
  const isRefreshing = refreshingPeriod !== null;

  return (
    <>
      {celebration && (
        <TierUpCelebration
          emoji={celebration.emoji}
          label={celebration.label}
          onClose={() => setCelebration(null)}
        />
      )}

      <main className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
        <div className="animate-fadeInUp mb-8">
          <div className="flex flex-col gap-4 mb-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[var(--neon-cyan)] to-[var(--neon-purple)] flex items-center justify-center text-lg font-bold opacity-90">
                ⚡
              </div>
              <div>
                <h1
                  className="text-xl sm:text-2xl sm:text-3xl font-extrabold tracking-wider uppercase glow-cyan"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Leaderboard
                </h1>
                <p
                  className="text-xs text-[var(--text-muted)] tracking-widest uppercase"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {payload.april_fools ? "🙃 less is more · 절약왕 랭킹" : APP_CONFIG.subtitle}
                </p>
              </div>
            </div>

            <div className="hidden sm:flex flex-wrap gap-3">
              <Link
                href="/profile"
                className="text-xs text-[var(--text-muted)] hover:text-[var(--neon-cyan)] transition-colors duration-200"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                [프로필]
              </Link>
              <Link
                href="/settings"
                className="text-xs text-[var(--text-muted)] hover:text-[var(--neon-cyan)] transition-colors duration-200"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                [설정]
              </Link>
            </div>
          </div>

          <div className="h-px bg-gradient-to-r from-transparent via-[var(--neon-cyan)] to-transparent opacity-30" />
        </div>

        <div className="mb-6 animate-fadeInUp" style={{ animationDelay: "0.05s" }}>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <PeriodTabs
              selected={selectedPeriod}
              pendingPeriod={refreshingPeriod}
              onSelect={handlePeriodSelect}
            />
            <div className="flex flex-wrap gap-2" style={{ fontFamily: "var(--font-mono)" }}>
              <StatusChip label="기준" value={getPeriodLabel(displayPeriod)} accent="var(--neon-cyan)" />
              <StatusChip label="마지막 수집" value={formatRelativeTime(payload.last_updated)} accent="var(--neon-emerald)" />
              <StatusChip label="활동" value={`${activeUsers.length}/${data.length || 0}`} accent="var(--neon-purple)" />
              <StatusChip label="내 순위" value={myRank ? `${myRank}위` : "기록 없음"} accent="var(--neon-gold)" />
              {isRefreshing && (
                <StatusChip label="상태" value="업데이트 중" accent="var(--neon-emerald)" />
              )}
            </div>
          </div>
        </div>

        {data.length > 0 && (
          <div className="mb-6 animate-fadeInUp flex flex-wrap gap-2" style={{ animationDelay: "0.1s", fontFamily: "var(--font-mono)" }}>
            <MetricStrip label="총 참여" value={`${data.length}명`} />
            <MetricStrip label="활동 인원" value={`${activeUsers.length}명`} />
            <MetricStrip label="총 토큰" value={formatTokens(totalTokens)} />
            <MetricStrip label="내 토큰" value={me ? formatTokens(me.total_tokens) : "0"} />
          </div>
        )}

        {payload.april_fools && (
          <div className="mb-6 animate-fadeInUp rounded-xl bg-gradient-to-r from-[rgba(255,200,0,0.08)] to-[rgba(255,100,200,0.08)] border border-yellow-500/20 p-4">
            <p className="text-sm font-bold" style={{ fontFamily: "var(--font-display)" }}>
              오늘의 챌린지: <span className="text-yellow-400">절약왕</span>
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1" style={{ fontFamily: "var(--font-mono)" }}>
              토큰을 가장 적게 쓴 사람이 1등으로 계산됩니다.
            </p>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-[rgba(255,50,100,0.08)] border border-[var(--neon-pink)] text-center animate-fadeInUp">
            <p className="text-sm text-[var(--neon-pink)] mb-3" style={{ fontFamily: "var(--font-mono)" }}>
              {error}
            </p>
            <button
              onClick={() => void fetchPeriod(selectedPeriod)}
              className="px-4 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]
                         text-xs font-bold tracking-wider uppercase text-[var(--text-secondary)]
                         hover:border-[var(--neon-pink)] transition-all duration-200"
              style={{ fontFamily: "var(--font-display)" }}
            >
              다시 시도
            </button>
          </div>
        )}

        <section className="animate-fadeInUp" style={{ animationDelay: "0.15s" }} aria-label="리더보드">
          <LeaderboardTable
            data={data}
            period={displayPeriod}
            currentUserId={currentUserId}
          />
        </section>

        {hasEventEntries && (
          <section className="mt-6 animate-fadeInUp" style={{ animationDelay: "0.2s" }} aria-label="이벤트 현황">
            <EventBanner
              entries={data
                .filter((entry) => entry.event)
                .map((entry) => ({ name: entry.name, event: entry.event! }))}
            />
          </section>
        )}

        <div className="mt-8 animate-fadeInUp" style={{ animationDelay: "0.25s" }}>
          <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4">
            <p
              className="text-[10px] text-[var(--text-muted)] tracking-widest uppercase mb-3"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              🚀 로켓 등급 기준 (누적 토큰)
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {TIERS.map((tier) => (
                <span
                  key={tier.name}
                  className="text-[11px] flex items-center gap-1"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  <span>{tier.emoji}</span>
                  <span style={{ color: tier.color }}>{tier.name}</span>
                  <span className="text-[var(--text-muted)]">
                    {tier.minTokens === 0 ? "~1M" : formatTokens(tier.minTokens)}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 text-center animate-fadeInUp" style={{ animationDelay: "0.3s" }}>
          <p
            className="text-[10px] text-[var(--text-muted)] tracking-widest"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            <span className="uppercase">last sync</span>{" · "}
            <span>{formatRelativeTime(payload.last_updated)}</span>{" · "}
            <span className="uppercase">tokens across all projects</span>
          </p>
        </div>
      </main>
    </>
  );
}

function StatusChip({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="rounded-full border border-[var(--border-subtle)] bg-[rgba(15,23,42,0.7)] px-3 py-1.5 text-[10px] tracking-[0.18em] uppercase text-[var(--text-muted)]">
      <span>{label}</span>
      <span className="mx-2 text-[var(--text-muted)]">·</span>
      <span style={{ color: accent }}>{value}</span>
    </div>
  );
}

function MetricStrip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-muted)]">
      <span className="mr-2 uppercase tracking-[0.18em]">{label}</span>
      <span className="font-semibold text-[var(--text-primary)]">{value}</span>
    </div>
  );
}
