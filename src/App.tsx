/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActionDispatchModal,
  type PendingActionDraft,
} from "./components/ActionDispatchModal";
import { BottomNavBar } from "./components/BottomNavBar";
import { CameraScreen } from "./components/CameraScreen";
import { ChatScreen } from "./components/ChatScreen";
import { Header } from "./components/Header";
import { HomeScreen } from "./components/HomeScreen";
import { JarvisScreen } from "./components/JarvisScreen";
import { LiveVoiceCallOverlay } from "./components/LiveVoiceCallOverlay";
import { MoreMenuScreen } from "./components/MoreMenuScreen";
import {
  AboutScreen,
  AiForgeScreen,
  HelpScreen,
  HistoryScreen,
  InternetSearchScreen,
  PhoneControlScreen,
  TranslatorScreen,
} from "./components/MoreToolsScreens";
import { NavigationDrawer } from "./components/NavigationDrawer";
import { OfflineIndicator } from "./components/PWAInstallButton";
import { SettingsScreen } from "./components/SettingsScreen";
import { VoiceScreen } from "./components/VoiceScreen";
import { WallpaperBackdrop } from "./components/WallpaperBackdrop";
import { useLiveTimeAndWeather } from "./hooks/useLiveTimeAndWeather";
import { useLiveVoiceSession } from "./hooks/useLiveVoiceSession";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useSpeechAssistant } from "./hooks/useSpeechAssistant";
import { fetchProactiveCheckIn, sendJarvisCommand } from "./services/api";
import type {
  AlarmItem,
  AppScreen,
  AssistantState,
  ChatMessage,
  HistoryEntry,
  LiveToolAction,
  NotificationItem,
  UserSettings,
} from "./types/humu";

const DEFAULT_SETTINGS: UserSettings = {
  userName: "Friend",
  avatarId: "humu_portrait",
  customAvatarDataUrl: "",
  wallpaperId: "screenshot_bloom",
  customWallpaperDataUrl: "",
  language: "auto",
  speechLang: "bn-BD",
  alwaysOnMode: true,
  proactiveCheckInMinutes: 30,
  contacts: [],
  clock24h: false,
  tempUnit: "C",
  voiceRate: 1,
  voicePitch: 1,
  selectedVoiceName: "",
  humuVoiceId: "Sulafat",
  autoSpeakReplies: true,
  jarvisConfirmSensitive: true,
  notificationReadAllowed: false,
  manualWeatherCity: null,
  aiResponseDepth: "balanced",
  keepScreenAwake: true,
};

const APP_URLS: Record<string, { url?: string; screen?: AppScreen }> = {
  youtube: { url: "https://www.youtube.com" },
  facebook: { url: "https://www.facebook.com" },
  google: { url: "https://www.google.com" },
  maps: { url: "https://maps.google.com" },
  gmail: { url: "https://mail.google.com" },
  calendar: { url: "https://calendar.google.com" },
  whatsapp: { url: "https://web.whatsapp.com" },
  spotify: { url: "https://open.spotify.com" },
  calculator: { screen: "phone_control" },
  camera: { screen: "camera" },
  settings: { screen: "settings" },
  translator: { screen: "translator" },
  forge: { screen: "forge" },
  search: { screen: "search" },
  chat: { screen: "chat" },
  home: { screen: "home" },
  history: { screen: "history" },
  jarvis: { screen: "jarvis" },
  phone_control: { screen: "phone_control" },
};

