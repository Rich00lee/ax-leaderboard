"use client";

import { useState } from "react";
import { formatTokens } from "@/lib/pricing";
import type { EventStatus } from "@/lib/event";

interface EventEntry {
  name: string;
  event: EventStatus;
}

interface EventBannerProps {
  entries: EventEntry[];
}

const EVENT_PANEL_ID = "rocket-booster-event-panel";

export default function EventBanner({ entries }: EventBannerProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const newRegistrations = entries.filter((entry) => entry.event.isNewRegistration);
  const tierUpgrades = entries.filter((entry) => entry.event.tierUpgradeQualifies);
  const dessertAchievers = entries.filter((entry) => entry.event.usageReward === "dessert");
  const drinkAchievers = entries.filter((entry) => entry.event.usageReward === "drink");
  const achieverCount = newRegistrations.length + tierUpgrades.length + dessertAchievers.length + drinkAchievers.length;

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[rgba(17,24,39,0.92)] p-4">
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={EVENT_PANEL_ID}
        onClick={() => setIsExpanded((prev) => !prev)}
        className="flex w-full items-start justify-between gap-4 text-left"
      >
        <div>
          <p
            className="text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Event
          </p>
          <h2
            className="mt-1 text-base font-extrabold text-[var(--text-primary)]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            4월 로켓 부스터 이벤트
          </h2>
          <p
            className="mt-1 text-xs text-[var(--text-muted)]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            2026.04.01 - 04.30 · 현재 달성 항목 {achieverCount}건
          </p>
        </div>
        <span
          className="mt-1 text-xs uppercase text-[var(--neon-cyan)]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {isExpanded ? "접기" : "보기"}
        </span>
      </button>

      {isExpanded && (
        <div id={EVENT_PANEL_ID} className="mt-4 space-y-4">
          <div className="grid gap-2 sm:grid-cols-3">
            <TrackRow
              title="신규 등록"
              detail="대시보드 첫 등록"
              reward="🍰 리치 픽 디저트"
            />
            <TrackRow
              title="레벨업"
              detail="1티어 이상 승급 + 궤도 이상"
              reward="🍰 리치 픽 디저트"
            />
            <TrackRow
              title="월간 사용량"
              detail="100M 이상 음료, 1.0B 이상 디저트+음료"
              reward="운영 참고용 보상 규칙"
            />
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-4">
            <p
              className="text-[10px] tracking-[0.2em] uppercase text-[var(--text-muted)]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              달성 현황
            </p>

            <div className="mt-3 space-y-3">
              <AchieverSection
                title="신규 등록"
                achievers={newRegistrations.map((entry) => ({
                  name: entry.name,
                  detail: "등록 완료",
                }))}
              />
              <AchieverSection
                title="레벨업"
                achievers={tierUpgrades.map((entry) => ({
                  name: entry.name,
                  detail: `${entry.event.baselineTierEmoji} ${entry.event.baselineTierName} → ${entry.event.currentTierEmoji} ${entry.event.currentTierName}`,
                }))}
              />
              <AchieverSection
                title="월간 사용량"
                achievers={[
                  ...dessertAchievers.map((entry) => ({
                    name: entry.name,
                    detail: `${formatTokens(entry.event.aprilTokens)} (🍰+☕)`,
                  })),
                  ...drinkAchievers.map((entry) => ({
                    name: entry.name,
                    detail: `${formatTokens(entry.event.aprilTokens)} (☕)`,
                  })),
                ]}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TrackRow({
  title,
  detail,
  reward,
}: {
  title: string;
  detail: string;
  reward: string;
}) {
  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-3">
      <p
        className="text-[11px] font-bold text-[var(--text-primary)]"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {title}
      </p>
      <p
        className="mt-1 text-[11px] text-[var(--text-muted)]"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {detail}
      </p>
      <p
        className="mt-2 text-[10px] text-[var(--neon-emerald)]"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {reward}
      </p>
    </div>
  );
}

function AchieverSection({
  title,
  achievers,
}: {
  title: string;
  achievers: { name: string; detail: string }[];
}) {
  return (
    <div>
      <p
        className="text-[11px] font-bold text-[var(--text-secondary)]"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {title}
      </p>
      {achievers.length === 0 ? (
        <p
          className="mt-1 text-[11px] text-[var(--text-muted)]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          아직 달성자가 없습니다
        </p>
      ) : (
        <div className="mt-1 space-y-1">
          {achievers.map((achiever) => (
            <p
              key={`${title}-${achiever.name}-${achiever.detail}`}
              className="text-[11px]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              <span className="text-[var(--text-primary)]">{achiever.name}</span>
              <span className="text-[var(--text-muted)]"> · {achiever.detail}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
