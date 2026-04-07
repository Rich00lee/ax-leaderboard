"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatTokens } from "@/lib/pricing";
import type { ProfileStats } from "@/lib/profile-data";

interface ProfileClientProps {
  initialName: string;
  initialEmail: string;
  initialStats: ProfileStats;
}

export default function ProfileClient({
  initialName,
  initialEmail,
  initialStats,
}: ProfileClientProps) {
  const [name, setName] = useState(initialName);
  const [originalName, setOriginalName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  const supabase = createClient();
  const hasChanges = name.trim() !== originalName;

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [message]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function handleDeleteAccount() {
    if (deleteInput !== "탈퇴") return;

    setDeleting(true);
    const res = await fetch("/api/profile", { method: "DELETE" });
    if (res.ok) {
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
      return;
    }

    setMessage({ type: "error", text: "회원 탈퇴에 실패했습니다. 다시 시도해주세요." });
    setDeleting(false);
    setShowDeleteConfirm(false);
    setDeleteInput("");
  }

  async function handleSave() {
    if (!hasChanges) return;

    setSaving(true);
    setMessage(null);

    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });

    const data = await res.json();

    if (res.ok) {
      setOriginalName(data.name);
      setName(data.name);
      setMessage({ type: "success", text: "이름이 변경되었습니다!" });
    } else {
      setMessage({ type: "error", text: data.error || "변경에 실패했습니다" });
    }

    setSaving(false);
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
      <div className="flex items-center justify-between mb-8 animate-fadeInUp">
        <div>
          <h1
            className="text-xl font-extrabold tracking-wider uppercase"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Profile
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1" style={{ fontFamily: "var(--font-mono)" }}>
            플레이어 설정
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

      <div className="animate-fadeInUp mb-6" style={{ animationDelay: "0.05s" }}>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "총 토큰", value: formatTokens(initialStats.total_tokens), color: "var(--neon-cyan)" },
            { label: "총 세션", value: initialStats.total_sessions.toLocaleString(), color: "var(--neon-purple)" },
            { label: "예상 비용", value: `$${initialStats.total_cost.toFixed(2)}`, color: "var(--neon-emerald)" },
            { label: "이번 주", value: formatTokens(initialStats.this_week_tokens), color: "var(--neon-pink)" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 text-center"
            >
              <p
                className="text-[10px] tracking-wider uppercase text-[var(--text-muted)] mb-1"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {item.label}
              </p>
              <p
                className="text-xl font-bold"
                style={{ fontFamily: "var(--font-mono)", color: item.color }}
              >
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="animate-fadeInUp" style={{ animationDelay: "0.1s" }}>
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 space-y-6">
          <div>
            <label
              className="block text-[10px] tracking-wider uppercase text-[var(--text-muted)] mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Email
            </label>
            <div
              className="px-4 py-3 rounded-lg bg-[var(--bg-deep)] text-[var(--text-muted)] text-sm"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {initialEmail}
            </div>
          </div>

          <div>
            <label
              className="block text-[10px] tracking-wider uppercase text-[var(--text-muted)] mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Player Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              placeholder="리더보드에 표시될 이름"
              className="w-full px-4 py-3 rounded-lg bg-[var(--bg-deep)] border border-[var(--border-subtle)]
                         text-[var(--text-primary)] text-sm
                         focus:outline-none focus:border-[var(--neon-cyan)] focus:box-glow-cyan
                         transition-all duration-200 placeholder:text-[var(--text-muted)]"
              style={{ fontFamily: "var(--font-mono)" }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && hasChanges) void handleSave();
              }}
            />
            <p
              className="mt-1.5 text-[10px] text-[var(--text-muted)] tracking-wider"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {name.trim().length}/20 · 리더보드에 표시되는 이름입니다
            </p>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => void handleSave()}
              disabled={!hasChanges || saving}
              className={`
                px-6 py-2.5 rounded-lg text-xs font-bold tracking-wider uppercase
                transition-all duration-200
                ${hasChanges
                  ? "bg-gradient-to-r from-[var(--neon-cyan)] to-[var(--neon-purple)] text-black hover:opacity-90"
                  : "bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed"
                }
              `}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {saving ? "저장 중..." : "Save"}
            </button>

            {message && (
              <span
                className={`text-xs animate-fadeInUp ${
                  message.type === "success" ? "text-[var(--neon-emerald)]" : "text-[var(--neon-pink)]"
                }`}
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {message.text}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 animate-fadeInUp" style={{ animationDelay: "0.2s" }}>
        <button
          onClick={() => void handleLogout()}
          className="w-full py-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]
                     text-xs font-bold tracking-wider uppercase text-[var(--text-muted)]
                     hover:text-[var(--neon-pink)] hover:border-[var(--neon-pink)]
                     transition-all duration-200"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          로그아웃
        </button>
      </div>

      <div className="mt-3 animate-fadeInUp" style={{ animationDelay: "0.3s" }}>
        {!showDeleteConfirm ? (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full py-3 rounded-lg text-xs tracking-wider uppercase text-[var(--text-muted)]
                       hover:text-red-400 transition-colors duration-200 opacity-60 hover:opacity-100"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            회원 탈퇴
          </button>
        ) : (
          <div className="rounded-xl bg-[var(--bg-card)] border border-red-500/30 p-5 space-y-4">
            <p
              className="text-xs text-red-400 font-bold tracking-wider uppercase"
              style={{ fontFamily: "var(--font-display)" }}
            >
              정말 탈퇴하시겠습니까?
            </p>
            <p className="text-xs text-[var(--text-muted)]" style={{ fontFamily: "var(--font-body)" }}>
              모든 사용 기록과 데이터가 영구 삭제됩니다. 이 작업은 되돌릴 수 없습니다.
            </p>
            <div>
              <label
                className="block text-[10px] tracking-wider uppercase text-[var(--text-muted)] mb-2"
                style={{ fontFamily: "var(--font-display)" }}
              >
                확인을 위해 &quot;탈퇴&quot;를 입력하세요
              </label>
              <input
                type="text"
                value={deleteInput}
                onChange={(e) => setDeleteInput(e.target.value)}
                placeholder="탈퇴"
                className="w-full px-4 py-3 rounded-lg bg-[var(--bg-deep)] border border-[var(--border-subtle)]
                           text-[var(--text-primary)] text-sm
                           focus:outline-none focus:border-red-500
                           transition-all duration-200 placeholder:text-[var(--text-muted)]"
                style={{ fontFamily: "var(--font-mono)" }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && deleteInput === "탈퇴") void handleDeleteAccount();
                }}
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => void handleDeleteAccount()}
                disabled={deleteInput !== "탈퇴" || deleting}
                className={`flex-1 py-2.5 rounded-lg text-xs font-bold tracking-wider uppercase transition-all duration-200 ${
                  deleteInput === "탈퇴"
                    ? "bg-red-500 text-white hover:bg-red-600"
                    : "bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed"
                }`}
                style={{ fontFamily: "var(--font-display)" }}
              >
                {deleting ? "처리 중..." : "탈퇴하기"}
              </button>
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeleteInput("");
                }}
                className="flex-1 py-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]
                           text-xs font-bold tracking-wider uppercase text-[var(--text-muted)]
                           hover:text-[var(--text-primary)] transition-all duration-200"
                style={{ fontFamily: "var(--font-display)" }}
              >
                취소
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
