"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "랭킹", icon: "🏆" },
  { href: "/profile", label: "프로필", icon: "👤" },
  { href: "/settings", label: "설정", icon: "⚙️" },
];

export default function BottomNav() {
  const pathname = usePathname();

  if (pathname === "/login" || pathname === "/setup-guide") return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 sm:hidden border-t border-[var(--border-subtle)]"
      style={{ backgroundColor: "var(--bg-deep)" }}
    >
      <div className="flex items-center justify-around max-w-3xl mx-auto h-14">
        {NAV_ITEMS.map((item) => {
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
                flex flex-col items-center justify-center gap-0.5 flex-1 h-full
                transition-all duration-200 relative
                ${isActive ? "text-[var(--neon-cyan)]" : "text-[var(--text-muted)]"}
              `}
            >
              {/* 활성 탭 상단 글로우 라인 */}
              {isActive && (
                <div className="absolute top-0 left-1/4 right-1/4 h-[2px] bg-[var(--neon-cyan)] rounded-full shadow-[0_0_8px_var(--neon-cyan)]" />
              )}
              <span className="text-lg">{item.icon}</span>
              <span
                className="text-[10px] font-bold tracking-wider uppercase"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
