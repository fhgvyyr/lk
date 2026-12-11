import { ChevronDown, Mic, MicOff, PhoneOff, RotateCcw, Sparkles } from "lucide-react";
import type { LiveVoicePhase } from "../types/humu";

interface LiveVoiceCallOverlayProps {
  isOpen: boolean;
  isMinimized: boolean;
  phase: LiveVoicePhase;
  isMuted: boolean;
  errorMessage: string | null;
  userTranscript: string;
  assistantTranscript: string;
  audioLevel: number;
  onMinimize: () => void;
  onExpand: () => void;
  onToggleMute: () => void;
  onEnd: () => void;
  onInterrupt: () => void;
  onRetry: () => void;
  onOpenPermissions?: () => void;
}

function HumuCrownCrest({
  isSpeaking,
  isThinking,
  isError,
  audioLevel,
  compact = false,
}: {
  isSpeaking: boolean;
  isThinking: boolean;
  isError: boolean;
  audioLevel: number;
  compact?: boolean;
}) {
  const accentStroke = isError
    ? "#FDA4AF"
    : isSpeaking
    ? "#5EEAD4"
    : isThinking
    ? "#FDE047"
    : "#E879F9";

  const barHeights = [
    0.45 + audioLevel * 0.55,
    0.75 + audioLevel * 0.25,
    0.95,
    0.65 + audioLevel * 0.35,
    0.4 + audioLevel * 0.6,
  ];

  return (
    <div className="relative flex flex-col items-center justify-center select-none pointer-events-none">
      <svg
        viewBox="0 0 64 46"
        className={compact ? "w-5 h-4" : "w-11 h-8"}
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="humuCrestGrad" x1="8" y1="6" x2="56" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isSpeaking ? "#99F6E4" : "#FDE047"} />
            <stop offset="50%" stopColor={isSpeaking ? "#38BDF8" : "#E879F9"} />
            <stop offset="100%" stopColor={isSpeaking ? "#818CF8" : "#38BDF8"} />
          </linearGradient>
        </defs>
        {/* Sleek Crown Emblem */}
        <path
          d="M14 29L10 13L23 20L32 8L41 20L54 13L50 29H14Z"
          fill="url(#humuCrestGrad)"
          fillOpacity="0.92"
          stroke="#F8FAFC"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M16 34.5H48"
          stroke={accentStroke}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {!compact && (
          <text
            x="32"
            y="43"
            textAnchor="middle"
            fill="#E2E8F0"
            fontSize="7"
            fontWeight="700"
            letterSpacing="2.4"
          >
            HUMU
          </text>
        )}
      </svg>

      {!compact && (
        <div className="mt-2 flex items-center justify-center gap-1 h-3.5">
          {barHeights.map((ratio, idx) => (
            <span
              key={idx}
              className="w-1 rounded-full transition-all duration-100"
              style={{
                height: `${Math.round(
                  isSpeaking || audioLevel > 0.08 ? Math.min(14, 4 + ratio * 10) : 4
                )}px`,
                background: isSpeaking
                  ? "#5EEAD4"
                  : isThinking
                  ? "#FDE047"
                  : "#C084FC",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function LiveVoiceCallOverlay({
  isOpen,
  isMinimized,
  phase,
  isMuted,
  errorMessage,
  userTranscript,
  assistantTranscript,
  audioLevel,
  onMinimize,
  onExpand,
  onToggleMute,
  onEnd,
  onInterrupt,
  onRetry,
  onOpenPermissions,
}: LiveVoiceCallOverlayProps) {
  if (!isOpen) return null;

  const isSpeaking = phase === "speaking";
  const isThinking = phase === "thinking" || phase === "connecting";
  const isError = phase === "error";

  const statusHeading = isError
    ? "Connection paused"
    : isMuted
    ? "Microphone muted"
    : phase === "connecting"
    ? "Connecting HUMU..."
    : isThinking
    ? "HUMU is thinking..."
    : isSpeaking
    ? "HUMU is speaking..."
    : "HUMU is listening...";

  const dynamicScale = isSpeaking
    ? 1 + audioLevel * 0.1
    : phase === "listening" && !isMuted
    ? 1 + audioLevel * 0.06
    : 1;

  // Minimized floating corner pill with compact HUMU Crest Logo
  if (isMinimized) {
    return (
      <div className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-full pl-2 pr-3 py-1.5 backdrop-blur-xl bg-[#0b0824]/92 border border-purple-400/50 shadow-[0_0_24px_rgba(139,92,246,0.42)]">
        <button
          type="button"
          onClick={onExpand}
          aria-label="Open full voice screen"
          className="flex items-center gap-2.5 cursor-pointer text-left"
        >
          <span
            className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center border transition-transform duration-150 bg-[#0d0a2a]"
            style={{
              transform: `scale(${dynamicScale})`,
              borderColor: isSpeaking
                ? "rgba(45, 212, 191, 0.85)"
                : "rgba(192, 132, 252, 0.8)",
              boxShadow: isSpeaking
                ? "0 0 18px rgba(45,212,191,0.55)"
                : "0 0 16px rgba(168,85,247,0.55)",
            }}
          >
            <HumuCrownCrest
              isSpeaking={isSpeaking}
              isThinking={isThinking}
              isError={isError}
              audioLevel={audioLevel}
              compact
            />
          </span>
          <div className="pr-1">
            <span className="block text-xs font-semibold text-white leading-tight">
              HUMU Live
            </span>
            <span className="block text-[10px] text-sky-200/85 leading-tight">
              {isMuted
                ? "Muted"
                : isSpeaking
                ? "Speaking..."
                : isThinking
                ? "Thinking..."
                : "Listening..."}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? "Unmute" : "Mute"}
          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            isMuted
              ? "bg-amber-500/25 text-amber-200 border border-amber-400/50"
              : "bg-white/10 text-slate-200 hover:bg-white/20"
          }`}
        >
          {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onEnd}
          aria-label="End live voice"
          className="w-8 h-8 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center cursor-pointer"
        >
          <PhoneOff className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="HUMU Live Voice Assistant"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden"
      style={{
        background:
          "radial-gradient(circle at 50% 42%, rgba(76, 29, 149, 0.24) 0%, rgba(12, 14, 42, 0.96) 55%, #050614 100%)",
      }}
    >
      {/* Subtle starfield speckles */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 14% 22%, #e9d5ff 100%, transparent), radial-gradient(1.2px 1.2px at 82% 18%, #bae6fd 100%, transparent), radial-gradient(1px 1px at 26% 74%, #f5d0fe 100%, transparent), radial-gradient(1.5px 1.5px at 74% 68%, #99f6e4 100%, transparent), radial-gradient(1px 1px at 45% 15%, #ffffff 100%, transparent), radial-gradient(1px 1px at 90% 46%, #c4b5fd 100%, transparent)",
        }}
      />

      {/* Top Bar */}
      <header className="relative z-10 max-w-2xl w-full mx-auto px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            HUMU
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-purple-500/20 border border-purple-400/35 text-purple-200 flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5 text-teal-300" />
            Live
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? "Unmute microphone" : "Microphone active"}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isMuted
                ? "bg-amber-500/90 text-slate-950"
                : "bg-emerald-500 text-white shadow-[0_0_16px_rgba(16,185,129,0.55)]"
            }`}
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize voice overlay"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/18 text-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Center Compact Professional HUMU Crest Logo System */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="relative flex items-center justify-center w-44 h-44 sm:w-48 sm:h-48">
          {/* Outer atmospheric glow */}
          <div
            className="absolute inset-2 rounded-full blur-xl transition-all duration-300 pointer-events-none"
            style={{
              transform: `scale(${dynamicScale * 1.05})`,
              background: isSpeaking
                ? "radial-gradient(circle, rgba(45,212,191,0.38) 0%, rgba(56,189,248,0.08) 65%, transparent 100%)"
                : isThinking
                ? "radial-gradient(circle, rgba(250,204,21,0.28) 0%, rgba(168,85,247,0.14) 65%, transparent 100%)"
                : "radial-gradient(circle, rgba(168,85,247,0.36) 0%, rgba(59,130,246,0.12) 65%, transparent 100%)",
            }}
          />

          {/* Precision rotating orbital arc ring */}
          <div
            aria-hidden="true"
            className="absolute inset-3 rounded-full border border-dashed pointer-events-none animate-humu-halo"
            style={{
              borderColor: isSpeaking
                ? "rgba(94, 234, 212, 0.5)"
                : isThinking
                ? "rgba(253, 224, 71, 0.55)"
                : "rgba(192, 132, 252, 0.45)",
            }}
          />

          {/* Subtle audio ripple ring */}
          {(isSpeaking || phase === "listening") && !isMuted && (
            <div
              aria-hidden="true"
              className="absolute inset-5 rounded-full border pointer-events-none animate-humu-ripple"
              style={{
                borderColor: isSpeaking
                  ? "rgba(45, 212, 191, 0.55)"
                  : "rgba(168, 85, 247, 0.45)",
              }}
            />
          )}

          {/* Compact Professional Medallion Logo Button */}
          <button
            type="button"
            onClick={() => {
              if (isSpeaking) onInterrupt();
              else if (isMuted) onToggleMute();
            }}
            aria-label={
              isSpeaking
                ? "Tap logo to interrupt HUMU"
                : isMuted
                ? "Tap logo to unmute"
                : "HUMU is listening"
            }
            className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 border-2"
            style={{
              transform: `scale(${dynamicScale})`,
              background: isSpeaking
                ? "radial-gradient(circle at 30% 25%, rgba(20, 184, 166, 0.35) 0%, rgba(13, 18, 48, 0.96) 72%)"
                : isError
                ? "radial-gradient(circle at 30% 25%, rgba(225, 29, 72, 0.35) 0%, rgba(19, 12, 42, 0.96) 72%)"
                : "radial-gradient(circle at 30% 25%, rgba(147, 51, 234, 0.35) 0%, rgba(11, 8, 36, 0.96) 72%)",
              borderColor: isSpeaking
                ? "rgba(94, 234, 212, 0.85)"
                : isThinking
                ? "rgba(253, 224, 71, 0.8)"
                : isError
                ? "rgba(251, 113, 133, 0.8)"
                : "rgba(216, 180, 254, 0.78)",
              boxShadow: isSpeaking
                ? "0 0 36px rgba(45,212,191,0.45), inset 0 1px 12px rgba(94,234,212,0.3)"
                : "0 0 36px rgba(168,85,247,0.42), inset 0 1px 12px rgba(232,121,249,0.28)",
            }}
          >
            <HumuCrownCrest
              isSpeaking={isSpeaking}
              isThinking={isThinking}
              isError={isError}
              audioLevel={audioLevel}
            />
          </button>
        </div>

        {/* Status Text */}
        <h2 className="mt-5 font-display italic text-2xl sm:text-3xl font-semibold text-white tracking-tight">
          {statusHeading}
        </h2>
        <p className="mt-2 max-w-xs text-xs sm:text-sm text-slate-300/80 leading-relaxed">
          Keeps listening if you leave this screen. Tap the logo to interrupt.
        </p>

        {/* Live Transcript / Error Card */}
        {(userTranscript || assistantTranscript || errorMessage) && (
          <div className="mt-5 w-full max-w-md rounded-2xl px-4 py-3 bg-white/[0.06] border border-purple-400/25 backdrop-blur-md text-left space-y-1.5">
            {errorMessage ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-rose-200 leading-relaxed">{errorMessage}</p>
                <div className="flex items-center gap-2 shrink-0">
                  {onOpenPermissions && (
                    <button
                      type="button"
                      onClick={onOpenPermissions}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-purple-300/35 text-xs font-semibold text-white cursor-pointer"
                    >
                      পারমিশন দেখুন
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onRetry}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-purple-600/80 text-xs font-semibold text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {userTranscript && (
                  <p className="text-xs text-sky-200/90 line-clamp-2">
                    <span className="font-semibold text-sky-300">You: </span>
                    {userTranscript}
                  </p>
                )}
                {assistantTranscript && (
                  <p className="text-xs sm:text-sm text-white/95 line-clamp-3 leading-relaxed">
                    {assistantTranscript}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Bottom 3 Call Controls: Mute · End · Minimize */}
      <footer className="relative z-10 max-w-md w-full mx-auto px-8 pb-[calc(env(safe-area-inset-bottom)+2.25rem)] pt-4 flex items-center justify-around">
        <button
          type="button"
          onClick={onToggleMute}
          className="flex flex-col items-center gap-2 cursor-pointer group"
        >
          <span
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors border ${
              isMuted
                ? "bg-amber-500/25 border-amber-400/70 text-amber-200"
                : "bg-white/10 border-white/15 text-white group-hover:bg-white/20"
            }`}
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </span>
          <span className="text-xs font-medium text-slate-300">
            {isMuted ? "Unmute" : "Mute"}
          </span>
        </button>

        <button
          type="button"
          onClick={onEnd}
          className="flex flex-col items-center gap-2 cursor-pointer group"
        >
          <span className="w-16 h-16 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center shadow-[0_0_28px_rgba(244,63,94,0.6)] transition-transform active:scale-95">
            <PhoneOff className="w-7 h-7" />
          </span>
          <span className="text-xs font-medium text-slate-300">End</span>
        </button>

        <button
          type="button"
          onClick={onMinimize}
          className="flex flex-col items-center gap-2 cursor-pointer group"
        >
          <span className="w-14 h-14 rounded-full bg-white/10 border border-white/15 text-white group-hover:bg-white/20 flex items-center justify-center transition-colors">
            <ChevronDown className="w-6 h-6" />
          </span>
          <span className="text-xs font-medium text-slate-300">Minimize</span>
        </button>
      </footer>
    </div>
  );
}
