"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { formatTokens } from "@/lib/pricing";

interface TokenDetailProps {
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
}

const TOKEN_CATEGORIES = [
  { key: "input", label: "DIRECT INPUT", color: "var(--neon-cyan)" },
  { key: "output", label: "OUTPUT", color: "var(--neon-purple)" },
  { key: "cacheCreation", label: "CACHE CREATE", color: "var(--neon-pink)" },
  { key: "cacheRead", label: "CACHED / REUSED", color: "var(--neon-emerald)" },
] as const;

export default function TokenDetail({
  totalTokens,
  inputTokens,
  outputTokens,
  cacheCreationTokens,
  cacheReadTokens,
}: TokenDetailProps) {
  const [open, setOpen] = useState(false);
  const [popupStyle, setPopupStyle] = useState<React.CSSProperties>({});
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const values: Record<string, number> = {
    input: inputTokens,
    output: outputTokens,
    cacheCreation: cacheCreationTokens,
    cacheRead: cacheReadTokens,
  };

  useEffect(() => {
    if (open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPopupStyle({
        position: "fixed",
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right,
        zIndex: 9999,
      });
    }
  }, [open]);

  // ESC 키로 닫기
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  // 외부 클릭 시 닫기 (다음 틱에 리스너 등록해서 열기 클릭과 충돌 방지)
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      function handleClick(e: MouseEvent) {
        if (buttonRef.current?.contains(e.target as Node)) return;
        if (popupRef.current?.contains(e.target as Node)) return;
        setOpen(false);
      }
      document.addEventListener("click", handleClick);
      cleanupRef.current = () => document.removeEventListener("click", handleClick);
    }, 0);
    return () => {
      clearTimeout(timer);
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        onClick={() => setOpen(!open)}
        className="group/token inline-flex items-center gap-1 text-[var(--neon-cyan)] font-bold hover:text-white transition-colors duration-200"
        style={{ fontFamily: "var(--font-mono)", fontSize: "13px" }}
      >
        {formatTokens(totalTokens)}
        <svg
          className={`w-3 h-3 text-[var(--text-muted)] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && typeof document !== "undefined" && createPortal(
        <div
          ref={popupRef}
          className="w-52 p-3 rounded-lg border border-[var(--border-glow)]
                     box-glow-cyan animate-fadeInUp shadow-2xl"
          style={{ ...popupStyle, animationDuration: "0.2s", backgroundColor: "#0f1729" }}
        >
          <div className="space-y-2">
            <div className="pb-2 border-b border-[var(--border-subtle)]">
              <p
                className="text-[10px] tracking-[0.18em] uppercase text-[var(--text-muted)]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Token Breakdown
              </p>
              <p
                className="mt-1 text-[10px] leading-relaxed text-[var(--text-muted)]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                Claude/Codex 수집 구조가 달라 cache 항목은 도구별 의미가 조금 다를 수 있습니다.
              </p>
            </div>

            {TOKEN_CATEGORIES.map((cat) => {
              const value = values[cat.key];
              const pct = totalTokens > 0 ? (value / totalTokens) * 100 : 0;
              return (
                <div key={cat.key}>
                  <div className="flex justify-between items-center mb-0.5">
                    <span
                      className="text-[10px] tracking-wider text-[var(--text-muted)]"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {cat.label}
                    </span>
                    <span
                      className="text-xs font-semibold text-[var(--text-secondary)]"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {formatTokens(value)}
                    </span>
                  </div>
                  <div className="h-1 rounded-full bg-[var(--bg-deep)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: cat.color,
                        opacity: 0.7,
                      }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="pt-2 border-t border-[var(--border-subtle)]">
              <p
                className="text-[10px] text-[var(--text-secondary)]"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                TOTAL · {formatTokens(totalTokens)}
              </p>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
