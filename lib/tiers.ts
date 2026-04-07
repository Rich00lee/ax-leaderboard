// 티어 시스템 — 프리셋 선택 가능
// NEXT_PUBLIC_TIER_PRESET 환경변수로 프리셋 선택 (기본: rocket)

export interface TierConfig {
  name: string;
  emoji: string;
  minTokens: number;
  maxTokens: number;
  color: string;
  maxLevel: number;
}

export interface TierResult {
  name: string;
  emoji: string;
  level: number;
  maxLevel: number;
  color: string;
  label: string;
}

// ─── 프리셋: Rocket (우주 발사 테마) ───
const ROCKET_TIERS: TierConfig[] = [
  { name: "조립중", emoji: "🔧", minTokens: 0,               maxTokens: 1_000_000,         color: "#6b7280", maxLevel: 1 },
  { name: "점화",   emoji: "🔥", minTokens: 1_000_000,       maxTokens: 10_000_000,        color: "#ef4444", maxLevel: 3 },
  { name: "이륙",   emoji: "🚀", minTokens: 10_000_000,      maxTokens: 100_000_000,       color: "#f97316", maxLevel: 3 },
  { name: "대기권", emoji: "☁️", minTokens: 100_000_000,     maxTokens: 500_000_000,       color: "#60a5fa", maxLevel: 3 },
  { name: "궤도",   emoji: "🌍", minTokens: 500_000_000,     maxTokens: 2_000_000_000,     color: "#34d399", maxLevel: 3 },
  { name: "탐사",   emoji: "🪐", minTokens: 2_000_000_000,   maxTokens: 10_000_000_000,    color: "#a78bfa", maxLevel: 3 },
  { name: "항성",   emoji: "⭐", minTokens: 10_000_000_000,  maxTokens: 50_000_000_000,    color: "#fbbf24", maxLevel: 3 },
  { name: "은하",   emoji: "🌌", minTokens: 50_000_000_000,  maxTokens: 200_000_000_000,   color: "#ec4899", maxLevel: 3 },
  { name: "초신성", emoji: "💥", minTokens: 200_000_000_000, maxTokens: 1_000_000_000_000, color: "#f0abfc", maxLevel: 3 },
  { name: "빅뱅",   emoji: "💫", minTokens: 1_000_000_000_000, maxTokens: Infinity,        color: "#ffffff", maxLevel: 1 },
];

// ─── 프리셋: Gaming (RPG 레벨 테마) ───
const GAMING_TIERS: TierConfig[] = [
  { name: "Rookie",    emoji: "🎮", minTokens: 0,               maxTokens: 1_000_000,         color: "#6b7280", maxLevel: 1 },
  { name: "Bronze",    emoji: "🥉", minTokens: 1_000_000,       maxTokens: 10_000_000,        color: "#cd7f32", maxLevel: 3 },
  { name: "Silver",    emoji: "🥈", minTokens: 10_000_000,      maxTokens: 100_000_000,       color: "#94a3b8", maxLevel: 3 },
  { name: "Gold",      emoji: "🥇", minTokens: 100_000_000,     maxTokens: 500_000_000,       color: "#fbbf24", maxLevel: 3 },
  { name: "Platinum",  emoji: "💎", minTokens: 500_000_000,     maxTokens: 2_000_000_000,     color: "#60a5fa", maxLevel: 3 },
  { name: "Diamond",   emoji: "💠", minTokens: 2_000_000_000,   maxTokens: 10_000_000_000,    color: "#a78bfa", maxLevel: 3 },
  { name: "Master",    emoji: "👑", minTokens: 10_000_000_000,  maxTokens: 50_000_000_000,    color: "#f97316", maxLevel: 3 },
  { name: "Grand Master", emoji: "🏆", minTokens: 50_000_000_000, maxTokens: 200_000_000_000, color: "#ec4899", maxLevel: 3 },
  { name: "Legend",    emoji: "🌟", minTokens: 200_000_000_000, maxTokens: 1_000_000_000_000, color: "#f0abfc", maxLevel: 3 },
  { name: "Mythic",    emoji: "⚡", minTokens: 1_000_000_000_000, maxTokens: Infinity,        color: "#ffffff", maxLevel: 1 },
];

// ─── 프리셋: Corporate (비즈니스 테마) ───
const CORPORATE_TIERS: TierConfig[] = [
  { name: "Starter",    emoji: "📋", minTokens: 0,               maxTokens: 1_000_000,         color: "#6b7280", maxLevel: 1 },
  { name: "Associate",  emoji: "💼", minTokens: 1_000_000,       maxTokens: 10_000_000,        color: "#0284c7", maxLevel: 3 },
  { name: "Specialist", emoji: "📊", minTokens: 10_000_000,      maxTokens: 100_000_000,       color: "#059669", maxLevel: 3 },
  { name: "Manager",    emoji: "📈", minTokens: 100_000_000,     maxTokens: 500_000_000,       color: "#7c3aed", maxLevel: 3 },
  { name: "Director",   emoji: "🎯", minTokens: 500_000_000,     maxTokens: 2_000_000_000,     color: "#d97706", maxLevel: 3 },
  { name: "VP",         emoji: "🏛️", minTokens: 2_000_000_000,  maxTokens: 10_000_000_000,    color: "#a78bfa", maxLevel: 3 },
  { name: "SVP",        emoji: "⭐", minTokens: 10_000_000_000,  maxTokens: 50_000_000_000,    color: "#fbbf24", maxLevel: 3 },
  { name: "C-Suite",    emoji: "👔", minTokens: 50_000_000_000,  maxTokens: 200_000_000_000,   color: "#ec4899", maxLevel: 3 },
  { name: "President",  emoji: "🏆", minTokens: 200_000_000_000, maxTokens: 1_000_000_000_000, color: "#f0abfc", maxLevel: 3 },
  { name: "Chairman",   emoji: "👑", minTokens: 1_000_000_000_000, maxTokens: Infinity,        color: "#d97706", maxLevel: 1 },
];

// ─── 프리셋 선택 ───
const TIER_PRESETS: Record<string, TierConfig[]> = {
  rocket: ROCKET_TIERS,
  gaming: GAMING_TIERS,
  corporate: CORPORATE_TIERS,
};

const presetKey = process.env.NEXT_PUBLIC_TIER_PRESET || "rocket";
export const TIERS: TierConfig[] = TIER_PRESETS[presetKey] || ROCKET_TIERS;

export function getTier(totalTokens: number): TierResult {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    const tier = TIERS[i];
    if (totalTokens >= tier.minTokens) {
      let level = 1;
      if (tier.maxLevel > 1 && tier.maxTokens !== Infinity) {
        const range = tier.maxTokens - tier.minTokens;
        const progress = totalTokens - tier.minTokens;
        level = Math.min(tier.maxLevel, Math.floor((progress / range) * tier.maxLevel) + 1);
      }
      return {
        name: tier.name,
        emoji: tier.emoji,
        level,
        maxLevel: tier.maxLevel,
        color: tier.color,
        label: tier.maxLevel > 1 ? `${tier.name} ${level}` : tier.name,
      };
    }
  }
  const fallback = TIERS[0];
  return { name: fallback.name, emoji: fallback.emoji, level: 1, maxLevel: 1, color: fallback.color, label: fallback.name };
}
