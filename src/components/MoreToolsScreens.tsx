import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Battery,
  Bell,
  Check,
  Copy,
  ExternalLink,
  Flashlight,
  Globe,
  HelpCircle,
  Info,
  Languages,
  Search,
  Sparkles,
  Timer,
  Trash2,
  Volume2,
  Wifi,
} from "lucide-react";
import {
  generateForgeOutput,
  searchInternet,
  translateText,
} from "../services/api";
import type {
  AppScreen,
  ChatSource,
  HistoryEntry,
  NotificationItem,
  UserSettings,
} from "../types/humu";
import { PermissionControlPanel } from "./PermissionControlPanel";

/* 1. INTERNET SEARCH SCREEN */
export function InternetSearchScreen({
  settings,
  onAddHistory,
  onSpeak,
}: {
  settings: UserSettings;
  onAddHistory: (entry: HistoryEntry) => void;
  onSpeak: (text: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ answer: string; sources: ChatSource[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (qOverride?: string) => {
    const q = (qOverride ?? query).trim();
    if (!q || loading) return;
    setLoading(true);
    setError(null);
    try {
      const data = await searchInternet({
        query: q,
        language: settings.language,
      });
      setResult(data);
      onAddHistory({
        id: `${Date.now()}-search`,
        category: "search",
        prompt: q,
        response: data.answer,
        sources: data.sources,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-24 space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch();
        }}
        className="humu-neon-card rounded-2xl p-2.5 flex items-center gap-2"
      >
        <Globe className="w-5 h-5 text-sky-300 ml-2 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the live web in English or বাংলা..."
          className="flex-1 bg-transparent px-2 py-2 text-sm text-white placeholder:text-purple-300/50 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="min-h-[42px] px-4 rounded-xl humu-orb-glow text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>{loading ? "Searching..." : "Search"}</span>
        </button>
      </form>

      {error && (
        <div className="rounded-xl p-3 bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200">
          {error}
        </div>
      )}

      {result && (
        <div className="humu-neon-card-blue rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-sky-200">
              Web Search Summary
            </h3>
            <button
              type="button"
              onClick={() => onSpeak(result.answer)}
              className="px-3 py-1.5 rounded-lg text-xs text-sky-100 bg-sky-500/20 border border-sky-400/40 flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Speak</span>
            </button>
          </div>
          <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
            {result.answer}
          </p>
          {result.sources.length > 0 && (
            <div className="pt-3 border-t border-sky-400/20 space-y-1.5">
              <p className="text-xs font-semibold text-sky-300">Verified Sources</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {result.sources.map((src, idx) => (
                  <a
                    key={idx}
                    href={src.uri}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl bg-[#08051c] border border-sky-400/25 hover:border-sky-300 flex items-center gap-2 text-xs text-sky-200 truncate"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{src.title}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* 2. AI TRANSLATOR SCREEN */
const LANG_OPTIONS = [
  "Auto-detect",
  "Bengali",
  "English",
  "Hindi",
  "Arabic",
  "Spanish",
  "French",
  "Japanese",
  "Korean",
  "German",
];

export function TranslatorScreen({
  onAddHistory,
  onSpeak,
}: {
  onAddHistory: (entry: HistoryEntry) => void;
  onSpeak: (text: string, langHint?: "en" | "bn") => void;
}) {
  const [sourceLang, setSourceLang] = useState("Auto-detect");
  const [targetLang, setTargetLang] = useState("Bengali");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState<{
    translatedText: string;
    detectedSourceLanguage: string;
    pronunciationGuide?: string;
    culturalNote?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTranslate = async () => {
    if (!text.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await translateText({ text: text.trim(), sourceLang, targetLang });
      setOutput(res);
      onAddHistory({
        id: `${Date.now()}-tr`,
        category: "translator",
        prompt: `${sourceLang} -> ${targetLang}: ${text.trim()}`,
        response: res.translatedText,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Translation failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-24 space-y-4">
      <div className="humu-neon-card rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-2">
          <select
            value={sourceLang}
            onChange={(e) => setSourceLang(e.target.value)}
            className="flex-1 px-3 py-2.5 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs sm:text-sm text-white"
          >
            {LANG_OPTIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              if (sourceLang === "Auto-detect") return;
              const prevSrc = sourceLang;
              setSourceLang(targetLang);
              setTargetLang(prevSrc);
            }}
            aria-label="Swap languages"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-purple-900/50 border border-purple-400/35 flex items-center justify-center text-purple-200 cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            className="flex-1 px-3 py-2.5 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs sm:text-sm text-white"
          >
            {LANG_OPTIONS.filter((l) => l !== "Auto-detect").map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter text to translate..."
          className="w-full p-3.5 rounded-xl bg-[#08051c] border border-purple-400/35 text-sm text-white placeholder:text-purple-300/50 focus:outline-none focus:border-sky-400"
        />

        <button
          type="button"
          onClick={handleTranslate}
          disabled={loading || !text.trim()}
          className="w-full min-h-[46px] rounded-xl humu-orb-glow text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
        >
          <Languages className="w-4 h-4" />
          <span>{loading ? "Translating..." : "Translate"}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl p-3 bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200">
          {error}
        </div>
      )}

      {output && (
        <div className="humu-neon-card-blue rounded-2xl p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sky-300">
              Detected: {output.detectedSourceLanguage} → {targetLang}
            </span>
            <button
              type="button"
              onClick={() =>
                onSpeak(
                  output.translatedText,
                  targetLang === "Bengali" ? "bn" : undefined
                )
              }
              className="px-3 py-1 rounded-lg text-xs text-sky-100 bg-sky-500/20 border border-sky-400/40 flex items-center gap-1 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Listen</span>
            </button>
          </div>
          <p className="text-base text-white leading-relaxed">
            {output.translatedText}
          </p>
          {output.pronunciationGuide && (
            <p className="text-xs text-purple-200/85">
              Pronunciation: {output.pronunciationGuide}
            </p>
          )}
          {output.culturalNote && (
            <p className="text-xs text-sky-200/80 pt-1 border-t border-sky-400/20">
              Note: {output.culturalNote}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* 3. AI FORGE SCREEN */
export function AiForgeScreen({
  onAddHistory,
  onSpeak,
}: {
  onAddHistory: (entry: HistoryEntry) => void;
  onSpeak: (text: string) => void;
}) {
  const [mode, setMode] = useState("Email Drafter");
  const [tone, setTone] = useState("Professional");
  const [language, setLanguage] = useState("English");
  const [prompt, setPrompt] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleForge = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await generateForgeOutput({
        mode,
        prompt: prompt.trim(),
        tone,
        language,
      });
      setOutput(res.output);
      onAddHistory({
        id: `${Date.now()}-forge`,
        category: "forge",
        prompt: `${mode}: ${prompt.trim()}`,
        response: res.output,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-24 space-y-4">
      <div className="humu-neon-card rounded-2xl p-4 space-y-3.5">
        <div className="flex flex-wrap gap-2">
          {[
            "Email Drafter",
            "Code Assistant",
            "Social Post",
            "Smart Summary",
            "Bengali Creative Writing",
          ].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                mode === m
                  ? "bg-purple-600/45 border-fuchsia-400 text-white"
                  : "bg-[#08051c] border-purple-500/30 text-purple-200"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs text-white"
          >
            <option>Professional</option>
            <option>Friendly</option>
            <option>Concise</option>
            <option>Poetic</option>
            <option>Technical</option>
          </select>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs text-white"
          >
            <option>English</option>
            <option>Bengali (বাংলা)</option>
          </select>
        </div>

        <textarea
          rows={4}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe what you want AI Forge to craft..."
          className="w-full p-3.5 rounded-xl bg-[#08051c] border border-purple-400/35 text-sm text-white placeholder:text-purple-300/50 focus:outline-none focus:border-sky-400"
        />

        <button
          type="button"
          onClick={handleForge}
          disabled={loading || !prompt.trim()}
          className="w-full min-h-[46px] rounded-xl humu-orb-glow text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{loading ? "Forging..." : "Generate with AI Forge"}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl p-3 bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200">
          {error}
        </div>
      )}

      {output && (
        <div className="humu-neon-card-blue rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sky-300">
              {mode} Output
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSpeak(output)}
                className="px-2.5 py-1 rounded-lg text-xs text-sky-100 bg-sky-500/20 flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Speak</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(output);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                }}
                className="px-2.5 py-1 rounded-lg text-xs text-purple-100 bg-purple-500/25 flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>
          <pre className="text-sm text-slate-100 whitespace-pre-wrap font-sans leading-relaxed">
            {output}
          </pre>
        </div>
      )}
    </div>
  );
}

/* 4. PHONE CONTROL SCREEN */
export function PhoneControlScreen({
  settings,
  setSettings,
  notifications,
  onAddNotification,
  timerSecondsLeft,
  onStartTimer,
  onStopTimer,
  onSpeak,
  onNavigate,
}: {
  settings: UserSettings;
  setSettings: (val: UserSettings | ((prev: UserSettings) => UserSettings)) => void;
  notifications: NotificationItem[];
  onAddNotification: (n: NotificationItem) => void;
  timerSecondsLeft: number | null;
  onStartTimer: (sec: number) => void;
  onStopTimer: () => void;
  onSpeak: (text: string) => void;
  onNavigate: (screen: AppScreen) => void;
}) {
  const [batteryInfo, setBatteryInfo] = useState<string>("Checking...");
  const [torchOpen, setTorchOpen] = useState(false);
  const [customTimerSec, setCustomTimerSec] = useState(60);

  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean }>;
    };
    if (nav.getBattery) {
      nav
        .getBattery()
        .then((b) =>
          setBatteryInfo(
            `${Math.round(b.level * 100)}% (${b.charging ? "Charging" : "Discharging"})`
          )
        )
        .catch(() => setBatteryInfo("Restricted by browser"));
    } else {
      setBatteryInfo("Not exposed by browser");
    }
  }, []);

  const requestBrowserNotifications = async () => {
    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission();
    }
    setSettings((p) => ({
      ...p,
      notificationReadAllowed: !p.notificationReadAllowed,
    }));
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-24 space-y-4">
      {/* All Assistant Permissions & Controls */}
      <PermissionControlPanel
        settings={settings}
        setSettings={setSettings}
        onOpenCameraScreen={() => onNavigate("camera")}
      />

      {/* Real Device Telemetry */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="humu-neon-card rounded-2xl p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-purple-600/35 border border-purple-400/40 flex items-center justify-center text-fuchsia-200">
            <Battery className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-purple-200/80">Device Battery</p>
            <p className="text-sm font-bold text-white font-mono-num">{batteryInfo}</p>
          </div>
        </div>

        <div className="humu-neon-card-blue rounded-2xl p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-sky-600/35 border border-sky-400/40 flex items-center justify-center text-sky-200">
            <Wifi className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-sky-200/80">Network State</p>
            <p className="text-sm font-bold text-white">
              {navigator.onLine ? "Online & Connected" : "Offline"}
            </p>
          </div>
        </div>
      </div>

      {/* Timer & Screen Flashlight */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="humu-neon-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white flex items-center gap-2">
              <Timer className="w-4 h-4 text-sky-300" />
              <span>Quick Timer</span>
            </span>
            {timerSecondsLeft !== null && (
              <span className="font-mono-num text-sm font-bold text-fuchsia-300">
                {timerSecondsLeft}s
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={5}
              max={3600}
              value={customTimerSec}
              onChange={(e) => setCustomTimerSec(Number(e.target.value))}
              className="w-24 px-3 py-2 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs text-white font-mono-num"
            />
            {timerSecondsLeft === null ? (
              <button
                type="button"
                onClick={() => onStartTimer(Math.max(5, customTimerSec))}
                className="flex-1 min-h-[40px] rounded-xl humu-orb-glow text-white text-xs font-semibold cursor-pointer"
              >
                Start Timer
              </button>
            ) : (
              <button
                type="button"
                onClick={onStopTimer}
                className="flex-1 min-h-[40px] rounded-xl bg-rose-500/80 text-white text-xs font-semibold cursor-pointer"
              >
                Cancel Timer
              </button>
            )}
          </div>
        </div>

        <div className="humu-neon-card rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-white flex items-center gap-2">
              <Flashlight className="w-4 h-4 text-amber-300" />
              <span>Screen Torch</span>
            </p>
            <p className="text-xs text-purple-200/75 mt-0.5">
              Full-brightness white screen lamp
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTorchOpen(true)}
            className="min-h-[42px] px-4 rounded-xl bg-amber-400/20 border border-amber-300/50 text-amber-100 text-xs font-semibold cursor-pointer"
          >
            Turn On
          </button>
        </div>
      </div>

      {/* Supported App Launcher */}
      <div className="humu-neon-card rounded-2xl p-4 space-y-3">
        <h3 className="font-display text-sm font-bold text-white">
          Quick App Launcher
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: "YouTube", url: "https://www.youtube.com" },
            { label: "Google Maps", url: "https://maps.google.com" },
            { label: "Gmail", url: "https://mail.google.com" },
            { label: "Calendar", url: "https://calendar.google.com" },
            { label: "WhatsApp Web", url: "https://web.whatsapp.com" },
            { label: "Spotify", url: "https://open.spotify.com" },
          ].map((app) => (
            <a
              key={app.label}
              href={app.url}
              target="_blank"
              rel="noreferrer"
              className="p-3 rounded-xl bg-[#08051c] border border-purple-500/30 hover:border-sky-400/70 flex items-center justify-between text-xs font-semibold text-purple-100"
            >
              <span>{app.label}</span>
              <ExternalLink className="w-3.5 h-3.5 text-sky-300" />
            </a>
          ))}
          <button
            type="button"
            onClick={() => onNavigate("camera")}
            className="p-3 rounded-xl bg-[#08051c] border border-purple-500/30 hover:border-fuchsia-400/70 text-left text-xs font-semibold text-purple-100 cursor-pointer"
          >
            Camera Vision
          </button>
          <button
            type="button"
            onClick={() => onNavigate("translator")}
            className="p-3 rounded-xl bg-[#08051c] border border-purple-500/30 hover:border-fuchsia-400/70 text-left text-xs font-semibold text-purple-100 cursor-pointer"
          >
            Translator
          </button>
        </div>
      </div>

      {/* Explicit Notification Reading Manager */}
      <div className="humu-neon-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-fuchsia-300" />
            <h3 className="font-display text-sm font-bold text-white">
              Notification Reader (Explicit Permission)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={requestBrowserNotifications}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                settings.notificationReadAllowed
                  ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
                  : "bg-purple-900/50 border-purple-400/40 text-purple-200"
              }`}
            >
              {settings.notificationReadAllowed ? "Reading Allowed" : "Grant Permission"}
            </button>
            <button
              type="button"
              onClick={() =>
                onAddNotification({
                  id: `${Date.now()}`,
                  app: "HUMU Reminder",
                  title: "Evening Check-In",
                  body: "Remember to review your saved notes and schedule.",
                  time: new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                })
              }
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-500/20 border border-sky-400/40 text-sky-100 cursor-pointer"
            >
              Add Reminder Alert
            </button>
          </div>
        </div>

        {notifications.length === 0 ? (
          <p className="text-xs text-purple-200/70">No alerts in queue.</p>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="p-3 rounded-xl bg-[#08051c] border border-purple-500/25 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {n.app} · {n.title}
                  </p>
                  <p className="text-xs text-purple-200/75 truncate">{n.body}</p>
                </div>
                <button
                  type="button"
                  disabled={!settings.notificationReadAllowed}
                  onClick={() => onSpeak(`${n.app}: ${n.title}. ${n.body}`)}
                  className="shrink-0 px-3 py-1.5 rounded-lg text-xs bg-sky-500/20 text-sky-100 disabled:opacity-40 cursor-pointer"
                >
                  Read Aloud
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Screen Torch Overlay */}
      {torchOpen && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-6">
          <button
            type="button"
            onClick={() => setTorchOpen(false)}
            className="px-6 py-3 rounded-2xl bg-slate-900 text-white text-sm font-bold shadow-xl cursor-pointer"
          >
            Turn Off Torch
          </button>
        </div>
      )}
    </div>
  );
}

/* 5. HISTORY SCREEN */
export function HistoryScreen({
  history,
  onDeleteEntry,
  onClearHistory,
  onSpeak,
}: {
  history: HistoryEntry[];
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
  onSpeak: (text: string) => void;
}) {
  const [filter, setFilter] = useState<string>("all");
  const filtered =
    filter === "all" ? history : history.filter((h) => h.category === filter);

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-24 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {["all", "chat", "voice", "camera", "jarvis", "search", "translator", "forge"].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize border cursor-pointer ${
                  filter === cat
                    ? "bg-purple-600/45 border-fuchsia-400 text-white"
                    : "bg-[#0a0622] border-purple-500/25 text-purple-200"
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/40 cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="humu-neon-card rounded-2xl p-6 text-center text-sm text-purple-200/75">
          No saved activity in this category yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div key={item.id} className="humu-neon-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-sky-300 capitalize">
                  {item.category} ·{" "}
                  {new Date(item.timestamp).toLocaleString([], {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSpeak(item.response)}
                    aria-label="Speak response"
                    className="p-1.5 rounded-lg text-sky-200 hover:bg-sky-500/20 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(item.id)}
                    aria-label="Delete entry"
                    className="p-1.5 rounded-lg text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-xs font-semibold text-fuchsia-200">
                Prompt: {item.prompt}
              </p>
              <p className="text-sm text-slate-100 line-clamp-4 whitespace-pre-wrap">
                {item.response}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* 6. HELP & SUPPORT SCREEN */
export function HelpScreen() {
  return (
    <div className="max-w-3xl mx-auto px-4 pt-4 pb-24 space-y-4">
      <div className="humu-neon-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="w-5 h-5 text-sky-300" />
          <h2 className="font-display text-lg font-bold text-white">
            Using HUMU AI Effectively
          </h2>
        </div>
        <div className="space-y-3 text-sm text-purple-100/90 leading-relaxed">
          <p>
            <strong>Voice & Central AI Orb:</strong> Tap the glowing orb in the bottom bar or the Live Listening panel to speak. Grant microphone access when prompted by your browser.
          </p>
          <p>
            <strong>Jarvis Mode (Bengali & English):</strong> Say commands like “Open YouTube”, “Search latest football scores”, “Set a timer for 45 seconds”, or in Bengali “আজকের আবহাওয়া বলো” and “ইউটিউব খোলো”.
          </p>
          <p>
            <strong>Camera Vision:</strong> Switch between rear and front camera, capture a photo, or upload from your gallery to ask HUMU AI to analyze objects, scenes, or text.
          </p>
          <p>
            <strong>Live Weather:</strong> Allow location permission for automatic local weather, or choose any city manually in Settings.
          </p>
        </div>
      </div>
    </div>
  );
}

/* 7. ABOUT HUMU AI SCREEN */
export function AboutScreen() {
  return (
    <div className="max-w-3xl mx-auto px-4 pt-4 pb-24 space-y-4">
      <div className="humu-neon-card-blue rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <Info className="w-5 h-5 text-fuchsia-300" />
          <h2 className="font-display text-lg font-bold text-white">
            About HUMU AI
          </h2>
        </div>
        <p className="text-sm text-purple-100/90 leading-relaxed">
          HUMU AI is your bilingual personal assistant designed with a luminous purple and electric blue interface. It combines real-time voice interaction, multimodal camera understanding, live local weather, web-grounded search, translation, creative drafting, and permission-safe device utilities.
        </p>
        <p className="text-xs text-sky-200/80">
          Your personal profile, avatar choices, and conversation history are saved locally on your device, and sensitive Jarvis actions always ask for your confirmation.
        </p>
      </div>
    </div>
  );
}
