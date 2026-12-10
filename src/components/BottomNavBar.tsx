import { Grid2x2, Home, MessageSquare, Mic, Settings, Volume2 } from "lucide-react";
import type { AppScreen, AssistantState } from "../types/humu";

interface BottomNavBarProps {
  currentScreen: AppScreen;
  assistantState: AssistantState;
  onNavigate: (screen: AppScreen) => void;
  onOrbTap: () => void;
}

export function BottomNavBar({
  currentScreen,
  assistantState,
  onNavigate,
  onOrbTap,
}: BottomNavBarProps) {
  const isListening = assistantState === "listening";
  const isSpeaking = assistantState === "speaking";
  const isProcessing = assistantState === "processing";

  const isMoreActive = [
    "more",
    "search",
    "translator",
    "forge",
    "phone_control",
    "history",
    "help",
    "about",
  ].includes(currentScreen);

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 pb-[env(safe-area-inset-bottom)] transform-gpu backdrop-blur-md bg-[#08051e]/92 border-t border-purple-500/30 shadow-[0_-8px_24px_rgba(88,28,135,0.28)]"
    >
      <div className="max-w-2xl mx-auto px-2 h-16 grid grid-cols-5 items-center relative">
        {/* 1. Home */}
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            currentScreen === "home"
              ? "text-fuchsia-300"
              : "text-slate-400 hover:text-purple-200"
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[11px] font-medium whitespace-nowrap">Home</span>
        </button>

        {/* 2. Chat */}
        <button
          type="button"
          onClick={() => onNavigate("chat")}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            currentScreen === "chat"
              ? "text-sky-300"
              : "text-slate-400 hover:text-purple-200"
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span className="text-[11px] font-medium whitespace-nowrap">Chat</span>
        </button>

        {/* 3. Central AI Logo Orb */}
        <div className="flex items-center justify-center relative">
          <button
            type="button"
            onClick={onOrbTap}
            aria-label={
              isListening
                ? "Stop listening"
                : isSpeaking
                ? "Stop speaking"
                : "Activate voice assistant"
            }
            className={`-mt-5 w-12 h-12 rounded-full flex items-center justify-center text-white border-2 transition-transform duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${
              isListening
                ? "bg-[#0d0a2a] border-sky-300 scale-105 shadow-[0_0_24px_rgba(56,189,248,0.75)]"
                : isSpeaking
                ? "bg-[#0d0a2a] border-teal-300 animate-humu-speak shadow-[0_0_26px_rgba(45,212,191,0.8)]"
                : isProcessing
                ? "bg-[#0d0a2a] border-amber-300 animate-pulse"
                : "bg-[#0d0a2a] border-fuchsia-300/80 shadow-[0_0_20px_rgba(192,132,252,0.55)] hover:scale-105 active:scale-95"
            }`}
          >
            {isListening && (
              <span className="pointer-events-none absolute inset-0 rounded-full border-2 border-sky-300/70 animate-humu-ripple" />
            )}
            {isSpeaking ? (
              <Volume2 className="w-5 h-5 text-teal-300" />
            ) : isListening ? (
              <Mic className="w-5 h-5 text-sky-300" />
            ) : (
              <svg viewBox="0 0 28 22" className="w-6 h-5" fill="none" aria-hidden="true">
                <path
                  d="M3 17L1.5 6.5L8.5 11.5L14 3L19.5 11.5L26.5 6.5L25 17H3Z"
                  fill="url(#navCrownFill)"
                  stroke="#F8FAFC"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <defs>
                  <linearGradient id="navCrownFill" x1="2" y1="3" x2="26" y2="17" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FDE047" />
                    <stop offset="0.5" stopColor="#E879F9" />
                    <stop offset="1" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
              </svg>
            )}
          </button>
        </div>

        {/* 4. Settings */}
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            currentScreen === "settings"
              ? "text-fuchsia-300"
              : "text-slate-400 hover:text-purple-200"
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[11px] font-medium whitespace-nowrap">Settings</span>
        </button>

        {/* 5. More */}
        <button
          type="button"
          onClick={() => onNavigate("more")}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            isMoreActive
              ? "text-sky-300"
              : "text-slate-400 hover:text-purple-200"
          }`}
        >
          <Grid2x2 className="w-5 h-5" />
          <span className="text-[11px] font-medium whitespace-nowrap">More</span>
        </button>
      </div>
    </nav>
  );
}
