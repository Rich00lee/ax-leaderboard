"use client";

import { useEffect, useState } from "react";

interface TierUpCelebrationProps {
  emoji: string;
  label: string;
  onClose: () => void;
}

// 파티클 하나의 초기 상태
function randomParticle() {
  return {
    x: 50 + (Math.random() - 0.5) * 20,  // 중앙 근처에서 시작
    y: 50,
    vx: (Math.random() - 0.5) * 8,
    vy: -(Math.random() * 6 + 3),
    size: Math.random() * 6 + 3,
    color: ["#fbbf24", "#ef4444", "#60a5fa", "#34d399", "#a78bfa", "#ec4899", "#f97316"][
      Math.floor(Math.random() * 7)
    ],
    rotation: Math.random() * 360,
    rotationSpeed: (Math.random() - 0.5) * 15,
    duration: 1.5 + Math.random(),
  };
}

export default function TierUpCelebration({ emoji, label, onClose }: TierUpCelebrationProps) {
  const [particles] = useState(() => Array.from({ length: 40 }, randomParticle));
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 500); // fade out 후 제거
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center pointer-events-none transition-opacity duration-500 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* 배경 오버레이 */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

      {/* 파티클 */}
      <div className="absolute inset-0 overflow-hidden">
        {particles.map((p, i) => (
          <div
            key={i}
            className="absolute rounded-sm animate-confetti"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              // CSS 변수로 개별 파티클 움직임 전달
              // @ts-expect-error CSS custom properties
              "--confetti-x": `${p.vx * 40}px`,
              "--confetti-y": `${p.vy * 60}px`,
              "--confetti-r": `${p.rotation + p.rotationSpeed * 40}deg`,
              animationDelay: `${i * 0.02}s`,
              animationDuration: `${p.duration}s`,
            }}
          />
        ))}
      </div>

      {/* 축하 메시지 */}
      <div className="relative z-10 text-center animate-tierUpBounce">
        <div className="text-7xl mb-4 drop-shadow-lg animate-tierUpSpin">
          {emoji}
        </div>
        <div
          className="text-2xl font-extrabold tracking-wider uppercase mb-2 glow-cyan"
          style={{ fontFamily: "var(--font-display)" }}
        >
          TIER UP!
        </div>
        <div
          className="text-lg font-bold text-[var(--neon-cyan)]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {emoji} {label}
        </div>
        <div
          className="text-xs text-[var(--text-muted)] mt-2"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          축하합니다! 새로운 등급에 도달했습니다 🎉
        </div>
      </div>

      {/* 클릭으로 닫기 */}
      <button
        className="absolute inset-0 pointer-events-auto cursor-default"
        onClick={() => { setVisible(false); setTimeout(onClose, 500); }}
        aria-label="닫기"
      />
    </div>
  );
}
