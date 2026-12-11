import { useState } from "react";
import { Mic, Square, Volume2, VolumeX } from "lucide-react";
import type { AssistantState, UserSettings } from "../types/humu";
import { HumuAvatar } from "./HumuAvatar";

interface VoiceScreenProps {
  settings: UserSettings;
  assistantState: AssistantState;
  audioLevels: number[];
  interimTranscript: string;
  lastTranscript: string;
  lastReply: string;
  micError: string | null;
  onStartVoice: (langOverride?: string) => void;
  onStopListening: () => void;
  onStopSpeaking: () => void;
  onReplayReply: () => void;
  onQuickPrompt: (prompt: string) => void;
  onOpenLiveOrb?: () => void;
  onOpenPermissions?: () => void;
}

export function VoiceScreen({
  settings,
  assistantState,
  audioLevels,
  interimTranscript,
  lastTranscript,
  lastReply,
  micError,
  onStartVoice,
  onStopListening,
  onStopSpeaking,
  onReplayReply,
  onQuickPrompt,
  onOpenLiveOrb,
  onOpenPermissions,
}: VoiceScreenProps) {
  const [voiceLang, setVoiceLang] = useState<"en-US" | "bn-BD">(
    settings.language === "en" ? "en-US" : settings.speechLang || "bn-BD"
  );

  const isListening = assistantState === "listening";
  const isSpeaking = assistantState === "speaking";
  const isProcessing = assistantState === "processing";

  return (
    <div className="max-w-3xl mx-auto px-4 pt-4 pb-24 flex flex-col items-center gap-5">
      {/* Language Selector */}
      <div className="flex items-center gap-2 p-1 rounded-xl humu-neon-card">
        <button
          type="button"
          onClick={() => setVoiceLang("en-US")}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            voiceLang === "en-US"
              ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
              : "text-purple-200 hover:text-white"
          }`}
        >
          English (US)
        </button>
        <button
          type="button"
          onClick={() => setVoiceLang("bn-BD")}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            voiceLang === "bn-BD"
              ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
              : "text-purple-200 hover:text-white"
          }`}
        >
          বাংলা (Bengali)
        </button>
      </div>

      {/* Central Animated Avatar */}
      <HumuAvatar
        avatarId={settings.avatarId}
        customAvatarDataUrl={settings.customAvatarDataUrl}
        state={assistantState}
        size="lg"
        onClick={() =>
          isListening
            ? onStopListening()
            : isSpeaking
            ? onStopSpeaking()
            : onStartVoice(voiceLang)
        }
      />

      {/* Soundwave Visualizer */}
      <div className="w-full max-w-md humu-neon-card rounded-2xl p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-white">
            {assistantState === "mic_unavailable"
              ? "Microphone unavailable"
              : isListening
              ? "Listening..."
              : isProcessing
              ? "Processing..."
              : isSpeaking
              ? "HUMU AI is speaking..."
              : "Tap microphone to speak"}
          </span>
          {isSpeaking && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="px-3 py-1 rounded-lg text-xs font-medium bg-rose-500/20 border border-rose-400/40 text-rose-200 flex items-center gap-1 cursor-pointer"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>Stop</span>
            </button>
          )}
        </div>

        <div className="h-8 flex items-center gap-1.5" aria-hidden="true">
          {audioLevels.map((lvl, idx) => {
            const h = isListening
              ? Math.max(20, Math.round(lvl * 100))
              : isSpeaking
              ? 35 + ((idx * 23 + 20) % 60)
              : 18;
            return (
              <span
                key={idx}
                className={`flex-1 rounded-full transition-all duration-100 ${
                  isListening
                    ? "bg-gradient-to-t from-sky-400 to-fuchsia-400"
                    : isSpeaking
                    ? "bg-gradient-to-t from-fuchsia-400 to-purple-300 animate-pulse"
                    : "bg-purple-400/30"
                }`}
                style={{ height: `${h}%` }}
              />
            );
          })}
        </div>

        {micError && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-500/10 border border-rose-400/25 px-3 py-2">
            <p className="text-xs text-rose-200 leading-relaxed">{micError}</p>
            {onOpenPermissions && (
              <button
                type="button"
                onClick={onOpenPermissions}
                className="shrink-0 min-h-[34px] px-3 rounded-lg bg-violet-500/25 border border-violet-300/45 text-[11px] font-semibold text-white cursor-pointer"
              >
                পারমিশন চেক করুন →
              </button>
            )}
          </div>
        )}

        {(interimTranscript || lastTranscript) && (
          <div className="mt-3 pt-3 border-t border-purple-400/20">
            <p className="text-[11px] text-sky-300 font-medium">You said</p>
            <p className="text-sm text-white mt-0.5">
              {interimTranscript || lastTranscript}
            </p>
          </div>
        )}

        {lastReply && (
          <div className="mt-3 pt-3 border-t border-purple-400/20">
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-fuchsia-300 font-medium">HUMU AI</p>
              <button
                type="button"
                onClick={onReplayReply}
                className="text-xs text-sky-200 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
            </div>
            <p className="text-sm text-purple-100 mt-1 leading-relaxed whitespace-pre-wrap">
              {lastReply}
            </p>
          </div>
        )}
      </div>

      {/* Primary Mic Control & Real-Time Live Orb Launcher */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {onOpenLiveOrb && (
          <button
            type="button"
            onClick={onOpenLiveOrb}
            className="min-h-[52px] px-6 py-3 rounded-2xl font-display font-bold text-sm sm:text-base text-white bg-gradient-to-r from-teal-500 via-purple-600 to-indigo-600 border border-teal-300/60 shadow-[0_0_24px_rgba(45,212,191,0.45)] flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
          >
            <Mic className="w-5 h-5" />
            <span>Start Live Call (Fast)</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => (isListening ? onStopListening() : onStartVoice(voiceLang))}
          className={`min-h-[52px] px-6 py-3 rounded-2xl font-display font-bold text-sm sm:text-base text-white flex items-center gap-2.5 cursor-pointer transition-transform active:scale-95 ${
            isListening
              ? "bg-rose-600/80 border border-rose-300/60 shadow-[0_0_24px_rgba(244,63,94,0.5)]"
              : "humu-orb-glow border border-purple-200/60"
          }`}
        >
          {isListening ? (
            <>
              <Square className="w-4 h-4 fill-current" />
              <span>Stop listening</span>
            </>
          ) : (
            <>
              <Mic className="w-5 h-5" />
              <span>Standard Mic</span>
            </>
          )}
        </button>
      </div>

      {/* Quick Spoken Queries */}
      <div className="w-full max-w-md flex flex-wrap justify-center gap-2">
        {[
          "তোমার মালিক কে বা তোমাকে কে বানিয়েছে?",
          "আজকের আবহাওয়া কেমন হতে পারে?",
          "What can you help me with today?",
        ].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onQuickPrompt(q)}
            className="px-3 py-2 rounded-xl text-xs font-medium humu-neon-card text-purple-100 hover:border-fuchsia-400/65 cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
