import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  Cpu,
  ExternalLink,
  Mic,
  ShieldCheck,
  Square,
  Timer,
  Volume2,
  X,
} from "lucide-react";
import { sendJarvisCommand } from "../services/api";
import type {
  AppScreen,
  AssistantState,
  HistoryEntry,
  JarvisResponse,
  NotificationItem,
  UserSettings,
  WeatherData,
} from "../types/humu";
import { HumuAvatar } from "./HumuAvatar";

interface JarvisScreenProps {
  settings: UserSettings;
  setSettings: (val: UserSettings | ((prev: UserSettings) => UserSettings)) => void;
  weather: WeatherData | null;
  assistantState: AssistantState;
  audioLevels: number[];
  interimTranscript: string;
  micError: string | null;
  notifications: NotificationItem[];
  onStartListening: (onFinal: (text: string) => void, continuous?: boolean) => void;
  onStopListening: () => void;
  onSpeak: (text: string, langHint?: "en" | "bn") => void;
  onStopSpeaking: () => void;
  onNavigate: (screen: AppScreen) => void;
  onAddHistory: (entry: HistoryEntry) => void;
  onClearHistory: () => void;
  onStartTimer: (seconds: number) => void;
  onOpenActionDraft: (draft: {
    type: "phone_call" | "send_sms";
    contactName: string;
    phoneNumber: string;
    smsBody: string;
  }) => void;
}

const APP_LAUNCH_URLS: Record<string, { label: string; url?: string; screen?: AppScreen }> = {
  youtube: { label: "YouTube", url: "https://www.youtube.com" },
  facebook: { label: "Facebook", url: "https://www.facebook.com" },
  google: { label: "Google", url: "https://www.google.com" },
  maps: { label: "Google Maps", url: "https://maps.google.com" },
  gmail: { label: "Gmail", url: "https://mail.google.com" },
  calendar: { label: "Google Calendar", url: "https://calendar.google.com" },
  whatsapp: { label: "WhatsApp Web", url: "https://web.whatsapp.com" },
  spotify: { label: "Spotify", url: "https://open.spotify.com" },
  calculator: { label: "Phone Control & Calculator", screen: "phone_control" },
  camera: { label: "Camera Vision", screen: "camera" },
  settings: { label: "Settings", screen: "settings" },
  translator: { label: "AI Translator", screen: "translator" },
  forge: { label: "AI Forge", screen: "forge" },
  search: { label: "Internet Search", screen: "search" },
  chat: { label: "Chat with AI", screen: "chat" },
  home: { label: "Home", screen: "home" },
};

