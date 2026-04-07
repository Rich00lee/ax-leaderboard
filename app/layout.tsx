import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Orbitron, Rajdhani } from "next/font/google";
import "./globals.css";
import BottomNav from "@/components/BottomNav";
import { APP_CONFIG } from "@/lib/config";

const displayFont = Orbitron({
  subsets: ["latin"],
  variable: "--font-display-cyber",
  weight: ["400", "500", "600", "700", "800", "900"],
});

const bodyFont = Rajdhani({
  subsets: ["latin"],
  variable: "--font-body-cyber",
  weight: ["300", "400", "500", "600", "700"],
});

const interFont = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: APP_CONFIG.title,
  description: APP_CONFIG.description,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const theme = APP_CONFIG.theme;
  const isDark = theme !== "corporate";

  return (
    <html
      lang={APP_CONFIG.locale}
      data-theme={theme}
      className={`${isDark ? "dark" : ""} ${displayFont.variable} ${bodyFont.variable} ${interFont.variable} ${monoFont.variable}`}
    >
      <body className="bg-[var(--bg-void)] text-[var(--text-primary)] min-h-screen bg-grid bg-radial-glow pb-14 sm:pb-0">
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
