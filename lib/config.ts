// ax-leaderboard 중앙 설정
// 단순 항목: 환경변수로 오버라이드 가능 (.env.local)
// 복잡 항목: 프리셋 선택 (theme, tier)

// ─── 인증 프로바이더 ───
export type AuthProvider = "google" | "github" | "email";

// ─── 앱 설정 (환경변수 오버라이드 가능) ───
export const APP_CONFIG = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "AX Leaderboard",
  title: process.env.NEXT_PUBLIC_APP_TITLE || "AX Leaderboard",
  description: process.env.NEXT_PUBLIC_APP_DESCRIPTION || "AI coding tool usage leaderboard",
  subtitle: process.env.NEXT_PUBLIC_APP_SUBTITLE || "claude code usage",
  locale: process.env.NEXT_PUBLIC_LOCALE || "ko",

  // 로그인 도메인 제한 (쉼표 구분, 빈 값이면 모든 도메인 허용)
  // 예: NEXT_PUBLIC_ALLOWED_DOMAINS=yourcompany.com,partner.com
  allowedDomains: (process.env.NEXT_PUBLIC_ALLOWED_DOMAINS || "")
    .split(",")
    .map((d) => d.trim())
    .filter(Boolean),

  // 인증 프로바이더
  authProvider: (process.env.NEXT_PUBLIC_AUTH_PROVIDER || "google") as AuthProvider,

  // 테마 프리셋
  theme: (process.env.NEXT_PUBLIC_THEME || "cyber") as "cyber" | "minimal" | "corporate",
};

// ─── 이벤트 설정 ───
export const EVENT_CONFIG = {
  title: process.env.NEXT_PUBLIC_EVENT_TITLE || "Rocket Booster Event",
  registrationStart: process.env.NEXT_PUBLIC_EVENT_REG_START || "2026-03-30T00:00:00+09:00",
  eventStart: process.env.NEXT_PUBLIC_EVENT_START || "2026-04-01T00:00:00+09:00",
  eventEnd: process.env.NEXT_PUBLIC_EVENT_END || "2026-04-30T23:59:59+09:00",
  active: process.env.NEXT_PUBLIC_EVENT_ACTIVE === "true",
  rewards: {
    dessertThreshold: 1_000_000_000,
    drinkThreshold: 100_000_000,
  },
};

// ─── 인증 프로바이더별 UI 설정 ───
const AUTH_PROVIDERS: Record<AuthProvider, {
  label: string;
  buttonText: string;
  loadingText: string;
  icon: "google" | "github" | "email";
}> = {
  google: {
    label: "Google",
    buttonText: "Google 계정으로 로그인",
    loadingText: "접속 중...",
    icon: "google",
  },
  github: {
    label: "GitHub",
    buttonText: "GitHub 계정으로 로그인",
    loadingText: "접속 중...",
    icon: "github",
  },
  email: {
    label: "Email",
    buttonText: "이메일로 로그인",
    loadingText: "발송 중...",
    icon: "email",
  },
};

export function getAuthConfig() {
  return AUTH_PROVIDERS[APP_CONFIG.authProvider] || AUTH_PROVIDERS.google;
}

// ─── 도메인 헬퍼 ───
export function getAllowedDomainsMessage(): string {
  const domains = APP_CONFIG.allowedDomains;
  if (domains.length === 0) return "";
  return domains.map((d) => `@${d}`).join(" / ") + " 계정만 사용할 수 있습니다.";
}

export function getAllowedDomainsLabel(): string {
  const domains = APP_CONFIG.allowedDomains;
  if (domains.length === 0) return "";
  return domains.map((d) => `@${d}`).join(" · ") + " 계정 전용";
}

export function isDomainAllowed(email: string): boolean {
  const domains = APP_CONFIG.allowedDomains;
  if (domains.length === 0) return true;
  const domain = email.split("@")[1];
  return domains.includes(domain);
}