export function JarvisScreen({
  settings,
  setSettings,
  weather,
  assistantState,
  audioLevels,
  interimTranscript,
  micError,
  notifications,
  onStartListening,
  onStopListening,
  onSpeak,
  onStopSpeaking,
  onNavigate,
  onAddHistory,
  onClearHistory,
  onStartTimer,
  onOpenActionDraft,
}: JarvisScreenProps) {
  const [jarvisActive, setJarvisActive] = useState(false);
  const [commandInput, setCommandInput] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<JarvisResponse | null>(null);
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<JarvisResponse | null>(null);

  const executeDeviceOrAppAction = async (res: JarvisResponse) => {
    if (res.intent === "phone_call") {
      onOpenActionDraft({
        type: "phone_call",
        contactName: res.contactName || "",
        phoneNumber: res.phoneNumber || "",
        smsBody: "",
      });
      setActionStatus(
        `Dialer ready${res.contactName ? ` for ${res.contactName}` : ""}.`
      );
      return;
    }

    if (res.intent === "send_sms") {
      onOpenActionDraft({
        type: "send_sms",
        contactName: res.contactName || "",
        phoneNumber: res.phoneNumber || "",
        smsBody: res.smsBody || "",
      });
      setActionStatus(
        `SMS composer opened${res.contactName ? ` for ${res.contactName}` : ""}.`
      );
      return;
    }

    if (res.intent === "open_app" && res.targetApp) {
      const appKey = res.targetApp.toLowerCase();
      const q = (res.searchQuery || "").trim();
      const target = APP_LAUNCH_URLS[appKey];
      if (target?.screen) {
        setActionStatus(`Opening ${target.label}...`);
        onNavigate(target.screen);
        return;
      }
      if (appKey === "youtube" && q) {
        setActionStatus(`Searching YouTube for "${q}"...`);
        const link = document.createElement("a");
        link.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.click();
        return;
      }
      if (appKey === "facebook") {
        const lowerQ = q.toLowerCase();
        const isOwnerQuery =
          q === "__OWNER_FB__" ||
          lowerQ.includes("rakib") ||
          lowerQ.includes("owner") ||
          q.includes("রাকিব") ||
          q.includes("মালিক");
        const savedFb = (settings.ownerFacebookUrl || "").trim();
        if (isOwnerQuery && savedFb) {
          setActionStatus("Opening Rakib Mahmud's Facebook Profile...");
          const link = document.createElement("a");
          link.href = savedFb.startsWith("http")
            ? savedFb
            : `https://www.facebook.com/${savedFb.replace(/^@/, "")}`;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.click();
          return;
        }
        if (q) {
          const term = q === "__OWNER_FB__" ? "Rakib Mahmud" : q;
          setActionStatus(`Searching Facebook for "${term}"...`);
          const link = document.createElement("a");
          link.href = `https://www.facebook.com/search/top/?q=${encodeURIComponent(term)}`;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.click();
          return;
        }
      }
      if (target?.url) {
        setActionStatus(`Opening ${target.label}...`);
        const link = document.createElement("a");
        link.href = target.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.click();
        return;
      }
    }

    if (res.intent === "device_action") {
      const act = res.deviceAction;
      if (act === "set_timer") {
        const secs = Math.max(5, Number(res.actionValue) || 60);
        onStartTimer(secs);
        setActionStatus(`Timer started for ${secs} seconds.`);
      } else if (act === "check_battery") {
        const nav = navigator as Navigator & {
          getBattery?: () => Promise<{ level: number; charging: boolean }>;
        };
        if (nav.getBattery) {
          const bat = await nav.getBattery();
          const msg = `Battery is at ${Math.round(bat.level * 100)}% (${
            bat.charging ? "charging" : "on battery"
          }).`;
          setActionStatus(msg);
          onSpeak(msg, res.detectedLanguage);
        } else {
          setActionStatus("Battery status API is restricted on this browser.");
        }
      } else if (act === "check_network") {
        const msg = navigator.onLine
          ? "Device is online and connected."
          : "Device appears offline.";
        setActionStatus(msg);
        onSpeak(msg, res.detectedLanguage);
      } else if (act === "check_weather") {
        const msg = weather
          ? `Current weather in ${weather.location}: ${weather.temperatureC}°C, ${weather.condition}.`
          : "Live weather is still loading.";
        setActionStatus(msg);
        onSpeak(msg, res.detectedLanguage);
      } else if (act === "read_notifications") {
        if (!settings.notificationReadAllowed) {
          setActionStatus(
            "নোটিফিকেশন পড়ার পারমিশন বন্ধ আছে — তাই নোটিফিকেশন পড়ে শোনাতে পারছি না। ওপরের বা Settings থেকে পারমিশন চালু করুন।"
          );
          return;
        }
        const summary =
          notifications.length === 0
            ? "You have no pending notifications."
            : notifications
                .map((n) => `${n.app}: ${n.title} — ${n.body}`)
                .join(". ");
        setActionStatus(summary);
        onSpeak(summary, res.detectedLanguage);
      } else if (act === "open_phone_control" || act === "toggle_torch") {
        onNavigate("phone_control");
      } else if (act === "clear_history") {
        onClearHistory();
        setActionStatus("Saved history has been cleared.");
      }
    }
  };

  const handleCommand = async (spokenCommand: string) => {
    const clean = spokenCommand.trim();
    if (!clean || processing) return;

    setProcessing(true);
    setError(null);
    setActionStatus(null);
    setPendingConfirm(null);

    try {
      const res = await sendJarvisCommand({
        command: clean,
        userName: settings.userName,
        notificationPermissionGranted: settings.notificationReadAllowed,
        weatherSummary: weather
          ? `${weather.location}: ${weather.temperatureC}°C, ${weather.condition}`
          : undefined,
        ownerFacebookUrl: settings.ownerFacebookUrl,
        contacts: (settings.contacts || []).map((c) => ({
          name: c.name,
          phone: c.phone,
        })),
      });

      setLastResult(res);
      onAddHistory({
        id: `${Date.now()}-jarvis`,
        category: "jarvis",
        prompt: clean,
        response: res.spokenReply,
        sources: res.sources,
        timestamp: new Date().toISOString(),
      });

      const needsConfirm =
        (settings.jarvisConfirmSensitive && res.requiresConfirmation) ||
        (res.deviceAction === "read_notifications" && !settings.notificationReadAllowed);

      if (needsConfirm) {
        setPendingConfirm(res);
        onSpeak(
          res.confirmationPrompt ||
            "This action needs your confirmation before I proceed. Please confirm on screen.",
          res.detectedLanguage
        );
      } else {
        onSpeak(res.spokenReply, res.detectedLanguage);
        await executeDeviceOrAppAction(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Jarvis command failed.");
    } finally {
      setProcessing(false);
    }
  };

  const toggleJarvisListening = () => {
    if (jarvisActive || assistantState === "listening") {
      setJarvisActive(false);
      onStopListening();
      return;
    }
    setJarvisActive(true);
    onStartListening((text) => handleCommand(text), true);
  };

  useEffect(() => {
    return () => {
      onStopListening();
    };
  }, [onStopListening]);

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-24 space-y-5">
      {/* Jarvis Status Header Card */}
      <div className="humu-neon-card-blue rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl humu-orb-glow flex items-center justify-center text-white">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Jarvis Hands-Free Mode
            </h2>
            <p className="text-xs text-sky-200/85">
              Understands Bengali (বাংলা) & English · Confirms sensitive actions
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleJarvisListening}
          className={`min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer transition-all ${
            jarvisActive && assistantState === "listening"
              ? "bg-rose-500/85 text-white border border-rose-300/60 shadow-[0_0_24px_rgba(244,63,94,0.5)]"
              : "humu-orb-glow text-white"
          }`}
        >
          {jarvisActive && assistantState === "listening" ? (
            <>
              <Square className="w-4 h-4 fill-current" />
              <span>Stop Jarvis</span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              <span>Activate Listening</span>
            </>
          )}
        </button>
      </div>

      {/* Ongoing Listening Indicator + Avatar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-5 flex flex-col items-center">
          <HumuAvatar
            avatarId={settings.avatarId}
            customAvatarDataUrl={settings.customAvatarDataUrl}
            state={
              processing
                ? "processing"
                : assistantState
            }
            size="md"
            onClick={toggleJarvisListening}
          />
          <div className="mt-2 flex items-center gap-2 text-xs font-medium text-sky-200">
            <span>
              {assistantState === "listening"
                ? "Ongoing Listening Active (BN / EN)"
                : processing
                ? "Processing command..."
                : assistantState === "speaking"
                ? "HUMU AI is speaking..."
                : "Tap avatar or Activate Listening"}
            </span>
          </div>
          {/* Soundwave bars */}
          <div className="mt-3 w-52 h-6 flex items-center gap-1" aria-hidden="true">
            {audioLevels.map((lvl, i) => (
              <span
                key={i}
                className={`flex-1 rounded-full transition-all duration-100 ${
                  assistantState === "listening"
                    ? "bg-gradient-to-t from-sky-400 to-fuchsia-400"
                    : "bg-purple-400/25"
                }`}
                style={{
                  height: `${
                    assistantState === "listening"
                      ? Math.max(20, Math.round(lvl * 100))
                      : 20
                  }%`,
                }}
              />
            ))}
          </div>
        </div>

        <div className="md:col-span-7 space-y-3.5">
          {/* Manual or Voice Command Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCommand(commandInput);
              setCommandInput("");
            }}
            className="humu-neon-card rounded-2xl p-2 flex items-center gap-2"
          >
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder="Type or speak in English or বাংলা..."
              className="flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder:text-purple-300/50 focus:outline-none"
            />
            <button
              type="submit"
              disabled={processing || !commandInput.trim()}
              className="min-h-[42px] px-4 rounded-xl humu-orb-glow text-white text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              Run
            </button>
          </form>

          {interimTranscript && (
            <p className="text-xs text-sky-300 italic px-1">
              Heard: “{interimTranscript}”
            </p>
          )}
          {micError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-500/12 border border-rose-400/30 px-3 py-2">
              <p className="text-xs text-rose-200 leading-relaxed">{micError}</p>
              <button
                type="button"
                onClick={() => onNavigate("settings")}
                className="shrink-0 min-h-[34px] px-3 rounded-lg bg-violet-500/25 border border-violet-300/45 text-[11px] font-semibold text-white cursor-pointer"
              >
                পারমিশন চেক করুন →
              </button>
            </div>
          )}

          {/* Notification Permission Gate */}
          <div className="humu-neon-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-fuchsia-300 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">
                  Read Notifications Permission
                </p>
                <p className="text-[11px] text-purple-200/75">
                  {settings.notificationReadAllowed
                    ? "Explicitly granted for Jarvis Mode"
                    : "Disabled — Jarvis will ask before reading"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  notificationReadAllowed: !prev.notificationReadAllowed,
                }))
              }
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                settings.notificationReadAllowed
                  ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
                  : "bg-purple-950/60 border-purple-400/35 text-purple-200"
              }`}
            >
              {settings.notificationReadAllowed ? "Allowed" : "Enable"}
            </button>
          </div>

          {/* Sensitive Action Confirmation Card */}
          {pendingConfirm && (
            <div className="rounded-2xl p-4 bg-amber-500/15 border border-amber-400/60 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-amber-100">
                    Confirmation Required
                  </h3>
                  <p className="text-xs text-amber-100/90 mt-1">
                    {pendingConfirm.confirmationPrompt ||
                      "Do you want Jarvis to proceed with this action?"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setPendingConfirm(null);
                    setActionStatus("Action cancelled.");
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-slate-900/70 border border-white/20 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const item = pendingConfirm;
                    setPendingConfirm(null);
                    if (item.deviceAction === "read_notifications") {
                      setSettings((p) => ({ ...p, notificationReadAllowed: true }));
                    }
                    await executeDeviceOrAppAction(item);
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-500/80 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Confirm & Run</span>
                </button>
              </div>
            </div>
          )}

          {/* Jarvis Response Card */}
          {(lastResult || actionStatus || error) && (
            <div className="humu-neon-card rounded-2xl p-4 space-y-2.5">
              {error && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-500/12 border border-rose-400/30 px-3 py-2">
                  <p className="text-xs text-rose-200 leading-relaxed">{error}</p>
                  <button
                    type="button"
                    onClick={() => onNavigate("settings")}
                    className="shrink-0 min-h-[34px] px-3 rounded-lg bg-violet-500/25 border border-violet-300/45 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    পারমিশন চেক করুন →
                  </button>
                </div>
              )}
              {lastResult && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {lastResult.detectedLanguage === "bn"
                          ? "Bengali Mode"
                          : "English Mode"}{" "}
                        · {lastResult.intent.replace("_", " ")}
                      </span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onSpeak(lastResult.spokenReply, lastResult.detectedLanguage)
                        }
                        className="p-1.5 rounded-lg text-sky-200 hover:bg-sky-500/20 cursor-pointer"
                        aria-label="Speak reply"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      {assistantState === "speaking" && (
                        <button
                          type="button"
                          onClick={onStopSpeaking}
                          className="px-2 py-1 rounded-lg text-xs bg-rose-500/20 text-rose-200 cursor-pointer"
                        >
                          Mute
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-white leading-relaxed">
                    {lastResult.spokenReply}
                  </p>
                  {lastResult.sources && lastResult.sources.length > 0 && (
                    <div className="pt-2 border-t border-purple-400/20 flex flex-wrap gap-2">
                      {lastResult.sources.slice(0, 3).map((s, idx) => (
                        <a
                          key={idx}
                          href={s.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-sky-300 underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{s.title}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </>
              )}
              {actionStatus && (
                <p className="text-xs text-fuchsia-200 pt-1">{actionStatus}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick Jarvis Commands (English & Bengali) */}
      <div className="humu-neon-card rounded-2xl p-4">
        <p className="text-xs font-semibold text-purple-200 mb-2.5 flex items-center gap-1.5">
          <Timer className="w-3.5 h-3.5 text-sky-300" />
          <span>Try Bilingual Voice or Tap Commands</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            "Open YouTube",
            "Search latest AI news today",
            "Set a timer for 30 seconds",
            "Check my battery level",
            "Read my notifications",
            "আজকের আবহাওয়া বলো",
            "ইউটিউব খোলো",
          ].map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => handleCommand(cmd)}
              className="px-3 py-2 rounded-xl text-xs font-medium bg-purple-900/45 border border-purple-400/35 text-purple-100 hover:border-sky-400/70 transition-colors cursor-pointer"
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
