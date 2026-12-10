import { useState } from "react";
import type { AssistantState, AvatarPresetId } from "../types/humu";

export const DEFAULT_HUMU_AVATAR_SRC =
  "/assets/aistudio/file_0000000050308208b19926b3a6294270_0094bd3b.png";

interface HumuAvatarProps {
  avatarId: AvatarPresetId;
  customAvatarDataUrl?: string;
  state: AssistantState;
  size?: "md" | "lg";
  onClick?: () => void;
}

function ButterflySvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M18 15C15 7 5 2 2 8C0 13 6 18 14 17C8 20 5 27 10 29C14 30 17 24 18 19C19 24 22 30 26 29C31 27 28 20 22 17C30 18 36 13 34 8C31 2 21 7 18 15Z"
        fill="url(#bfGrad)"
        stroke="#F5D0FE"
        strokeWidth="1"
      />
      <defs>
        <linearGradient id="bfGrad" x1="2" y1="4" x2="34" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F472B6" />
          <stop offset="0.5" stopColor="#C084FC" />
          <stop offset="1" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function HumuAvatar({
  avatarId,
  customAvatarDataUrl,
  state,
  size = "lg",
  onClick,
}: HumuAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dimClass =
    size === "lg"
      ? "w-52 h-52 sm:w-60 sm:h-60"
      : "w-36 h-36 sm:w-44 sm:h-44";

  const isListening = state === "listening";
  const isSpeaking = state === "speaking";
  const isProcessing = state === "processing";

  const imageSrc =
    avatarId === "custom" && customAvatarDataUrl
      ? customAvatarDataUrl
      : avatarId === "humu_portrait"
      ? DEFAULT_HUMU_AVATAR_SRC
      : null;

  return (
    <div className="relative flex items-center justify-center py-3 select-none">
      {/* Ambient Radial Aura */}
      <div
        className={`pointer-events-none absolute rounded-full blur-3xl transition-all duration-500 ${
          size === "lg" ? "w-72 h-72" : "w-48 h-48"
        } ${
          isListening
            ? "bg-gradient-to-tr from-sky-500/45 via-fuchsia-500/40 to-purple-600/45 scale-110"
            : isSpeaking
            ? "bg-gradient-to-tr from-fuchsia-500/50 via-purple-500/45 to-cyan-400/40 scale-110"
            : isProcessing
            ? "bg-gradient-to-tr from-indigo-500/45 via-purple-500/45 to-sky-400/45 scale-105"
            : "bg-gradient-to-tr from-purple-600/35 via-fuchsia-500/25 to-blue-500/30"
        }`}
      />

      {/* Listening Ripple Rings */}
      {isListening && (
        <>
          <span className="pointer-events-none absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full border-2 border-sky-400/60 animate-humu-ripple" />
          <span
            className="pointer-events-none absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full border-2 border-fuchsia-400/55 animate-humu-ripple"
            style={{ animationDelay: "0.75s" }}
          />
        </>
      )}

      {/* Speaking Energy Rings */}
      {isSpeaking && (
        <span className="pointer-events-none absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full border-2 border-fuchsia-400/75 shadow-[0_0_32px_rgba(232,121,249,0.5)] animate-humu-speak" />
      )}

      {/* Floating Neon Butterflies matching reference artwork */}
      <ButterflySvg className="pointer-events-none absolute -top-1 left-2 sm:left-4 w-7 h-7 drop-shadow-[0_0_10px_rgba(232,121,249,0.85)] animate-humu-butterfly" />
      <ButterflySvg
        className="pointer-events-none absolute top-6 -right-1 sm:right-1 w-8 h-8 drop-shadow-[0_0_12px_rgba(168,85,247,0.9)] animate-humu-butterfly"
      />
      <ButterflySvg className="pointer-events-none absolute bottom-4 -left-1 sm:left-3 w-5 h-5 drop-shadow-[0_0_8px_rgba(56,189,248,0.8)] animate-humu-butterfly" />

      {/* Outer Rotating Neon Halo Ring */}
      <div
        className={`relative ${dimClass} flex items-center justify-center ${
          isSpeaking
            ? "animate-humu-speak"
            : "animate-humu-breathe"
        }`}
      >
        <div
          className={`absolute -inset-2 rounded-full p-[3px] ${
            isProcessing ? "animate-humu-halo" : ""
          }`}
          style={{
            background: isListening
              ? "conic-gradient(from 0deg, #38bdf8, #a855f7, #f472b6, #38bdf8)"
              : isSpeaking
              ? "conic-gradient(from 90deg, #f472b6, #c084fc, #38bdf8, #f472b6)"
              : "conic-gradient(from 180deg, #a855f7, #ec4899, #3b82f6, #a855f7)",
            boxShadow:
              "0 0 28px rgba(168,85,247,0.65), 0 0 54px rgba(59,130,246,0.35)",
          }}
        >
          <div className="w-full h-full rounded-full bg-[#09051f]" />
        </div>

        {/* Main Interactive Avatar Frame */}
        <button
          type="button"
          onClick={onClick}
          aria-label="Activate HUMU AI voice assistant"
          className="relative w-full h-full rounded-full overflow-hidden border-2 border-white/25 shadow-[inset_0_0_30px_rgba(168,85,247,0.5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer group"
        >
          {imageSrc && !imgFailed ? (
            <img
              src={imageSrc}
              alt="HUMU AI Assistant Avatar"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
            />
          ) : avatarId === "celestial_halo" ? (
            <div className="w-full h-full bg-gradient-to-b from-[#1e104b] via-[#150c38] to-[#08051a] flex items-center justify-center relative">
              <div className="w-28 h-28 rounded-full border-4 border-fuchsia-400/80 shadow-[0_0_35px_rgba(232,121,249,0.8)] flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-blue-500 via-purple-500 to-fuchsia-400 shadow-[0_0_25px_rgba(56,189,248,0.8)]" />
              </div>
            </div>
          ) : avatarId === "cyber_butterfly" ? (
            <div className="w-full h-full bg-gradient-to-br from-[#17093b] via-[#27105c] to-[#0b1847] flex items-center justify-center">
              <ButterflySvg className="w-28 h-28 drop-shadow-[0_0_22px_rgba(232,121,249,0.9)]" />
            </div>
          ) : (
            <div className="w-full h-full bg-gradient-to-tr from-[#0b123b] via-[#2a115e] to-[#4a1163] flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-28 h-28" aria-hidden="true">
                <polygon
                  points="60,12 104,42 88,98 32,98 16,42"
                  fill="none"
                  stroke="#E879F9"
                  strokeWidth="2.5"
                />
                <polygon
                  points="60,26 90,48 78,86 42,86 30,48"
                  fill="rgba(139,92,246,0.28)"
                  stroke="#38BDF8"
                  strokeWidth="2"
                />
                <circle cx="60" cy="58" r="10" fill="#F0ABFC" />
              </svg>
            </div>
          )}

          {/* Subtle Neon Rim Scrim */}
          <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/20 bg-gradient-to-t from-[#140736]/50 via-transparent to-sky-400/10" />
        </button>
      </div>
    </div>
  );
}
