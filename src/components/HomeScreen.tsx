import { useState, type FormEvent } from "react";
import {
  AlarmClock,
  Camera,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Cpu,
  MapPin,
  MessageSquareText,
  Mic,
  RefreshCw,
  Send,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import type {
  AlarmItem,
  AppScreen,
  AssistantState,
  UserSettings,
  WeatherData,
} from "../types/humu";
import { HumuAvatar } from "./HumuAvatar";
import { LiveListeningBar } from "./LiveListeningBar";

interface HomeScreenProps {
  settings: UserSettings;
  formattedTime: string;
  formattedDate: string;
  weather: WeatherData | null;
  displayTemp: string | null;
  weatherLoading: boolean;
  weatherError: string | null;
  onRefreshWeather: () => void;
  assistantState: AssistantState;
  audioLevels: number[];
  interimTranscript: string;
  lastReplyPreview?: string;
  micError?: string | null;
  alarms: AlarmItem[];
  onToggleAlarm: (id: string) => void;
  onRemoveAlarm: (id: string) => void;
  onChangeSpeechLang: (lang: "bn-BD" | "en-US") => void;
  onToggleAlwaysOn: () => void;
  onNavigate: (screen: AppScreen) => void;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
  onAvatarTap: () => void;
  onQuickAsk: (text: string) => void;
  onOpenPermissions?: () => void;
}

function WeatherIcon({ icon }: { icon?: string }) {
  switch (icon) {
    case "sun":
      return <Sun className="w-5 h-5 text-amber-300" />;
    case "sun-cloud":
    case "cloud-sun":
      return <CloudSun className="w-5 h-5 text-sky-300" />;
    case "cloud":
      return <Cloud className="w-5 h-5 text-slate-300" />;
    case "fog":
      return <CloudFog className="w-5 h-5 text-purple-200" />;
    case "drizzle":
      return <CloudDrizzle className="w-5 h-5 text-sky-300" />;
    case "rain":
      return <CloudRain className="w-5 h-5 text-sky-400" />;
    case "snow":
      return <CloudSnow className="w-5 h-5 text-cyan-200" />;
    case "storm":
      return <CloudLightning className="w-5 h-5 text-fuchsia-300" />;
    default:
      return <CloudSun className="w-5 h-5 text-sky-300" />;
  }
}

export function HomeScreen({
  settings,
  formattedTime,
  formattedDate,
  weather,
  displayTemp,
  weatherLoading,
  weatherError,
  onRefreshWeather,
  assistantState,
  audioLevels,
  interimTranscript,
  lastReplyPreview,
  micError,
  alarms,
  onToggleAlarm,
  onRemoveAlarm,
  onChangeSpeechLang,
  onToggleAlwaysOn,
  onNavigate,
  onToggleListening,
  onStopSpeaking,
  onAvatarTap,
  onQuickAsk,
  onOpenPermissions,
}: HomeScreenProps) {
  const [quickInput, setQuickInput] = useState("");
  const activeAlarms = alarms.filter((a) => a.enabled);

  const handleQuickSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = quickInput.trim();
    if (!text) return;
    setQuickInput("");
    onQuickAsk(text);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 pt-3 pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
        {/* Left / Top Column: Personalized Dashboard + Central AI Avatar */}
        <div className="lg:col-span-6 flex flex-col gap-3.5">
          {/* Personalized Dashboard */}
          <section
            aria-label="Personalized Dashboard"
            className="humu-neon-card rounded-2xl p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                  Welcome back, {settings.userName || "Friend"}
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-purple-200/80">
                  {formattedDate}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono-num text-lg sm:text-xl font-semibold text-sky-300 tracking-tight">
                  {formattedTime}
                </p>
              </div>
            </div>

            {/* Live Weather Row */}
            <div className="mt-3 pt-3 border-t border-purple-400/20 flex items-center justify-between gap-3">
              {weatherLoading && !weather ? (
                <div className="flex items-center gap-2 text-xs text-purple-200/75">
                  <RefreshCw className="w-4 h-4 animate-spin text-sky-300" />
                  <span>Fetching live local weather...</span>
                </div>
              ) : weatherError && !weather ? (
                <div className="flex flex-wrap items-center justify-between w-full gap-2">
                  <span className="text-xs text-rose-200 leading-snug">
                    {weatherError}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {onOpenPermissions && (
                      <button
                        type="button"
                        onClick={onOpenPermissions}
                        className="text-xs font-medium text-violet-200 hover:text-white underline cursor-pointer"
                      >
                        পারমিশন দেখুন
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onRefreshWeather}
                      className="text-xs font-medium text-sky-300 hover:text-white underline cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : weather ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <WeatherIcon icon={weather.icon} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                        <span className="font-mono-num">{displayTemp}</span>
                        <span className="text-purple-300/60" aria-hidden="true">·</span>
                        <span className="truncate text-purple-100">{weather.condition}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-sky-200/80 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-fuchsia-300" />
                        <span className="truncate">{weather.location}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshWeather}
                    aria-label="Refresh live weather"
                    title="Refresh live weather"
                    className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-purple-200 hover:text-white hover:bg-purple-500/20 transition-colors cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${weatherLoading ? "animate-spin text-sky-300" : ""}`}
                    />
                  </button>
                </>
              ) : null}
            </div>

            {/* Active Alarms Chip Strip */}
            {activeAlarms.length > 0 && (
              <div className="mt-2.5 pt-2.5 border-t border-purple-400/15 flex flex-wrap gap-2">
                {activeAlarms.map((alarm) => (
                  <div
                    key={alarm.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/20 border border-fuchsia-400/40 text-xs text-purple-100"
                  >
                    <AlarmClock className="w-3.5 h-3.5 text-sky-300" />
                    <button
                      type="button"
                      onClick={() => onToggleAlarm(alarm.id)}
                      className="font-mono-num font-semibold cursor-pointer"
                    >
                      {alarm.time24}
                    </button>
                    {alarm.label && (
                      <span className="text-purple-200/75 truncate max-w-[100px]">
                        · {alarm.label}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveAlarm(alarm.id)}
                      aria-label="Remove alarm"
                      className="text-purple-300 hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Central AI Avatar Stage with flanking greetings + Tap to Talk */}
          <section
            aria-label="HUMU AI Assistant Character"
            className="relative flex flex-col items-center justify-center py-1"
          >
            <div className="w-full flex items-center justify-center gap-2 sm:gap-4">
              <div className="hidden sm:block text-right max-w-[110px] text-xs italic text-purple-200/75 leading-snug select-none">
                Hi,
                <br />
                I&apos;m HUMU ♡
              </div>

              <HumuAvatar
                avatarId={settings.avatarId}
                customAvatarDataUrl={settings.customAvatarDataUrl}
                state={assistantState}
                size="lg"
                onClick={onAvatarTap}
              />

              <div className="hidden sm:block text-left max-w-[110px] text-xs italic text-sky-200/75 leading-snug select-none">
                Always
                <br />
                Here For You ♡
              </div>
            </div>

            <button
              type="button"
              onClick={onAvatarTap}
              className="mt-1 px-4 py-1.5 rounded-full bg-purple-600/25 hover:bg-purple-500/35 border border-fuchsia-400/45 text-xs font-semibold text-white flex items-center gap-1.5 shadow-[0_0_16px_rgba(192,132,252,0.28)] cursor-pointer transition-all"
            >
              <Mic className="w-3.5 h-3.5 text-sky-300" />
              <span>
                {assistantState === "listening"
                  ? "Live Listening Active"
                  : assistantState === "speaking"
                  ? "HUMU is speaking..."
                  : assistantState === "processing"
                  ? "Thinking..."
                  : "Tap to Talk · Live Voice"}
              </span>
            </button>
          </section>
        </div>

        {/* Right / Bottom Column: Inline Quick Ask + 4 Main Function Buttons + Live Listening Bar */}
        <div className="lg:col-span-6 flex flex-col gap-3.5">
          {/* Quick Inline "Ask me anything..." Composer matching video */}
          <form
            onSubmit={handleQuickSubmit}
            className="humu-neon-card rounded-2xl p-1.5 pl-3.5 flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-fuchsia-300 shrink-0" />
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder="Ask me anything..."
              className="flex-1 bg-transparent text-sm text-white placeholder-purple-300/60 focus:outline-none py-2"
            />
            <button
              type="submit"
              disabled={!quickInput.trim()}
              aria-label="Send quick question"
              className="w-10 h-10 rounded-xl humu-orb-glow text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0 transition-transform active:scale-95"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* 4 Main Function Buttons */}
          <section
            aria-label="Core Assistant Modes"
            className="grid grid-cols-2 gap-3.5"
          >
            {/* 1. CHAT WITH AI */}
            <button
              type="button"
              onClick={() => onNavigate("chat")}
              className="humu-neon-btn rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[112px] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600/50 to-fuchsia-500/40 border border-fuchsia-300/45 flex items-center justify-center text-fuchsia-200 shadow-[0_0_14px_rgba(232,121,249,0.35)]">
                <MessageSquareText className="w-5 h-5" />
              </div>
              <div className="mt-2.5">
                <span className="block font-display text-sm sm:text-base font-bold text-white tracking-wide">
                  CHAT WITH AI
                </span>
                <span className="mt-0.5 block text-xs text-purple-200/75">
                  Text, images & voice
                </span>
              </div>
            </button>

            {/* 2. VOICE ASSISTANT */}
            <button
              type="button"
              onClick={onAvatarTap}
              className="humu-neon-btn rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[112px] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600/50 to-sky-400/40 border border-sky-300/45 flex items-center justify-center text-sky-200 shadow-[0_0_14px_rgba(56,189,248,0.35)]">
                <Mic className="w-5 h-5" />
              </div>
              <div className="mt-2.5">
                <span className="block font-display text-sm sm:text-base font-bold text-white tracking-wide">
                  VOICE ASSISTANT
                </span>
                <span className="mt-0.5 block text-xs text-sky-200/75">
                  Real-time Live Call
                </span>
              </div>
            </button>

            {/* 3. CAMERA */}
            <button
              type="button"
              onClick={() => onNavigate("camera")}
              className="humu-neon-btn rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[112px] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600/50 to-purple-500/40 border border-purple-300/45 flex items-center justify-center text-purple-200 shadow-[0_0_14px_rgba(168,85,247,0.35)]">
                <Camera className="w-5 h-5" />
              </div>
              <div className="mt-2.5">
                <span className="block font-display text-sm sm:text-base font-bold text-white tracking-wide">
                  CAMERA
                </span>
                <span className="mt-0.5 block text-xs text-purple-200/75">
                  Capture & analyze
                </span>
              </div>
            </button>

            {/* 4. JARVIS MODE */}
            <button
              type="button"
              onClick={() => onNavigate("jarvis")}
              className="humu-neon-btn rounded-2xl p-4 sm:p-5 text-left flex flex-col justify-between min-h-[112px] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-fuchsia-600/50 to-sky-500/40 border border-sky-300/50 flex items-center justify-center text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.4)]">
                <Cpu className="w-5 h-5" />
              </div>
              <div className="mt-2.5">
                <span className="block font-display text-sm sm:text-base font-bold text-white tracking-wide">
                  JARVIS MODE
                </span>
                <span className="mt-0.5 block text-xs text-sky-200/75">
                  Hands-free BN & EN
                </span>
              </div>
            </button>
          </section>

          {/* Live Listening Bar */}
          <LiveListeningBar
            state={assistantState}
            speechLang={settings.speechLang || "bn-BD"}
            alwaysOnMode={Boolean(settings.alwaysOnMode)}
            audioLevels={audioLevels}
            interimTranscript={interimTranscript}
            lastReplyPreview={lastReplyPreview}
            micError={micError}
            onChangeSpeechLang={onChangeSpeechLang}
            onToggleAlwaysOn={onToggleAlwaysOn}
            onToggleListening={onToggleListening}
            onStopSpeaking={onStopSpeaking}
            onOpenChat={() => onNavigate("chat")}
            onOpenPermissions={onOpenPermissions}
          />
        </div>
      </div>
    </div>
  );
}
