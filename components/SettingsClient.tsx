"use client";

import Link from "next/link";
import { useState } from "react";
import { AppleIcon, WindowsIcon } from "@/components/PlatformIcons";

interface SettingsClientProps {
  initialApiKey: string | null;
  initialPendingMigration: boolean;
  serviceUrl: string;
}

export default function SettingsClient({
  initialApiKey,
  initialPendingMigration,
  serviceUrl,
}: SettingsClientProps) {
  const [apiKey, setApiKey] = useState(initialApiKey);
  const [pendingMigration, setPendingMigration] = useState(initialPendingMigration);
  const [copied, setCopied] = useState(false);
  const [platform, setPlatform] = useState<"mac" | "windows">(() => {
    if (typeof navigator !== "undefined" && navigator.userAgent.includes("Windows")) {
      return "windows";
    }
    return "mac";
  });

  async function regenerateKey() {
    if (!window.confirm("키를 재발급하면 기존 collector의 API 키가 무효화됩니다. 계속하시겠습니까?")) return;

    const newKey = `lb_${crypto.randomUUID().replace(/-/g, "")}`;
    const res = await fetch("/api/settings/generate-key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: newKey }),
    });

    if (res.ok) {
      setApiKey(newKey);
      setPendingMigration(false);
      setCopied(false);
    }
  }

  const setupCommandMac = apiKey
    ? `curl -sL "${serviceUrl}/api/setup" | bash -s -- ${apiKey}`
    : null;
  const setupCommandWindows = apiKey
    ? `irm "${serviceUrl}/api/setup?platform=windows" | iex; Setup -ApiKey ${apiKey}`
    : null;
  const setupCommand = platform === "windows" ? setupCommandWindows : setupCommandMac;

  function handleCopy() {
    if (!setupCommand) return;
    navigator.clipboard.writeText(setupCommand);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
      <div className="flex items-center justify-between mb-8 animate-fadeInUp">
        <div>
          <h1
            className="text-xl font-extrabold tracking-wider uppercase"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Settings
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1" style={{ fontFamily: "var(--font-mono)" }}>
            데이터 수집 설정
          </p>
        </div>
        <Link
          href="/"
          className="text-xs text-[var(--text-muted)] hover:text-[var(--neon-cyan)] transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          ← 리더보드
        </Link>
      </div>

      <div className="h-px bg-gradient-to-r from-transparent via-[var(--neon-cyan)] to-transparent opacity-20 mb-8" />

      <div className="animate-fadeInUp" style={{ animationDelay: "0.1s" }}>
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 space-y-6">
          {setupCommand ? (
            <div className="space-y-5">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">🔑</span>
                  <h2
                    className="text-sm font-bold tracking-wider uppercase text-[var(--neon-cyan)]"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Setup Command
                  </h2>
                </div>
                <p className="text-sm text-[var(--text-secondary)] mb-3" style={{ fontFamily: "var(--font-body)" }}>
                  터미널에서 아래 명령어를 실행하면 사용량이 자동 수집됩니다.
                </p>

                <div className="flex gap-2 mb-3">
                  {(["mac", "windows"] as const).map((value) => (
                    <button
                      key={value}
                      onClick={() => {
                        setPlatform(value);
                        setCopied(false);
                      }}
                      className={`px-3 py-1 rounded text-[10px] font-bold tracking-wider uppercase transition-all duration-200 ${
                        platform === value
                          ? "bg-[var(--neon-cyan)] text-black"
                          : "bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--neon-cyan)] border border-[var(--border-subtle)]"
                      }`}
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {value === "mac"
                        ? <><AppleIcon className="w-3 h-3 inline-block mr-1 -mt-px" /> Mac / Linux</>
                        : <><WindowsIcon className="w-3 h-3 inline-block mr-1 -mt-px" /> Windows</>
                      }
                    </button>
                  ))}
                </div>

                <div className="relative group">
                  <div
                    className="p-4 rounded-lg bg-[var(--bg-deep)] border border-[var(--border-glow)] text-sm break-all text-[var(--neon-emerald)]"
                    style={{ fontFamily: "var(--font-mono)", fontSize: "12px", lineHeight: "1.6" }}
                  >
                    {setupCommand}
                  </div>
                  <button
                    onClick={handleCopy}
                    className={`
                      absolute top-2 right-2 px-3 py-1 rounded text-[10px] font-bold tracking-wider uppercase
                      transition-all duration-200
                      ${copied
                        ? "bg-[var(--neon-emerald)] text-black"
                        : "bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--neon-cyan)] border border-[var(--border-subtle)]"
                      }
                    `}
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {copied ? "COPIED!" : "COPY"}
                  </button>
                </div>
              </div>

              <p className="text-[10px] text-[var(--text-muted)] tracking-wider" style={{ fontFamily: "var(--font-mono)" }}>
                ⚡ 매 1시간마다 크론이 자동 실행됩니다. 첫 수집은 collector를 직접 실행하세요.
              </p>
              <p className="text-[10px] text-[var(--text-muted)] tracking-wider" style={{ fontFamily: "var(--font-mono)" }}>
                🔁 키 재발급 후에는 collector만 다시 실행하지 말고, 위 setup 명령 전체를 다시 실행해 `.env`의 API 키를 갱신한 뒤 collector를 실행하세요.
              </p>

              <div className="h-px bg-[var(--border-subtle)]" />

              <div>
                <p className="text-xs text-[var(--text-muted)] mb-3" style={{ fontFamily: "var(--font-mono)" }}>
                  키를 재발급하면 모든 기기에서 setup 명령 전체를 다시 실행해야 합니다. `collector.sh`만 다시 실행하면 새 키가 반영되지 않습니다.
                </p>
                <button
                  onClick={() => void regenerateKey()}
                  className="px-4 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)]
                             border border-[var(--border-subtle)] hover:border-[var(--border-glow)]
                             text-xs font-bold tracking-wider uppercase text-[var(--text-secondary)]
                             transition-all duration-200"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  키 재발급
                </button>
              </div>
            </div>
          ) : pendingMigration ? (
            <div className="space-y-5">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">🔄</span>
                  <h2
                    className="text-sm font-bold tracking-wider uppercase text-[var(--neon-cyan)]"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    키 동기화 대기 중
                  </h2>
                </div>
                <p className="text-sm text-[var(--text-secondary)] mb-3" style={{ fontFamily: "var(--font-body)" }}>
                  기존에 발급된 키가 있습니다. 수집기가 다음에 실행되면 이 페이지에서 키와 셋업 명령어가 자동으로 표시됩니다.
                </p>
                <p className="text-xs text-[var(--text-muted)] mb-4" style={{ fontFamily: "var(--font-mono)" }}>
                  💡 바로 확인하려면 터미널에서 수집기를 한 번 실행한 뒤 이 페이지를 새로고침하세요.
                </p>

                <div className="flex gap-2 mb-3">
                  {(["mac", "windows"] as const).map((value) => (
                    <button
                      key={value}
                      onClick={() => setPlatform(value)}
                      className={`px-3 py-1 rounded text-[10px] font-bold tracking-wider uppercase transition-all duration-200 ${
                        platform === value
                          ? "bg-[var(--neon-cyan)] text-black"
                          : "bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--neon-cyan)] border border-[var(--border-subtle)]"
                      }`}
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {value === "mac"
                        ? <><AppleIcon className="w-3 h-3 inline-block mr-1 -mt-px" /> Mac / Linux</>
                        : <><WindowsIcon className="w-3 h-3 inline-block mr-1 -mt-px" /> Windows</>
                      }
                    </button>
                  ))}
                </div>
                <div
                  className="p-3 rounded-lg bg-[var(--bg-deep)] border border-[var(--border-subtle)] text-sm text-[var(--neon-emerald)]"
                  style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}
                >
                  {platform === "mac"
                    ? "~/.claude-leaderboard/collector.sh"
                    : 'powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\\.claude-leaderboard\\collector.ps1"'
                  }
                </div>
              </div>

              <div className="h-px bg-[var(--border-subtle)]" />

              <div>
                <p className="text-xs text-[var(--text-muted)] mb-3" style={{ fontFamily: "var(--font-mono)" }}>
                  수집기가 없거나 키를 새로 받고 싶다면 재발급하세요.
                </p>
                <button
                  onClick={() => void regenerateKey()}
                  className="px-4 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)]
                             border border-[var(--border-subtle)] hover:border-[var(--border-glow)]
                             text-xs font-bold tracking-wider uppercase text-[var(--text-secondary)]
                             transition-all duration-200"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  키 재발급
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-[var(--text-muted)]" style={{ fontFamily: "var(--font-body)" }}>
                키를 불러올 수 없습니다. 페이지를 새로고침해 주세요.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 text-center animate-fadeInUp" style={{ animationDelay: "0.2s" }}>
        <Link
          href="/setup-guide"
          className="text-xs text-[var(--text-muted)] hover:text-[var(--neon-cyan)] transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          📖 처음이신가요? 단계별 가이드 보기
        </Link>
      </div>
    </main>
  );
}
