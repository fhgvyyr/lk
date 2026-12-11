import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Database,
  MapPin,
  Mic,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Volume2,
  XCircle,
} from "lucide-react";
import type { UserSettings } from "../types/humu";
import { explainDeviceError } from "../utils/diagnostics";

type PermState = "granted" | "prompt" | "denied" | "unsupported";

interface PermissionControlPanelProps {
  settings: UserSettings;
  setSettings: (val: UserSettings | ((prev: UserSettings) => UserSettings)) => void;
  onRefreshWeather?: () => void;
  onOpenCameraScreen?: () => void;
}

interface PermStatuses {
  microphone: PermState;
  camera: PermState;
  screen: PermState;
  wakeLock: PermState;
  geolocation: PermState;
  notifications: PermState;
  clipboard: PermState;
  storage: PermState;
  audioUnlocked: boolean;
}

async function queryBrowserPermission(name: string): Promise<PermState> {
  try {
    if (!("permissions" in navigator) || !navigator.permissions?.query) {
      return "prompt";
    }
    const status = await navigator.permissions.query({
      name: name as PermissionName,
    });
    return status.state as PermState;
  } catch {
    return "prompt";
  }
}

export function PermissionControlPanel({
  settings,
  setSettings,
  onRefreshWeather,
  onOpenCameraScreen,
}: PermissionControlPanelProps) {
  const hasDisplayMedia =
    typeof navigator !== "undefined" &&
    Boolean(
      (
        navigator.mediaDevices as MediaDevices & {
          getDisplayMedia?: unknown;
        }
      )?.getDisplayMedia
    );

  const hasWakeLock =
    typeof navigator !== "undefined" &&
    "wakeLock" in navigator;

  const [statuses, setStatuses] = useState<PermStatuses>({
    microphone: "prompt",
    camera: "prompt",
    screen: hasDisplayMedia ? "prompt" : "unsupported",
    wakeLock: hasWakeLock ? (settings.keepScreenAwake !== false ? "prompt" : "prompt") : "unsupported",
    geolocation: "prompt",
    notifications:
      "Notification" in window
        ? Notification.permission === "default"
          ? "prompt"
          : (Notification.permission as PermState)
        : "unsupported",
    clipboard: "prompt",
    storage: "storage" in navigator ? "prompt" : "unsupported",
    audioUnlocked: false,
  });

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "warn"; text: string } | null>(null);
  const [itemDiagnostics, setItemDiagnostics] = useState<Record<string, string>>({});

  const refreshAllStatuses = useCallback(async () => {
    const [mic, cam, geo, clip] = await Promise.all([
      queryBrowserPermission("microphone"),
      queryBrowserPermission("camera"),
      queryBrowserPermission("geolocation"),
      queryBrowserPermission("clipboard-write"),
    ]);

    let storageState: PermState = "unsupported";
    if ("storage" in navigator && navigator.storage?.persisted) {
      try {
        const persisted = await navigator.storage.persisted();
        storageState = persisted ? "granted" : "prompt";
      } catch {
        storageState = "prompt";
      }
    }

    const notif: PermState =
      "Notification" in window
        ? Notification.permission === "default"
          ? "prompt"
          : (Notification.permission as PermState)
        : "unsupported";

    setStatuses((prev) => ({
      ...prev,
      microphone: mic,
      camera: cam,
      screen: hasDisplayMedia ? prev.screen : "unsupported",
      wakeLock: hasWakeLock ? prev.wakeLock : "unsupported",
      geolocation: geo,
      notifications: notif,
      clipboard: clip,
      storage: storageState,
    }));
  }, [hasDisplayMedia, hasWakeLock]);

  useEffect(() => {
    refreshAllStatuses();
  }, [refreshAllStatuses]);

  const setItemError = (key: string, msg: string | null) => {
    setItemDiagnostics((prev) => {
      const next = { ...prev };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });
  };

  const unlockSpeakerAudio = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => undefined);
        }
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        window.setTimeout(() => {
          ctx.close().catch(() => undefined);
        }, 250);
      }
      setStatuses((p) => ({ ...p, audioUnlocked: true }));
      setItemError("audio", null);
      setFeedback({ type: "ok", text: "স্পিকার সাউন্ড এবং অটো-প্লে আনলক হয়েছে।" });
    } catch {
      const reason = "ব্রাউজার অটো-সাউন্ড আটকে রেখেছে — স্ক্রিনে একবার ট্যাপ করে আবার চালু করুন।";
      setItemError("audio", reason);
      setFeedback({ type: "warn", text: reason });
    }
  }, []);

  const requestMic = useCallback(async () => {
    setBusyKey("microphone");
    setFeedback(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatuses((p) => ({ ...p, microphone: "unsupported" }));
        const msg = explainDeviceError("microphone", new Error("Unsupported"));
        setItemError("microphone", msg);
        setFeedback({ type: "warn", text: msg });
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setStatuses((p) => ({ ...p, microphone: "granted" }));
      setItemError("microphone", null);
      setFeedback({ type: "ok", text: "মাইক্রোফোন পারমিশন সফলভাবে চালু হয়েছে!" });
    } catch (err) {
      const state = await queryBrowserPermission("microphone");
      const nextState = state === "granted" ? "granted" : "denied";
      setStatuses((p) => ({ ...p, microphone: nextState }));
      const msg = explainDeviceError("microphone", err);
      setItemError("microphone", msg);
      setFeedback({ type: "warn", text: msg });
    } finally {
      setBusyKey(null);
    }
  }, []);

  const requestCamera = useCallback(async () => {
    setBusyKey("camera");
    setFeedback(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatuses((p) => ({ ...p, camera: "unsupported" }));
        const msg = explainDeviceError("camera", new Error("Unsupported"));
        setItemError("camera", msg);
        setFeedback({ type: "warn", text: msg });
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setStatuses((p) => ({ ...p, camera: "granted" }));
      setItemError("camera", null);
      setFeedback({ type: "ok", text: "ক্যামেরা পারমিশন সফলভাবে চালু হয়েছে!" });
    } catch (err) {
      const state = await queryBrowserPermission("camera");
      setStatuses((p) => ({
        ...p,
        camera: state === "granted" ? "granted" : "denied",
      }));
      const msg = explainDeviceError("camera", err);
      setItemError("camera", msg);
      setFeedback({ type: "warn", text: msg });
    } finally {
      setBusyKey(null);
    }
  }, []);

  const requestScreen = useCallback(async () => {
    setBusyKey("screen");
    setFeedback(null);
    try {
      const md = navigator.mediaDevices as MediaDevices & {
        getDisplayMedia?: (opts: MediaStreamConstraints) => Promise<MediaStream>;
      };
      if (!md?.getDisplayMedia) {
        setStatuses((p) => ({ ...p, screen: "unsupported" }));
        const msg = explainDeviceError("screen", new Error("Unsupported"));
        setItemError("screen", msg);
        setFeedback({ type: "warn", text: msg });
        return;
      }
      const stream = await md.getDisplayMedia({ video: true, audio: false });
      stream.getTracks().forEach((t) => t.stop());
      setStatuses((p) => ({ ...p, screen: "granted" }));
      setItemError("screen", null);
      setFeedback({
        type: "ok",
        text: "স্ক্রিন পারমিশন পাওয়া গেছে! Camera > Screen বাটনে চাপ দিলে স্ক্রিন স্ক্যান করতে পারবেন।",
      });
    } catch (err) {
      const isUnsupported = !hasDisplayMedia;
      const isCancelled = err instanceof DOMException && err.name === "AbortError";
      setStatuses((p) => ({
        ...p,
        screen: isUnsupported ? "unsupported" : isCancelled ? "prompt" : "denied",
      }));
      const msg = explainDeviceError("screen", err);
      setItemError("screen", msg);
      setFeedback({ type: "warn", text: msg });
    } finally {
      setBusyKey(null);
    }
  }, [hasDisplayMedia]);

  const requestWakeLock = useCallback(async () => {
    setBusyKey("wakeLock");
    setFeedback(null);
    try {
      const navWithWakeLock = navigator as Navigator & {
        wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      if (!navWithWakeLock.wakeLock) {
        setStatuses((p) => ({ ...p, wakeLock: "unsupported" }));
        const msg = "এই ব্রাউজারে Screen Keep-Awake (Wake Lock) সাপোর্ট নেই।";
        setItemError("wakeLock", msg);
        setFeedback({ type: "warn", text: msg });
        return;
      }
      const lock = await navWithWakeLock.wakeLock.request("screen");
      await lock.release().catch(() => undefined);
      setStatuses((p) => ({ ...p, wakeLock: "granted" }));
      setSettings((p) => ({ ...p, keepScreenAwake: true }));
      setItemError("wakeLock", null);
      setFeedback({
        type: "ok",
        text: "স্ক্রিন চালু রাখার (Keep Screen Awake) পারমিশন সক্রিয় হয়েছে!",
      });
    } catch (err) {
      setStatuses((p) => ({ ...p, wakeLock: "denied" }));
      const msg = explainDeviceError("wakeLock", err);
      setItemError("wakeLock", msg);
      setFeedback({ type: "warn", text: msg });
    } finally {
      setBusyKey(null);
    }
  }, [setSettings]);

  const requestLocation = useCallback(async () => {
    setBusyKey("geolocation");
    setFeedback(null);
    if (!("geolocation" in navigator)) {
      setStatuses((p) => ({ ...p, geolocation: "unsupported" }));
      const msg = "এই ডিভাইস বা ব্রাউজারে লোকেশন (GPS) সাপোর্ট নেই।";
      setItemError("geolocation", msg);
      setFeedback({ type: "warn", text: msg });
      setBusyKey(null);
      return;
    }
    await new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => {
          setStatuses((p) => ({ ...p, geolocation: "granted" }));
          setItemError("geolocation", null);
          setFeedback({
            type: "ok",
            text: "লোকেশন পারমিশন চালু হয়েছে—লাইভ আবহাওয়া আপডেট হচ্ছে!",
          });
          onRefreshWeather?.();
          resolve();
        },
        (err) => {
          setStatuses((p) => ({ ...p, geolocation: "denied" }));
          const msg = explainDeviceError("location", err);
          setItemError("geolocation", msg);
          setFeedback({ type: "warn", text: msg });
          resolve();
        },
        { enableHighAccuracy: false, timeout: 8000 }
      );
    });
    setBusyKey(null);
  }, [onRefreshWeather]);

  const requestNotifications = useCallback(async () => {
    setBusyKey("notifications");
    setFeedback(null);
    try {
      if (!("Notification" in window)) {
        setStatuses((p) => ({ ...p, notifications: "unsupported" }));
        const msg = "এই ব্রাউজারে নোটিফিকেশন API সাপোর্ট নেই।";
        setItemError("notifications", msg);
        setFeedback({ type: "warn", text: msg });
        return;
      }
      const res = await Notification.requestPermission();
      const mapped: PermState = res === "default" ? "prompt" : (res as PermState);
      setStatuses((p) => ({ ...p, notifications: mapped }));
      if (res === "granted") {
        setSettings((p) => ({ ...p, notificationReadAllowed: true }));
        setItemError("notifications", null);
        setFeedback({ type: "ok", text: "নোটিফিকেশন ও অ্যালার্ম পারমিশন চালু হয়েছে!" });
      } else {
        const msg = explainDeviceError("notifications", new Error("Denied"));
        setItemError("notifications", msg);
        setFeedback({ type: "warn", text: msg });
      }
    } finally {
      setBusyKey(null);
    }
  }, [setSettings]);

  const requestClipboardAndStorage = useCallback(async () => {
    setBusyKey("clipboard");
    setFeedback(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText("HUMU AI Ready");
        setStatuses((p) => ({ ...p, clipboard: "granted" }));
        setItemError("clipboard", null);
      } else {
        setStatuses((p) => ({ ...p, clipboard: "unsupported" }));
      }
      if ("storage" in navigator && navigator.storage?.persist) {
        const persisted = await navigator.storage.persist();
        setStatuses((p) => ({
          ...p,
          storage: persisted ? "granted" : "prompt",
        }));
      }
      setFeedback({
        type: "ok",
        text: "ক্লিপবোর্ড কপি-পেস্ট এবং সেভ ডেটা পারমিশন চালু হয়েছে!",
      });
    } catch (err) {
      setStatuses((p) => ({ ...p, clipboard: "denied" }));
      const msg = explainDeviceError("clipboard", err);
      setItemError("clipboard", msg);
      setFeedback({ type: "warn", text: msg });
    } finally {
      setBusyKey(null);
    }
  }, []);

  const handleEnableAll = async () => {
    setBusyKey("all");
    setFeedback(null);
    unlockSpeakerAudio();
    await requestMic();
    await requestCamera();
    await requestLocation();
    await requestNotifications();
    if (hasWakeLock) {
      await requestWakeLock();
    }
    await requestClipboardAndStorage();
    await refreshAllStatuses();
    setBusyKey(null);
    setFeedback({
      type: "ok",
      text: "সব মূল পারমিশন চেক সম্পন্ন হয়েছে! স্ক্রিন শেয়ার প্রয়োজন হলে নিচে Screen বাটনে চাপ দিন।",
    });
  };

  const renderStatusText = (state: PermState | boolean) => {
    if (state === true || state === "granted") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>চালু আছে</span>
        </span>
      );
    }
    if (state === "denied") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300">
          <XCircle className="w-3.5 h-3.5" />
          <span>ব্লক করা</span>
        </span>
      );
    }
    if (state === "unsupported") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
          <AlertTriangle className="w-3.5 h-3.5 text-slate-400" />
          <span>সাপোর্ট নেই</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
        <AlertTriangle className="w-3.5 h-3.5" />
        <span>চালু করতে হবে</span>
      </span>
    );
  };

  const permissionItems: Array<{
    key: string;
    title: string;
    desc: string;
    icon: typeof Mic;
    state: PermState | boolean;
    onEnable: () => void;
    buttonLabel: string;
  }> = [
    {
      key: "microphone",
      title: "Microphone (মাইক্রোফোন)",
      desc: "ভয়েস কল, জার্ভিস কমান্ড ও কথা শুনে বোঝার জন্য",
      icon: Mic,
      state: statuses.microphone,
      onEnable: requestMic,
      buttonLabel: statuses.microphone === "granted" ? "চেক করুন" : "চালু করুন",
    },
    {
      key: "camera",
      title: "Camera (ক্যামেরা ভিশন)",
      desc: "ছবি তুলে হুমাইরাকে দেখানো ও লেখা স্ক্যান করার জন্য",
      icon: Camera,
      state: statuses.camera,
      onEnable: requestCamera,
      buttonLabel: statuses.camera === "granted" ? "চেক করুন" : "চালু করুন",
    },
    {
      key: "screen",
      title: "Screen Permission (স্ক্রিন ক্যাপচার)",
      desc: "স্ক্রিন শেয়ার করে স্ক্রিনের লেখা বা সমস্যা দেখানোর জন্য",
      icon: Monitor,
      state: statuses.screen,
      onEnable: requestScreen,
      buttonLabel: statuses.screen === "unsupported" ? "কারণ দেখুন" : "চালু করুন",
    },
    {
      key: "wakeLock",
      title: "Keep Screen Awake (স্ক্রিন অন রাখা)",
      desc: "ভয়েস কল বা কাজের সময় ফোনের স্ক্রিন হঠাৎ বন্ধ না হওয়ার জন্য",
      icon: Smartphone,
      state: statuses.wakeLock,
      onEnable: requestWakeLock,
      buttonLabel: statuses.wakeLock === "granted" ? "সক্রিয়" : "চালু করুন",
    },
    {
      key: "geolocation",
      title: "Location / GPS (লোকেশন)",
      desc: "সঠিক এলাকার লাইভ আবহাওয়া ও তাপমাত্রা জানার জন্য",
      icon: MapPin,
      state: statuses.geolocation,
      onEnable: requestLocation,
      buttonLabel: statuses.geolocation === "granted" ? "আপডেট" : "চালু করুন",
    },
    {
      key: "notifications",
      title: "Notifications (নোটিফিকেশন ও অ্যালার্ম)",
      desc: "অ্যালার্ম, টাইমার ও জরুরি রিমাইন্ডার পাওয়ার জন্য",
      icon: Bell,
      state:
        statuses.notifications === "granted" && settings.notificationReadAllowed
          ? "granted"
          : statuses.notifications,
      onEnable: requestNotifications,
      buttonLabel: statuses.notifications === "granted" ? "চালু আছে" : "চালু করুন",
    },
    {
      key: "audio",
      title: "Speaker Output (স্পিকার অডিও)",
      desc: "হুমাইরার মিষ্টি মেয়ের কণ্ঠ সরাসরি স্পিকারে শোনার জন্য",
      icon: Volume2,
      state: statuses.audioUnlocked,
      onEnable: unlockSpeakerAudio,
      buttonLabel: statuses.audioUnlocked ? "আনলকড" : "চালু করুন",
    },
    {
      key: "clipboard",
      title: "Clipboard & Storage (কপি ও সেভ)",
      desc: "লেখা কপি করা ও চ্যাট/সেটিংস স্থায়ীভাবে সেভ রাখার জন্য",
      icon: ClipboardCheck,
      state: statuses.clipboard === "granted" || statuses.storage === "granted" ? "granted" : statuses.clipboard,
      onEnable: requestClipboardAndStorage,
      buttonLabel: statuses.clipboard === "granted" ? "টেস্ট" : "চালু করুন",
    },
  ];

  // Live Blocker Summary so the user instantly knows WHICH missing permission blocks WHAT feature
  const activeBlockers: string[] = [];
  if (!navigator.onLine) {
    activeBlockers.push("ইন্টারনেট সংযোগ বন্ধ — তাই ভয়েস কল, চ্যাট, সার্চ ও আবহাওয়া আপডেট হচ্ছে না।");
  }
  if (statuses.microphone === "denied") {
    activeBlockers.push("Microphone ব্লক করা আছে — তাই মুখে কথা বলা যাচ্ছে না। ওপরের 🔒 আইকন থেকে Microphone Allow করুন।");
  }
  if (statuses.camera === "denied") {
    activeBlockers.push("Camera ব্লক করা আছে — তাই সরাসরি ক্যামেরা খুলছে না। 🔒 আইকন থেকে Camera Allow করুন অথবা Gallery ব্যবহার করুন।");
  }
  if (statuses.screen === "denied") {
    activeBlockers.push("Screen Permission ব্লক করা আছে — তাই স্ক্রিন শেয়ার করে দেখা যাচ্ছে না।");
  } else if (statuses.screen === "unsupported") {
    activeBlockers.push("Screen Capture এই মোবাইল ব্রাউজারে সরাসরি সাপোর্ট নেই — তবে স্ক্রিনশট তুলে Camera > Gallery থেকে দেখালে আমি স্ক্রিন পড়ে দেব।");
  }
  if (statuses.geolocation === "denied") {
    activeBlockers.push("Location/GPS বন্ধ আছে — তাই নিজ এলাকার আবহাওয়া স্বয়ংক্রিয়ভাবে পাওয়া যাচ্ছে না।");
  }
  if (statuses.notifications === "denied") {
    activeBlockers.push("Notification ব্লক করা আছে — তাই ব্যাকগ্রাউন্ড রিমাইন্ডার বা অ্যালার্ট দেখাবে না।");
  }

  return (
    <section
      id="humu-permissions-hub"
      className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/25 p-5 sm:p-6 space-y-5 shadow-[0_12px_36px_rgba(6,4,20,0.6)]"
    >
      {/* Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center text-violet-300 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
              অল পারমিশন ও ডায়াগনস্টিক সেন্টার
            </h2>
            <p className="text-xs sm:text-sm text-purple-200/75 mt-0.5 leading-relaxed">
              স্ক্রিন পারমিশন থেকে শুরু করে মাইক, ক্যামেরা, লোকেশন ও স্পিকার — সব পারমিশন এক জায়গা থেকে চালু করুন ও সমস্যা দেখুন।
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={refreshAllStatuses}
          className="self-start sm:self-center min-h-[44px] px-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-purple-400/30 text-xs font-semibold text-purple-100 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* Primary Violet Action Button inspired by modern Settings design */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={busyKey === "all"}
          onClick={handleEnableAll}
          className="min-h-[48px] px-5 rounded-2xl bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 hover:brightness-110 text-white text-sm font-bold shadow-[0_8px_24px_rgba(139,92,246,0.35)] cursor-pointer transition-all disabled:opacity-60"
        >
          {busyKey === "all" ? "পারমিশন চেক হচ্ছে..." : "সব পারমিশন একসাথে চালু করুন"}
        </button>

        {onOpenCameraScreen && (
          <button
            type="button"
            onClick={onOpenCameraScreen}
            className="min-h-[48px] px-5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-purple-400/35 text-violet-200 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Monitor className="w-4 h-4" />
            <span>স্ক্রিন / ক্যামেরা ভিশন খুলুন</span>
          </button>
        )}
      </div>

      {/* Live Direct Feedback */}
      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed border ${
            feedback.type === "ok"
              ? "bg-emerald-500/12 border-emerald-400/35 text-emerald-100"
              : "bg-amber-500/12 border-amber-400/35 text-amber-100"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Direct Blocker Diagnostics List */}
      {activeBlockers.length > 0 && (
        <div className="rounded-2xl p-4 bg-rose-500/10 border border-rose-400/30 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-200">
            <Database className="w-4 h-4 shrink-0" />
            <span>বর্তমানে যেসব কারণে কাজ আটকাতে পারে ({activeBlockers.length}):</span>
          </div>
          <ul className="space-y-1.5 text-xs text-rose-100/90 leading-relaxed pl-1">
            {activeBlockers.map((msg, idx) => (
              <li key={idx}>• {msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Uniform Permission Rows Grid (All Permissions Equal Clean Size) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {permissionItems.map((item) => {
          const Icon = item.icon;
          const isBusy = busyKey === item.key;
          const specificError = itemDiagnostics[item.key];
          return (
            <div
              key={item.key}
              className="p-4 rounded-2xl bg-[#070518]/90 border border-purple-400/20 flex flex-col justify-between gap-3 min-h-[108px]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-400/25 flex items-center justify-center text-sky-300 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-white leading-snug">
                      {item.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      {renderStatusText(item.state)}
                    </div>
                    <p className="text-[11px] sm:text-xs text-purple-200/70 mt-1.5 leading-snug">
                      {item.desc}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={item.onEnable}
                  className={`shrink-0 min-h-[44px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer border whitespace-nowrap transition-colors ${
                    item.state === true || item.state === "granted"
                      ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25"
                      : "bg-violet-500/25 border-violet-400/45 text-white hover:bg-violet-500/40"
                  }`}
                >
                  {isBusy ? "..." : item.buttonLabel}
                </button>
              </div>

              {specificError && (
                <p className="text-[11px] text-amber-200/95 pt-2 border-t border-purple-400/15 leading-relaxed">
                  {specificError}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
