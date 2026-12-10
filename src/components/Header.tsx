import { ArrowLeft, Menu, Settings } from "lucide-react";
import type { AppScreen } from "../types/humu";

interface HeaderProps {
  currentScreen: AppScreen;
  onOpenMenu: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
}

const SCREEN_TITLES: Partial<Record<AppScreen, string>> = {
  chat: "Chat with HUMU AI",
  voice: "Voice Assistant",
  camera: "Camera Vision",
  jarvis: "Jarvis Mode",
  settings: "Settings",
  more: "Explore Tools",
  search: "Internet Search",
  translator: "AI Translator",
  forge: "AI Forge",
  phone_control: "Phone Control",
  history: "History",
  help: "Help & Support",
  about: "About HUMU AI",
};

export function Header({
  currentScreen,
  onOpenMenu,
  onOpenSettings,
  onGoHome,
}: HeaderProps) {
  const isHome = currentScreen === "home";

  return (
    <header className="sticky top-0 z-30 w-full pt-[env(safe-area-inset-top)] transform-gpu backdrop-blur-md bg-[#08051d]/90 border-b border-purple-500/25">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        {/* Left: Menu button (or Back + Menu on sub-screens) */}
        <div className="flex items-center gap-1 min-w-[44px]">
          {!isHome ? (
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Back to Home"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-purple-200 hover:text-white hover:bg-purple-500/20 border border-transparent hover:border-purple-400/40 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open menu"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-purple-100 hover:text-white bg-purple-950/50 hover:bg-purple-800/40 border border-purple-400/35 shadow-[0_0_14px_rgba(168,85,247,0.22)] transition-all cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Center: HUMU AI logo with glowing crown + Your Personal Assistant subtitle */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex flex-col items-center justify-center text-center group cursor-pointer focus:outline-none"
        >
          <div className="flex items-center gap-2">
            <span className="relative flex items-center justify-center">
              <svg
                viewBox="0 0 28 22"
                className="w-6 h-5 drop-shadow-[0_0_10px_rgba(232,121,249,0.95)]"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 18L1.5 6.5L8.5 11.5L14 2.5L19.5 11.5L26.5 6.5L25 18H3Z"
                  fill="url(#crownFill)"
                  stroke="#F5D0FE"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M4 20.5H24"
                  stroke="#38BDF8"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient id="crownFill" x1="2" y1="3" x2="26" y2="18" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#F472B6" />
                    <stop offset="0.5" stopColor="#A855F7" />
                    <stop offset="1" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-fuchsia-300 via-purple-200 to-sky-300 bg-clip-text text-transparent">
              {isHome ? "HUMU AI" : SCREEN_TITLES[currentScreen] || "HUMU AI"}
            </span>
          </div>
          <span className="text-[11px] sm:text-xs font-medium text-purple-200/80 tracking-wide">
            {isHome ? "Your Personal Assistant" : "HUMU AI · Your Personal Assistant"}
          </span>
          {isHome && (
            <span className="text-[10px] text-purple-300/60 tracking-wide">
              Made by Rakib Mahmud
            </span>
          )}
        </button>

        {/* Right: Settings button */}
        <div className="flex items-center justify-end gap-2 min-w-[44px]">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-all cursor-pointer border ${
              currentScreen === "settings"
                ? "bg-purple-600/40 text-white border-fuchsia-400/70 shadow-[0_0_16px_rgba(232,121,249,0.4)]"
                : "text-sky-100 hover:text-white bg-indigo-950/50 hover:bg-purple-800/40 border-sky-400/35 shadow-[0_0_14px_rgba(56,189,248,0.2)]"
            }`}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
