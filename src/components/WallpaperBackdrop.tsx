import type { WallpaperPresetId } from "../types/humu";
import { DEFAULT_HUMU_AVATAR_SRC } from "./HumuAvatar";

interface WallpaperBackdropProps {
  wallpaperId: WallpaperPresetId;
  customWallpaperDataUrl?: string;
}

function BlossomCluster({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 260" fill="none" className={className} aria-hidden="true">
      {/* Branch lines */}
      <path
        d="M-10 10C48 34 115 70 190 78M45 45C78 90 110 135 162 150M95 55C142 35 200 32 252 14"
        stroke="#4C1D95"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Glowing Neon Purple/Pink Cherry Blossoms */}
      {[
        { cx: 36, cy: 36, r: 22 },
        { cx: 88, cy: 52, r: 25 },
        { cx: 146, cy: 40, r: 20 },
        { cx: 202, cy: 30, r: 17 },
        { cx: 118, cy: 102, r: 21 },
        { cx: 64, cy: 110, r: 18 },
        { cx: 172, cy: 84, r: 19 },
        { cx: 240, cy: 18, r: 15 },
      ].map((f, idx) => (
        <g key={idx} transform={`translate(${f.cx}, ${f.cy})`}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy={-f.r * 0.58}
              rx={f.r * 0.42}
              ry={f.r * 0.62}
              transform={`rotate(${deg})`}
              fill="url(#petalGrad)"
              opacity="0.88"
            />
          ))}
          <circle cx="0" cy="0" r={f.r * 0.22} fill="#FDE047" opacity="0.9" />
        </g>
      ))}
      <defs>
        <radialGradient id="petalGrad" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#F5D0FE" />
          <stop offset="55%" stopColor="#E879F9" />
          <stop offset="100%" stopColor="#7E22CE" />
        </radialGradient>
      </defs>
    </svg>
  );
}

function BottomFlowers({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 140" fill="none" className={className} aria-hidden="true">
      {[
        { x: 35, y: 108, s: 1.05 },
        { x: 96, y: 118, s: 0.9 },
        { x: 152, y: 124, s: 0.78 },
        { x: 272, y: 124, s: 0.8 },
        { x: 328, y: 116, s: 0.95 },
        { x: 386, y: 106, s: 1.08 },
      ].map((b, idx) => (
        <g key={idx} transform={`translate(${b.x}, ${b.y}) scale(${b.s})`}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-18"
              rx="8"
              ry="16"
              transform={`rotate(${deg})`}
              fill="url(#botPetal)"
              opacity="0.82"
            />
          ))}
          <circle cx="0" cy="0" r="6" fill="#FDE68A" />
        </g>
      ))}
      <defs>
        <linearGradient id="botPetal" x1="0" y1="-32" x2="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F472B6" />
          <stop offset="0.6" stopColor="#C084FC" />
          <stop offset="1" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function WallpaperBackdrop({
  wallpaperId,
  customWallpaperDataUrl,
}: WallpaperBackdropProps) {
  if (wallpaperId === "custom" && customWallpaperDataUrl) {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src={customWallpaperDataUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060418]/70 via-[#080522]/65 to-[#060314]/88" />
      </div>
    );
  }

  if (wallpaperId === "reference_full") {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src={DEFAULT_HUMU_AVATAR_SRC}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top scale-105 opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07051c]/75 via-[#090624]/60 to-[#060314]/92 backdrop-blur-[2px]" />
      </div>
    );
  }

  if (wallpaperId === "midnight_neon") {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 humu-bg-canvas" />
    );
  }

  // Default: "screenshot_bloom" — exact neon purple, electric blue, cherry blossom & halo ambiance from reference screenshot
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        background:
          "radial-gradient(circle at 50% 34%, rgba(168, 85, 247, 0.36) 0%, rgba(37, 99, 235, 0.28) 38%, rgba(7, 5, 32, 0.96) 76%), linear-gradient(180deg, #060936 0%, #140842 46%, #07031c 100%)",
      }}
    >
      {/* Radiant Electric Blue & Magenta Halo Ring behind viewport center */}
      <div
        className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] sm:w-[540px] sm:h-[540px] rounded-full opacity-55 blur-[1px]"
        style={{
          border: "3px solid rgba(232, 121, 249, 0.55)",
          boxShadow:
            "0 0 60px rgba(168, 85, 247, 0.55), inset 0 0 60px rgba(56, 189, 248, 0.35)",
        }}
      />

      {/* Top-left glowing cherry blossom branches matching screenshot */}
      <BlossomCluster className="absolute -top-4 -left-6 w-64 sm:w-80 opacity-75 drop-shadow-[0_0_22px_rgba(232,121,249,0.5)]" />

      {/* Bottom glowing purple-pink blossom border matching screenshot */}
      <BottomFlowers className="absolute bottom-12 left-0 right-0 w-full max-w-4xl mx-auto opacity-65 drop-shadow-[0_0_18px_rgba(232,121,249,0.45)]" />

      {/* Soft readability scrim so foreground UI stays sharp */}
      <div className="absolute inset-0 bg-[#060418]/32" />
    </div>
  );
}
