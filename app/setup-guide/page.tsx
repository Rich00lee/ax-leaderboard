import Link from "next/link";
import { AppleIcon, WindowsIcon } from "@/components/PlatformIcons";

interface Step {
  number: string;
  title: string;
  description: string;
  link?: { href: string; label: string };
  code?: string;
  codeLines?: { platform: string; text: string }[];
}

const steps: Step[] = [
  {
    number: "01",
    title: "로그인",
    description: "Google 계정으로 로그인하세요",
  },
  {
    number: "02",
    title: "설정 페이지에서 셋업",
    description: "설정 페이지에서 OS를 선택하고 셋업 명령어를 복사하세요. 처음이든 재방문이든 API 키와 명령어가 항상 표시됩니다. 새 기기에서도 같은 페이지에서 바로 확인 가능합니다. 키를 재발급했다면 이 setup 명령 전체를 다시 실행해야 새 키가 반영됩니다.",
    link: { href: "/settings", label: "설정 페이지 열기" },
  },
  {
    number: "03",
    title: "터미널 실행",
    description:
      "터미널을 열고 (Mac: Spotlight에서 '터미널' 검색 / Windows: PowerShell 검색) 복사한 명령어를 붙여넣고 Enter를 누르세요. '✅ 설정 완료!'가 나오면 성공입니다.",
  },
  {
    number: "04",
    title: "첫 수집 실행",
    description:
      "셋업만으로는 리더보드에 바로 나타나지 않습니다. 아래 명령어로 첫 수집을 실행하세요. 키를 재발급한 경우에도 먼저 setup 명령 전체를 다시 실행한 뒤 이 collector를 실행해야 합니다. 'N sessions sent'가 나오면 성공, 'no new sessions'는 아직 Claude Code 사용 기록이 없다는 뜻입니다.",
    codeLines: [
      { platform: "mac", text: "~/.claude-leaderboard/collector.sh" },
      { platform: "windows", text: 'powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\\.claude-leaderboard\\collector.ps1"' },
    ],
  },
  {
    number: "05",
    title: "자동 수집 확인",
    description:
      "Mac은 launchd, Windows는 작업 스케줄러가 자동 등록되어 매 1시간마다 수집됩니다. 절전 후 깨어나면 밀린 수집도 자동 실행됩니다. Claude Code를 사용하면 다음 수집 때 리더보드에 반영됩니다.",
    codeLines: [
      { platform: "mac", text: "cat ~/.claude-leaderboard/collector.log" },
      { platform: "windows", text: 'Get-Content "$env:USERPROFILE\\.claude-leaderboard\\collector.log" -Tail 5' },
    ],
  },
];

export default function SetupGuidePage() {
  return (
    <main className="min-h-screen px-4 py-12 max-w-2xl mx-auto">
      {/* 뒤로가기 링크 */}
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-[var(--text-muted)] hover:text-[var(--neon-cyan)] transition-colors mb-10"
        style={{ fontFamily: "var(--font-body)" }}
      >
        &larr; 리더보드
      </Link>

      {/* 페이지 제목 */}
      <h1
        className="text-2xl sm:text-3xl font-bold tracking-wider glow-cyan mb-2"
        style={{ fontFamily: "var(--font-display)", color: "var(--neon-cyan)" }}
      >
        SETUP GUIDE
      </h1>
      <p
        className="text-[var(--text-secondary)] text-sm mb-12"
        style={{ fontFamily: "var(--font-body)" }}
      >
        5단계로 리더보드에 참여하세요
      </p>

      {/* 스텝 목록 */}
      <div className="relative">
        {/* 세로 연결선 */}
        <div
          className="absolute left-[27px] top-6 bottom-6 w-px"
          style={{ background: "linear-gradient(to bottom, var(--neon-cyan), var(--neon-purple), transparent)" }}
        />

        <div className="space-y-6">
          {steps.map((step, idx) => (
            <div
              key={step.number}
              className="relative flex gap-5 animate-fadeInUp"
              style={{ animationDelay: `${idx * 0.12}s` }}
            >
              {/* 스텝 번호 (원형) */}
              <div className="relative z-10 flex-shrink-0 w-14 h-14 rounded-full bg-[var(--bg-card)] border border-[var(--border-glow)] flex items-center justify-center">
                <span
                  className="text-lg font-bold glow-cyan"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--neon-cyan)",
                  }}
                >
                  {step.number}
                </span>
              </div>

              {/* 카드 내용 */}
              <div className="flex-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 hover:border-[var(--border-glow)] transition-colors">
                <h2
                  className="text-base font-bold tracking-wide mb-1"
                  style={{ fontFamily: "var(--font-body)", color: "var(--text-primary)" }}
                >
                  {step.title}
                </h2>
                <p
                  className="text-sm leading-relaxed"
                  style={{ fontFamily: "var(--font-body)", color: "var(--text-secondary)" }}
                >
                  {step.description}
                </p>

                {/* 설정 페이지 링크 (Step 2) */}
                {step.link && (
                  <Link
                    href={step.link.href}
                    target="_blank"
                    className="inline-block mt-3 text-xs text-[var(--neon-cyan)] hover:underline"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {step.link.label} &rarr;
                  </Link>
                )}

                {/* 코드 블록 (Step 4) */}
                {step.code && (
                  <code
                    className="block mt-3 px-3 py-2 rounded bg-[var(--bg-deep)] text-xs text-[var(--neon-emerald)] border border-[var(--border-subtle)] whitespace-pre-wrap"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {step.code}
                  </code>
                )}
                {step.codeLines && (
                  <div
                    className="mt-3 px-3 py-2 rounded bg-[var(--bg-deep)] text-xs text-[var(--neon-emerald)] border border-[var(--border-subtle)] space-y-1"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {step.codeLines.map((line, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        {line.platform === "mac"
                          ? <AppleIcon className="w-3 h-3 flex-shrink-0" />
                          : <WindowsIcon className="w-3 h-3 flex-shrink-0" />
                        }
                        <span>{line.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 하단 CTA */}
      <div className="mt-14 text-center">
        <Link
          href="/settings"
          className="inline-block px-6 py-3 rounded-lg bg-gradient-to-r from-[var(--neon-cyan)] to-[var(--neon-purple)]
                     text-xs font-bold tracking-wider uppercase text-white
                     hover:scale-105 transition-transform duration-200 box-glow-cyan"
          style={{ fontFamily: "var(--font-display)" }}
        >
          설정으로 이동 &rarr;
        </Link>
      </div>
    </main>
  );
}
