"use client";

import { Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSearchParams } from "next/navigation";
import { APP_CONFIG, getAuthConfig, getAllowedDomainsLabel } from "@/lib/config";

function toLoginError(error: string): string {
  if (error.includes("access_denied")) return "접근이 거부되었습니다. 허용된 계정으로 다시 시도해주세요.";
  if (error.includes("invalid")) return "로그인에 실패했습니다. 다시 시도해주세요.";
  return "로그인 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
}

// 프로바이더별 아이콘
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"/>
      <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z"/>
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
    </svg>
  );
}

function EmailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  );
}

const ICONS = { google: GoogleIcon, github: GitHubIcon, email: EmailIcon };

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen" />}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error") || searchParams.get("error_description");
  const [error, setError] = useState(urlError ? toLoginError(urlError) : "");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const supabase = createClient();

  const authConfig = getAuthConfig();
  const domainsLabel = getAllowedDomainsLabel();
  const Icon = ICONS[authConfig.icon];

  async function handleOAuthLogin() {
    setLoading(true);
    setError("");

    const provider = APP_CONFIG.authProvider as "google" | "github";
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(toLoginError(error.message));
      setLoading(false);
    }
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(toLoginError(error.message));
    } else {
      setEmailSent(true);
    }
    setLoading(false);
  }

  const isEmail = APP_CONFIG.authProvider === "email";

  return (
    <div className="flex items-center justify-center min-h-screen px-4">
      <div className="w-full max-w-sm animate-fadeInUp">
        {/* 로고 영역 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-gradient-to-br from-[var(--neon-cyan)] to-[var(--neon-purple)] mb-4 opacity-90">
            <span className="text-2xl">⚡</span>
          </div>
          <h1
            className="text-2xl font-extrabold tracking-wider uppercase glow-cyan"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Leaderboard
          </h1>
          <p
            className="text-xs text-[var(--text-muted)] tracking-widest mt-1"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {APP_CONFIG.subtitle}
          </p>
        </div>

        {/* 로그인 카드 */}
        <div className="p-6 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] box-glow-cyan">
          {isEmail ? (
            emailSent ? (
              <div className="text-center py-4">
                <p className="text-[var(--neon-emerald)] text-sm font-semibold mb-2">메일이 발송되었습니다</p>
                <p className="text-[var(--text-secondary)] text-xs">{email}로 전송된 링크를 클릭하세요</p>
              </div>
            ) : (
              <form onSubmit={handleEmailLogin} className="space-y-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="이메일 주소"
                  required
                  className="w-full px-4 py-3 rounded-lg bg-[var(--bg-deep)] border border-[var(--border-subtle)]
                             text-[var(--text-primary)] text-sm placeholder:text-[var(--text-muted)]
                             focus:outline-none focus:border-[var(--neon-cyan)]"
                  style={{ fontFamily: "var(--font-mono)" }}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-[var(--neon-cyan)] text-[var(--bg-void)] hover:opacity-90 disabled:opacity-50
                             rounded-lg font-semibold flex items-center justify-center gap-3
                             transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                  style={{ fontFamily: "var(--font-body)" }}
                >
                  <Icon />
                  {loading ? authConfig.loadingText : authConfig.buttonText}
                </button>
              </form>
            )
          ) : (
            <button
              onClick={handleOAuthLogin}
              disabled={loading}
              className="w-full py-3.5 bg-white text-gray-800 hover:bg-gray-50 disabled:opacity-50
                         rounded-lg font-semibold flex items-center justify-center gap-3
                         transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              style={{ fontFamily: "var(--font-body)" }}
            >
              <Icon />
              {loading ? authConfig.loadingText : authConfig.buttonText}
            </button>
          )}

          {domainsLabel && (
            <p
              className="text-[10px] text-[var(--text-muted)] text-center mt-4 tracking-wider"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {domainsLabel}
            </p>
          )}

          {error && (
            <p className="text-[var(--neon-pink)] text-xs text-center mt-3"
               style={{ fontFamily: "var(--font-mono)" }}>
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
