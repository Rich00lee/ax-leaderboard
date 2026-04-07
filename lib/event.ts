// lib/event.ts — 이벤트 시스템
// 설정은 lib/config.ts의 EVENT_CONFIG에서 관리
import { getTier, TIERS } from "./tiers";
import { EVENT_CONFIG } from "./config";
export { EVENT_CONFIG };

// 티어 업그레이드 자격 기준 (5번째 티어 = 인덱스 4)
const UPGRADE_QUALIFY_MIN_TOKENS = TIERS[4]?.minTokens ?? 500_000_000;

export interface EventStatus {
  isNewRegistration: boolean;
  baselineTierName: string;
  baselineTierEmoji: string;
  currentTierName: string;
  currentTierEmoji: string;
  tierUpgraded: boolean;
  tierUpgradeQualifies: boolean;
  aprilTokens: number;
  usageReward: "dessert" | "drink" | null;
}

/**
 * 이벤트가 현재 활성 상태인지 판단
 */
export function isEventActive(): boolean {
  if (!EVENT_CONFIG.active) return false;
  const now = new Date();
  return now <= new Date(EVENT_CONFIG.eventEnd);
}

/**
 * 이벤트가 표시 기간인지 판단 (신규 등록 트랙 시작일부터)
 */
export function isEventVisible(): boolean {
  if (!EVENT_CONFIG.active) return false;
  const now = new Date();
  return (
    now >= new Date(EVENT_CONFIG.registrationStart) &&
    now <= new Date(EVENT_CONFIG.eventEnd)
  );
}

/**
 * 유저별 이벤트 달성 상태 계산
 */
export function calculateEventStatus(
  createdAt: string,
  baselineTokens: number,
  currentCumulativeTokens: number,
  aprilTokens: number
): EventStatus {
  const registrationDate = new Date(createdAt);
  const registrationStart = new Date(EVENT_CONFIG.registrationStart);
  const isNewRegistration = registrationDate >= registrationStart;

  const baselineTier = getTier(baselineTokens);
  const currentTier = getTier(currentCumulativeTokens);

  const baselineIdx = TIERS.findIndex((t) => t.name === baselineTier.name);
  const currentIdx = TIERS.findIndex((t) => t.name === currentTier.name);
  const tierUpgraded = currentIdx > baselineIdx;
  const tierUpgradeQualifies =
    tierUpgraded && currentIdx > 0 &&
    (TIERS[currentIdx]?.minTokens ?? 0) >= UPGRADE_QUALIFY_MIN_TOKENS;

  let usageReward: "dessert" | "drink" | null = null;
  if (aprilTokens >= EVENT_CONFIG.rewards.dessertThreshold) {
    usageReward = "dessert";
  } else if (aprilTokens >= EVENT_CONFIG.rewards.drinkThreshold) {
    usageReward = "drink";
  }

  return {
    isNewRegistration,
    baselineTierName: baselineTier.name,
    baselineTierEmoji: baselineTier.emoji,
    currentTierName: currentTier.name,
    currentTierEmoji: currentTier.emoji,
    tierUpgraded,
    tierUpgradeQualifies,
    aprilTokens,
    usageReward,
  };
}
