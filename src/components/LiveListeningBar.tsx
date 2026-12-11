import { Mic, MicOff, Radio, Square, Volume2 } from "lucide-react";
import type { AssistantState } from "../types/humu";

interface LiveListeningBarProps {
  state: AssistantState;
  speechLang: "bn-BD" | "en-US";
  alwaysOnMode: boolean;
  audioLevels: number[];
  interimTranscript: string;
  lastReplyPreview?: string;
  micError?: string | null;
  onChangeSpeechLang: (lang: "bn-BD" | "en-US") => void;
  onToggleAlwaysOn: () => void;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
  onOpenChat?: () => void;
  onOpenPermissions?: () => void;
}

export function LiveListeningBar({
  state,
  speechLang,
  alwaysOnMode,
  audioLevels,
  interimTranscript,
  lastReplyPreview,
  micError,
  onChangeSpeechLang,
  onToggleAlwaysOn,
  onToggleListening,
  onStopSpeaking,
  onOpenChat,
  onOpenPermissions,
}: LiveListeningBarProps) {
  const isListening = state === "listening";
  const isProcessing = state === "processing";
  const isSpeaking = state === "speaking";
  const isUnavailable = state === "mic_unavailable";

  const statusText = isUnavailable
    ? "Microphone unavailable"
    : isListening
    ? alwaysOnMode
      ? "24/7 Listening..."
      : "Listening..."
    : isProcessing
    ? "Thinking..."
    : isSpeaking
    ? "HUMU AI is speaking..."
    : alwaysOnMode
    ? "24/7 Active · Tap mic"
    : "Tap to speak";

  return (
    <div
      className={`w-full rounded-2xl p-4 transition-all duration-300 ${
        isListening
          ? "humu-neon-card-blue border-sky-400/75 shadow-[0_0_32px_rgba(56,189,248,0.28)]"
          : isSpeaking
          ? "humu-neon-card border-fuchsia-400/75 shadow-[0_0_32px_rgba(232,121,249,0.28)]"
          : isUnavailable
          ? "humu-neon-card border-rose-400/55"
          : "humu-neon-card"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Microphone / Action Button */}
        <button
          type="button"
          onClick={isSpeaking ? onStopSpeaking : onToggleListening}
          aria-label={isListening ? "Stop listening" : isSpeaking ? "Stop speaking" : "Tap to speak"}
          className={`shrink-0 min-w-[48px] min-h-[48px] w-12 h-12 rounded-full flex items-center justify-center text-white transition-transform active:scale-95 cursor-pointer ${
            isListening
              ? "bg-gradient-to-tr from-sky-500 to-purple-500 shadow-[0_0_22px_rgba(56,189,248,0.7)]"
              : isSpeaking
              ? "bg-gradient-to-tr from-fuchsia-500 to-purple-600 shadow-[0_0_22px_rgba(232,121,249,0.7)]"
              : isUnavailable
              ? "bg-rose-500/25 border border-rose-400/50 text-rose-200"
              : "humu-orb-glow"
          }`}
        >
          {isListening ? (
            <Square className="w-4 h-4 fill-current" />
          ) : isSpeaking ? (
            <Volume2 className="w-5 h-5" />
          ) : isUnavailable ? (
            <MicOff className="w-5 h-5" />
          ) : (
            <Mic className="w-5 h-5" />
          )}
        </button>

        {/* Center Status + 24/7 + Language Switch + Live Sound Waves */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm sm:text-base font-semibold text-white truncate">
              {statusText}
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleAlwaysOn}
                title="24/7 Hands-Free Continuous Listening"
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 cursor-pointer transition-colors ${
                  alwaysOnMode
                    ? "bg-emerald-500/25 border-emerald-400/60 text-emerald-200"
                    : "bg-[#08051c] border-purple-400/30 text-purple-300 hover:text-white"
                }`}
              >
                <Radio className="w-3 h-3" />
                <span>24/7</span>
              </button>

              {!isListening && !isSpeaking && (
                <div className="flex items-center rounded-lg bg-[#08051c] border border-purple-400/30 p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeSpeechLang("bn-BD")}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                      speechLang === "bn-BD"
                        ? "bg-purple-600 text-white"
                        : "text-purple-300 hover:text-white"
                    }`}
                  >
                    বাংলা
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSpeechLang("en-US")}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                      speechLang === "en-US"
                        ? "bg-sky-600 text-white"
                        : "text-purple-300 hover:text-white"
                    }`}
                  >
                    EN
                  </button>
                </div>
              )}

              {isListening && (
                <button
                  type="button"
                  onClick={onToggleListening}
                  className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-500/20 text-rose-200 border border-rose-400/40 hover:bg-rose-500/30 transition-colors cursor-pointer"
                >
                  Stop listening
                </button>
              )}
              {isSpeaking && (
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium bg-purple-500/25 text-purple-100 border border-purple-400/40 hover:bg-purple-500/35 transition-colors cursor-pointer"
                >
                  Stop
                </button>
              )}
            </div>
          </div>

          {/* Animated Sound Waves */}
          <div className="mt-2 h-6 flex items-center gap-1" aria-hidden="true">
            {audioLevels.map((lvl, idx) => {
              const activeHeight = isListening
                ? Math.max(20, Math.round(lvl * 100))
                : isSpeaking
                ? 30 + ((idx * 19 + 35) % 65)
                : isProcessing
                ? 25 + ((idx % 3) * 20)
                : 18;
              return (
                <span
                  key={idx}
                  className={`flex-1 rounded-full transition-all duration-100 ${
                    isListening
                      ? "bg-gradient-to-t from-sky-400 to-fuchsia-400"
                      : isSpeaking
                      ? "bg-gradient-to-t from-fuchsia-400 to-purple-300 animate-pulse"
                      : isProcessing
                      ? "bg-purple-400/60 animate-pulse"
                      : "bg-purple-400/25"
                  }`}
                  style={{ height: `${activeHeight}%` }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {interimTranscript && (
        <p className="mt-2.5 text-xs sm:text-sm text-sky-200 italic truncate">
          “{interimTranscript}”
        </p>
      )}
      {micError && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-500/10 border border-rose-400/25 px-3 py-2">
          <p className="text-xs text-rose-200/95 leading-relaxed">{micError}</p>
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
      {!interimTranscript && !micError && lastReplyPreview && (
        <button
          type="button"
          onClick={onOpenChat}
          className="mt-2.5 w-full text-left text-xs sm:text-sm text-purple-100/85 hover:text-white line-clamp-2 cursor-pointer"
        >
          {lastReplyPreview}
        </button>
      )}
    </div>
  );
}