function openExternalUrlSafe(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function playTimerChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(587.33, ctx.currentTime + 0.45);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
  } catch {
    // Ignore audio context restriction
  }
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>("home");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [settings, setSettings] = useLocalStorage<UserSettings>(
    "humu_ai_settings_v1",
    DEFAULT_SETTINGS
  );
  const [chatMessages, setChatMessages] = useLocalStorage<ChatMessage[]>(
    "humu_ai_chat_v1",
    []
  );
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>(
    "humu_ai_history_v1",
    []
  );
  const [notifications, setNotifications] = useLocalStorage<NotificationItem[]>(
    "humu_ai_notifications_v1",
    []
  );
  const [alarms, setAlarms] = useLocalStorage<AlarmItem[]>(
    "humu_ai_alarms_v1",
    []
  );

  const [processingVoice, setProcessingVoice] = useState(false);
  const [lastVoiceTranscript, setLastVoiceTranscript] = useState("");
  const [lastVoiceReply, setLastVoiceReply] = useState("");
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number | null>(null);
  const [ringingAlarm, setRingingAlarm] = useState<AlarmItem | null>(null);
  const [actionDraft, setActionDraft] = useState<PendingActionDraft | null>(null);
  const [checkInBanner, setCheckInBanner] = useState<string | null>(null);
  const lastTriggeredAlarmKeyRef = useRef("");

  const userStoppedRef = useRef(false);
  const alwaysOnRef = useRef(Boolean(settings.alwaysOnMode));
  useEffect(() => {
    alwaysOnRef.current = Boolean(settings.alwaysOnMode);
  }, [settings.alwaysOnMode]);

  const {
    formattedTime,
    formattedDate,
    weather,
    displayTemp,
    weatherLoading,
    weatherError,
    refreshWeather,
  } = useLiveTimeAndWeather(settings);

  const speech = useSpeechAssistant(settings);

  const addHistory = useCallback(
    (entry: HistoryEntry) => {
      setHistory((prev) => [entry, ...prev].slice(0, 120));
    },
    [setHistory]
  );

  const executeAppLaunch = useCallback(
    (appName: string, query?: string) => {
      const key = appName.toLowerCase().trim();
      const q = (query || "").trim();

      if (key === "youtube" && q) {
        openExternalUrlSafe(
          `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
        );
        return;
      }
      if (key === "facebook") {
        const lowerQ = q.toLowerCase();
        const isOwnerQuery =
          q === "__OWNER_FB__" ||
          lowerQ.includes("rakib") ||
          lowerQ.includes("owner") ||
          q.includes("রাকিব") ||
          q.includes("মালিক");
        const savedFb = (settings.ownerFacebookUrl || "").trim();
        if (isOwnerQuery && savedFb) {
          const resolvedFb = savedFb.startsWith("http")
            ? savedFb
            : `https://www.facebook.com/${savedFb.replace(/^@/, "")}`;
          openExternalUrlSafe(resolvedFb);
          return;
        }
        if (q) {
          const searchTerm = q === "__OWNER_FB__" ? "Rakib Mahmud" : q;
          openExternalUrlSafe(
            `https://www.facebook.com/search/top/?q=${encodeURIComponent(searchTerm)}`
          );
          return;
        }
      }
      if ((key === "google" || key === "search") && q) {
        openExternalUrlSafe(
          `https://www.google.com/search?q=${encodeURIComponent(q)}`
        );
        return;
      }

      const target = APP_URLS[key];
      if (target?.screen) {
        setScreen(target.screen);
      } else if (target?.url) {
        openExternalUrlSafe(target.url);
      }
    },
    [settings.ownerFacebookUrl]
  );

  const liveVoiceRef = useRef<{
    setIsMinimized: (v: boolean) => void;
    stopLiveSession: () => void;
  } | null>(null);

  const handleLiveToolAction = useCallback(
    (action: LiveToolAction) => {
      const args = action.args || {};

      if (action.name === "phone_call") {
        liveVoiceRef.current?.setIsMinimized(true);
        setActionDraft({
          type: "phone_call",
          contactName: String(args.contactName || ""),
          phoneNumber: String(args.phoneNumber || ""),
          smsBody: "",
        });
      } else if (action.name === "send_sms") {
        liveVoiceRef.current?.setIsMinimized(true);
        setActionDraft({
          type: "send_sms",
          contactName: String(args.contactName || ""),
          phoneNumber: String(args.phoneNumber || ""),
          smsBody: String(args.smsBody || ""),
        });
      } else if (action.name === "open_app_or_url") {
        const appName = String(args.appName || "").trim();
        const query = args.query ? String(args.query) : undefined;
        if (appName) {
          liveVoiceRef.current?.setIsMinimized(true);
          executeAppLaunch(appName, query);
        }
      } else if (action.name === "manage_alarm_or_timer") {
        const op = String(args.operation || "");
        if (op === "set_alarm") {
          const time24 = String(args.time24 || "07:00").slice(0, 5);
          const label = String(args.label || "HUMU Alarm");
          setAlarms((prev) => [
            ...prev.filter((a) => a.time24 !== time24),
            { id: `${Date.now()}`, time24, label, enabled: true },
          ]);
        } else if (op === "cancel_alarm") {
          const targetTime = args.time24 ? String(args.time24).slice(0, 5) : "";
          setAlarms((prev) =>
            prev.map((a) =>
              !targetTime || a.time24 === targetTime ? { ...a, enabled: false } : a
            )
          );
          setRingingAlarm(null);
        } else if (op === "set_timer") {
          const secs = Math.max(5, Number(args.seconds) || 60);
          setTimerSecondsLeft(secs);
        } else if (op === "cancel_timer") {
          setTimerSecondsLeft(null);
        }
      } else if (action.name === "navigate_screen") {
        const target = String(args.screen || "").toLowerCase();
        if (target === "minimize_voice") {
          liveVoiceRef.current?.setIsMinimized(true);
        } else if (target === "end_voice") {
          liveVoiceRef.current?.stopLiveSession();
        } else if (APP_URLS[target]?.screen) {
          setScreen(APP_URLS[target].screen!);
          liveVoiceRef.current?.setIsMinimized(true);
        }
      }
    },
    [executeAppLaunch, setAlarms]
  );

  const weatherSummaryText = weather
    ? `${weather.location}: ${weather.temperatureC}°C, ${weather.condition}`
    : undefined;

  const liveVoice = useLiveVoiceSession({
    settings,
    weatherSummary: weatherSummaryText,
    alarms,
    onToolAction: handleLiveToolAction,
    onTurnComplete: (userSaid, aiReplied) => {
      if (userSaid) setLastVoiceTranscript(userSaid);
      if (aiReplied) setLastVoiceReply(aiReplied);

      const now = new Date().toISOString();
      if (userSaid) {
        setChatMessages((prev) => [
          ...prev,
          { id: `${Date.now()}-lu`, role: "user", text: userSaid, timestamp: now, mode: "voice" },
        ]);
      }
      if (aiReplied) {
        const aiId = `${Date.now()}-la`;
        setChatMessages((prev) => [
          ...prev,
          { id: aiId, role: "assistant", text: aiReplied, timestamp: now, mode: "voice" },
        ]);
        addHistory({
          id: aiId,
          category: "voice",
          prompt: userSaid || "Live voice conversation",
          response: aiReplied,
          timestamp: now,
        });
      }
    },
  });

  useEffect(() => {
    liveVoiceRef.current = {
      setIsMinimized: liveVoice.setIsMinimized,
      stopLiveSession: liveVoice.stopLiveSession,
    };
  }, [liveVoice.setIsMinimized, liveVoice.stopLiveSession]);

  // Unified Assistant State across Live Voice & Standard Mic
  const assistantState: AssistantState = liveVoice.isOpen
    ? liveVoice.phase === "speaking"
      ? "speaking"
      : liveVoice.phase === "thinking" || liveVoice.phase === "connecting"
      ? "processing"
      : liveVoice.phase === "error"
      ? "mic_unavailable"
      : "listening"
    : speech.micUnavailable
    ? "mic_unavailable"
    : speech.isListening
    ? "listening"
    : processingVoice
    ? "processing"
    : speech.isSpeaking
    ? "speaking"
    : "idle";

  // Active Timer Countdown
  useEffect(() => {
    if (timerSecondsLeft === null) return;
    if (timerSecondsLeft <= 0) {
      setTimerSecondsLeft(null);
      playTimerChime();
      speech.speak("Your timer has finished.");
      return;
    }
    const id = window.setTimeout(() => {
      setTimerSecondsLeft((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [timerSecondsLeft, speech]);

  // Clock Alarm Checker (checks every 2 seconds)
  useEffect(() => {
    const enabledAlarms = alarms.filter((a) => a.enabled);
    if (enabledAlarms.length === 0) return;

    const id = window.setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const currentHHMM = `${hh}:${mm}`;
      const minuteKey = `${now.toDateString()}-${currentHHMM}`;

      if (lastTriggeredAlarmKeyRef.current === minuteKey) return;
      const match = enabledAlarms.find((a) => a.time24 === currentHHMM);
      if (match) {
        lastTriggeredAlarmKeyRef.current = minuteKey;
        setRingingAlarm(match);
        playTimerChime();
      }
    }, 2000);

    return () => window.clearInterval(id);
  }, [alarms]);

  const handleVoiceQueryRef = useRef<(text: string) => void>(() => undefined);

  const resumeAlwaysOnListening = useCallback(() => {
    if (!alwaysOnRef.current || userStoppedRef.current || liveVoice.isOpen) return;
    window.setTimeout(() => {
      if (!alwaysOnRef.current || userStoppedRef.current || liveVoice.isOpen) return;
      speech.startListening(
        (nextText) => handleVoiceQueryRef.current(nextText),
        { langOverride: settings.speechLang || "bn-BD" }
      );
    }, 280);
  }, [liveVoice.isOpen, settings.speechLang, speech]);

  const handleVoiceQuery = useCallback(
    async (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean) return;
      speech.unlockPlaybackAudio();
      setLastVoiceTranscript(clean);
      setProcessingVoice(true);

      const userMsg: ChatMessage = {
        id: `${Date.now()}-vu`,
        role: "user",
        text: clean,
        timestamp: new Date().toISOString(),
        mode: "voice",
      };
      setChatMessages((prev) => [...prev, userMsg]);

      try {
        const res = await sendJarvisCommand({
          command: clean,
          userName: settings.userName,
          notificationPermissionGranted: settings.notificationReadAllowed,
          weatherSummary: weatherSummaryText,
          ownerFacebookUrl: settings.ownerFacebookUrl,
          contacts: (settings.contacts || []).map((c) => ({
            name: c.name,
            phone: c.phone,
          })),
        });

        setLastVoiceReply(res.spokenReply);

        const aiMsg: ChatMessage = {
          id: `${Date.now()}-va`,
          role: "assistant",
          text: res.spokenReply,
          sources: res.sources,
          timestamp: new Date().toISOString(),
          mode: "voice",
        };
        setChatMessages((prev) => [...prev, aiMsg]);
        addHistory({
          id: aiMsg.id,
          category: "voice",
          prompt: clean,
          response: res.spokenReply,
          sources: res.sources,
          timestamp: aiMsg.timestamp,
        });

        if (res.intent === "phone_call") {
          setActionDraft({
            type: "phone_call",
            contactName: res.contactName || "",
            phoneNumber: res.phoneNumber || "",
            smsBody: "",
          });
        } else if (res.intent === "send_sms") {
          setActionDraft({
            type: "send_sms",
            contactName: res.contactName || "",
            phoneNumber: res.phoneNumber || "",
            smsBody: res.smsBody || "",
          });
        } else if (res.intent === "open_app" && res.targetApp) {
          executeAppLaunch(res.targetApp, res.searchQuery);
        } else if (res.intent === "device_action") {
          if (res.deviceAction === "set_timer") {
            const secs = Math.max(5, Number(res.actionValue) || 60);
            setTimerSecondsLeft(secs);
          } else if (res.deviceAction === "set_alarm") {
            const time24 = (res.actionValue || "07:00").slice(0, 5);
            setAlarms((prev) => [
              ...prev.filter((a) => a.time24 !== time24),
              { id: `${Date.now()}`, time24, label: "HUMU Alarm", enabled: true },
            ]);
          } else if (res.deviceAction === "cancel_alarm") {
            setAlarms((prev) => prev.map((a) => ({ ...a, enabled: false })));
            setRingingAlarm(null);
          }
        }

        const langHint =
          res.detectedLanguage === "bn" || /[\u0980-\u09FF]/.test(res.spokenReply)
            ? "bn"
            : "en";

        speech.speak(res.spokenReply, langHint, () => {
          resumeAlwaysOnListening();
        });
      } catch (err) {
        const errText =
          err instanceof Error ? err.message : "Could not process voice request.";
        setLastVoiceReply(errText);
      } finally {
        setProcessingVoice(false);
      }
    },
    [
      addHistory,
      executeAppLaunch,
      resumeAlwaysOnListening,
      setAlarms,
      setChatMessages,
      settings.contacts,
      settings.notificationReadAllowed,
      settings.userName,
      speech,
      weatherSummaryText,
    ]
  );

  useEffect(() => {
    handleVoiceQueryRef.current = handleVoiceQuery;
  }, [handleVoiceQuery]);

  // Proactive 24/7 Check-In Loop ("খোঁজখবর নিবে")
  const triggerCheckIn = useCallback(
    async (speakAloud: boolean) => {
      if (liveVoice.isOpen) return;
      try {
        const res = await fetchProactiveCheckIn({
          userName: settings.userName,
          language: settings.language,
          localTime: formattedTime,
          weatherSummary: weatherSummaryText,
        });
        setCheckInBanner(res.message);
        setLastVoiceReply(res.message);
        if (speakAloud && !speech.isListening && !speech.isSpeaking) {
          speech.speak(res.message, res.lang);
        }
      } catch {
        // Ignore silent check-in failure
      }
    },
    [formattedTime, liveVoice.isOpen, settings.language, settings.userName, speech, weatherSummaryText]
  );

  useEffect(() => {
    const mins = settings.proactiveCheckInMinutes;
    if (!mins || mins <= 0) return;
    const ms = mins * 60 * 1000;
    const id = window.setInterval(() => {
      triggerCheckIn(Boolean(settings.alwaysOnMode));
    }, ms);
    return () => window.clearInterval(id);
  }, [settings.alwaysOnMode, settings.proactiveCheckInMinutes, triggerCheckIn]);

  const handleChangeSpeechLang = useCallback(
    (lang: "bn-BD" | "en-US") => {
      setSettings((prev) => ({
        ...prev,
        speechLang: lang,
        language: prev.language === "en" && lang === "bn-BD" ? "auto" : prev.language,
      }));
    },
    [setSettings]
  );

  const launchRealTimeLiveVoice = useCallback(
    (initialText?: string) => {
      speech.stopListening();
      speech.stopSpeaking();
      userStoppedRef.current = false;
      liveVoice.startLiveSession({ initialText });
    },
    [liveVoice, speech]
  );

  const toggleHomeListening = useCallback(() => {
    if (liveVoice.isOpen) {
      liveVoice.stopLiveSession();
      return;
    }
    if (speech.isListening) {
      userStoppedRef.current = true;
      speech.stopListening();
      return;
    }
    if (speech.isSpeaking) {
      userStoppedRef.current = true;
      speech.stopSpeaking();
      return;
    }
    launchRealTimeLiveVoice();
  }, [launchRealTimeLiveVoice, liveVoice, speech]);

  const handleCentralOrbTap = useCallback(() => {
    if (liveVoice.isOpen) {
      if (liveVoice.isMinimized) {
        liveVoice.setIsMinimized(false);
      } else if (liveVoice.phase === "speaking") {
        liveVoice.interruptPlayback();
      } else {
        liveVoice.toggleMute();
      }
      return;
    }
    launchRealTimeLiveVoice();
  }, [launchRealTimeLiveVoice, liveVoice]);

  const handleHomeQuickAsk = useCallback(
    (text: string) => {
      if (liveVoice.isOpen && liveVoice.sendTextPromptToLive(text)) {
        liveVoice.setIsMinimized(false);
        return;
      }
      handleVoiceQuery(text);
    },
    [handleVoiceQuery, liveVoice]
  );

  const handleStartVoiceScreenMic = useCallback(
    (langOverride?: string) => {
      if (speech.isListening) {
        userStoppedRef.current = true;
        speech.stopListening();
        return;
      }
      userStoppedRef.current = false;
      speech.startListening((transcript) => handleVoiceQuery(transcript), {
        langOverride,
      });
    },
    [handleVoiceQuery, speech]
  );

  const handleNavigate = (next: AppScreen) => {
    if (next !== "voice" && next !== "jarvis" && speech.isListening) {
      userStoppedRef.current = true;
      speech.stopListening();
    }
    setScreen(next);
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  };

  const openPermissionsHub = useCallback(() => {
    if (liveVoice.isOpen) {
      liveVoice.stopLiveSession();
    }
    if (speech.isListening) {
      userStoppedRef.current = true;
      speech.stopListening();
    }
    setScreen("settings");
    window.setTimeout(() => {
      document
        .getElementById("humu-permissions-hub")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 90);
  }, [liveVoice, speech]);

  return (
    <div className="min-h-[100dvh] relative text-slate-100 flex flex-col overflow-x-clip">
      <WallpaperBackdrop
        wallpaperId={settings.wallpaperId || "screenshot_bloom"}
        customWallpaperDataUrl={settings.customWallpaperDataUrl}
      />

      <OfflineIndicator />

      <div className="relative z-10 flex flex-col min-h-[100dvh]">
        <Header
          currentScreen={screen}
          onOpenMenu={() => setDrawerOpen(true)}
          onOpenSettings={() => handleNavigate("settings")}
          onGoHome={() => handleNavigate("home")}
        />

        <NavigationDrawer
          open={drawerOpen}
          currentScreen={screen}
          settings={settings}
          onClose={() => setDrawerOpen(false)}
          onNavigate={handleNavigate}
        />

        {/* Ringing Alarm Alert */}
        {ringingAlarm && (
          <div className="max-w-4xl mx-auto px-4 pt-2 w-full">
            <div className="humu-neon-card rounded-xl px-4 py-3 flex items-center justify-between gap-3 border-fuchsia-400/80 shadow-[0_0_24px_rgba(232,121,249,0.5)]">
              <div className="text-xs sm:text-sm text-white font-semibold">
                Alarm: {ringingAlarm.time24} · {ringingAlarm.label}
              </div>
              <button
                type="button"
                onClick={() => {
                  setRingingAlarm(null);
                  setAlarms((prev) =>
                    prev.map((a) =>
                      a.id === ringingAlarm.id ? { ...a, enabled: false } : a
                    )
                  );
                }}
                className="px-3 py-1 rounded-lg bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Turn Off
              </button>
            </div>
          </div>
        )}

        {/* Proactive 24/7 Check-In Banner */}
        {checkInBanner && (
          <div className="max-w-4xl mx-auto px-4 pt-2 w-full">
            <div className="humu-neon-card rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
              <span className="text-purple-100">{checkInBanner}</span>
              <button
                type="button"
                onClick={() => setCheckInBanner(null)}
                className="shrink-0 text-sky-300 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Timer Pill Banner if running */}
        {timerSecondsLeft !== null && (
          <div className="max-w-4xl mx-auto px-4 pt-2 w-full">
            <div className="humu-neon-card-blue rounded-xl px-4 py-2 flex items-center justify-between text-xs">
              <span className="font-medium text-sky-200">
                Active Timer:{" "}
                <strong className="font-mono-num text-white">{timerSecondsLeft}s</strong>
              </span>
              <button
                type="button"
                onClick={() => setTimerSecondsLeft(null)}
                className="text-rose-200 hover:text-white underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 w-full">
          {screen === "home" && (
            <HomeScreen
              settings={settings}
              formattedTime={formattedTime}
              formattedDate={formattedDate}
              weather={weather}
              displayTemp={displayTemp}
              weatherLoading={weatherLoading}
              weatherError={weatherError}
              onRefreshWeather={refreshWeather}
              assistantState={assistantState}
              audioLevels={speech.audioLevels}
              interimTranscript={liveVoice.userTranscript || speech.interimTranscript}
              lastReplyPreview={
                liveVoice.assistantTranscript ||
                lastVoiceReply ||
                chatMessages[chatMessages.length - 1]?.text
              }
              micError={liveVoice.errorMessage || speech.micError}
              alarms={alarms}
              onToggleAlarm={(id) =>
                setAlarms((prev) =>
                  prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
                )
              }
              onRemoveAlarm={(id) =>
                setAlarms((prev) => prev.filter((a) => a.id !== id))
              }
              onChangeSpeechLang={handleChangeSpeechLang}
              onToggleAlwaysOn={() =>
                setSettings((p) => ({ ...p, alwaysOnMode: !p.alwaysOnMode }))
              }
              onNavigate={handleNavigate}
              onToggleListening={toggleHomeListening}
              onStopSpeaking={() => {
                userStoppedRef.current = true;
                if (liveVoice.isOpen) liveVoice.interruptPlayback();
                else speech.stopSpeaking();
              }}
              onAvatarTap={() => launchRealTimeLiveVoice()}
              onQuickAsk={handleHomeQuickAsk}
              onOpenPermissions={openPermissionsHub}
            />
          )}

          {screen === "chat" && (
            <ChatScreen
              messages={chatMessages}
              setMessages={setChatMessages}
              onAddHistory={addHistory}
              settings={settings}
              isListening={speech.isListening}
              interimTranscript={speech.interimTranscript}
              onStartVoiceInput={(cb) =>
                speech.startListening(cb, {
                  langOverride: settings.speechLang || "bn-BD",
                })
              }
              onStopVoiceInput={speech.stopListening}
              onSpeak={(txt) => speech.speak(txt)}
              onOpenCamera={() => handleNavigate("camera")}
            />
          )}

          {screen === "voice" && (
            <VoiceScreen
              settings={settings}
              assistantState={assistantState}
              audioLevels={speech.audioLevels}
              interimTranscript={liveVoice.userTranscript || speech.interimTranscript}
              lastTranscript={lastVoiceTranscript}
              lastReply={liveVoice.assistantTranscript || lastVoiceReply}
              micError={liveVoice.errorMessage || speech.micError}
              onStartVoice={handleStartVoiceScreenMic}
              onStopListening={() => {
                userStoppedRef.current = true;
                speech.stopListening();
              }}
              onStopSpeaking={() => {
                userStoppedRef.current = true;
                speech.stopSpeaking();
              }}
              onReplayReply={() => lastVoiceReply && speech.speak(lastVoiceReply)}
              onQuickPrompt={(q) => handleVoiceQuery(q)}
              onOpenLiveOrb={() => launchRealTimeLiveVoice()}
              onOpenPermissions={openPermissionsHub}
            />
          )}

          {screen === "camera" && (
            <CameraScreen
              settings={settings}
              onAddHistory={addHistory}
              onSpeak={(txt) => speech.speak(txt)}
            />
          )}

          {screen === "jarvis" && (
            <JarvisScreen
              settings={settings}
              setSettings={setSettings}
              weather={weather}
              assistantState={assistantState}
              audioLevels={speech.audioLevels}
              interimTranscript={speech.interimTranscript}
              micError={speech.micError}
              notifications={notifications}
              onStartListening={(cb, cont) =>
                speech.startListening(cb, {
                  continuous: cont,
                  langOverride: settings.speechLang || "bn-BD",
                })
              }
              onStopListening={speech.stopListening}
              onSpeak={(txt, lang) => speech.speak(txt, lang)}
              onStopSpeaking={speech.stopSpeaking}
              onNavigate={handleNavigate}
              onAddHistory={addHistory}
              onClearHistory={() => setHistory([])}
              onStartTimer={(sec) => setTimerSecondsLeft(sec)}
              onOpenActionDraft={(draft) => setActionDraft(draft)}
            />
          )}

          {screen === "settings" && (
            <SettingsScreen
              settings={settings}
              setSettings={setSettings}
              availableVoices={speech.availableVoices}
              onRefreshWeather={refreshWeather}
              onClearHistory={() => setHistory([])}
              onClearChat={() => setChatMessages([])}
              onTestVoice={() =>
                speech.speak(
                  settings.speechLang === "bn-BD" || settings.language === "bn"
                    ? `হাই ${settings.userName || "বন্ধু"}! আমার নাম হুমাইরা, সবাই আদর করে হুমু বলে ডাকে। বলো, আজ তোমার কী কাজ করে দেব?`
                    : `Hi ${settings.userName || "there"}! My name is Humaira, everyone affectionately calls me Humu. How can I help you today?`,
                  settings.speechLang === "bn-BD" || settings.language === "bn"
                    ? "bn"
                    : "en"
                )
              }
              onPreviewHumuVoice={(voiceId) =>
                speech.speak(
                  settings.speechLang === "bn-BD" || settings.language === "bn"
                    ? `হাই! আমার নাম হুমাইরা, সবাই আদর করে হুমু বলে ডাকে। বলো, তোমার কী সাহায্য লাগবে?`
                    : `Hi! My name is Humaira, everyone affectionately calls me Humu. What can I do for you?`,
                  settings.speechLang === "bn-BD" || settings.language === "bn"
                    ? "bn"
                    : "en",
                  undefined,
                  voiceId
                )
              }
              onTriggerCheckInNow={() => triggerCheckIn(true)}
              onOpenCamera={() => handleNavigate("camera")}
            />
          )}

          {screen === "more" && <MoreMenuScreen onNavigate={handleNavigate} />}

          {screen === "search" && (
            <InternetSearchScreen
              settings={settings}
              onAddHistory={addHistory}
              onSpeak={(txt) => speech.speak(txt)}
            />
          )}

          {screen === "translator" && (
            <TranslatorScreen
              onAddHistory={addHistory}
              onSpeak={(txt, lang) => speech.speak(txt, lang)}
            />
          )}

          {screen === "forge" && (
            <AiForgeScreen
              onAddHistory={addHistory}
              onSpeak={(txt) => speech.speak(txt)}
            />
          )}

          {screen === "phone_control" && (
            <PhoneControlScreen
              settings={settings}
              setSettings={setSettings}
              notifications={notifications}
              onAddNotification={(n) => setNotifications((p) => [n, ...p])}
              timerSecondsLeft={timerSecondsLeft}
              onStartTimer={(sec) => setTimerSecondsLeft(sec)}
              onStopTimer={() => setTimerSecondsLeft(null)}
              onSpeak={(txt) => speech.speak(txt)}
              onNavigate={handleNavigate}
            />
          )}

          {screen === "history" && (
            <HistoryScreen
              history={history}
              onDeleteEntry={(id) =>
                setHistory((prev) => prev.filter((item) => item.id !== id))
              }
              onClearHistory={() => setHistory([])}
              onSpeak={(txt) => speech.speak(txt)}
            />
          )}

          {screen === "help" && <HelpScreen />}

          {screen === "about" && <AboutScreen />}
        </main>

        <BottomNavBar
          currentScreen={screen}
          assistantState={assistantState}
          onNavigate={handleNavigate}
          onOrbTap={handleCentralOrbTap}
        />
      </div>

      {/* Real-Time Full-Screen & Floating Minimized Live Voice Call Orb */}
      <LiveVoiceCallOverlay
        isOpen={liveVoice.isOpen}
        isMinimized={liveVoice.isMinimized}
        phase={liveVoice.phase}
        isMuted={liveVoice.isMuted}
        errorMessage={liveVoice.errorMessage}
        userTranscript={liveVoice.userTranscript}
        assistantTranscript={liveVoice.assistantTranscript}
        audioLevel={liveVoice.audioLevel}
        onMinimize={() => liveVoice.setIsMinimized(true)}
        onExpand={() => liveVoice.setIsMinimized(false)}
        onToggleMute={liveVoice.toggleMute}
        onEnd={liveVoice.stopLiveSession}
        onInterrupt={liveVoice.interruptPlayback}
        onRetry={() => launchRealTimeLiveVoice()}
        onOpenPermissions={openPermissionsHub}
      />

      {/* Real Call (tel:) & SMS Composer (sms:) Modal */}
      <ActionDispatchModal
        key={
          actionDraft
            ? `${actionDraft.type}-${actionDraft.contactName}-${actionDraft.phoneNumber}`
            : "none"
        }
        draft={actionDraft}
        contacts={settings.contacts || []}
        onClose={() => setActionDraft(null)}
      />
    </div>
  );
}
