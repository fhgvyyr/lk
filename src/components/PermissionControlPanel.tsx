import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  Mic,
  RefreshCw,
  ShieldCheck,
  Volume2,
  XCircle,
} from "lucide-react";
import type { UserSettings } from "../types/humu";

type PermState = "granted" | "prompt" | "denied" | "unsupported";

interface PermissionControlPanelProps {
  settings: UserSettings;
  setSettings: (val: UserSettings | ((prev: UserSettings) => UserSettings)) => void;
  onRefreshWeather?: () => void;
}

interface PermStatuses {
  microphone: PermState;
  camera: PermState;
  geolocation: PermState;
  notifications: PermState;
  clipboard: PermState;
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
}: PermissionControlPanelProps) {
  const [statuses, setStatuses] = useState<PermStatuses>({
    microphone: "prompt",
    camera: "prompt",
    geolocation: "prompt",
    notifications:
      "Notification" in window
        ? (Notification.permission === "default"
            ? "prompt"
            : (Notification.permission as PermState))
        : "unsupported",
    clipboard: "prompt",
    audioUnlocked: false,
  });
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const refreshAllStatuses = useCallback(async () => {
    const [mic, cam, geo, clip] = await Promise.all([
      queryBrowserPermission("microphone"),
      queryBrowserPermission("camera"),
      queryBrowserPermission("geolocation"),
      queryBrowserPermission("clipboard-write"),
    ]);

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
      geolocation: geo,
      notifications: notif,
      clipboard: clip,
    }));
  }, []);

  useEffect(() => {
    refreshAllStatuses();
  }, [refreshAllStatuses]);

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
      setFeedback("স্পিকার সাউন্ড এবং অটো-প্লে আনলক হয়েছে।");
    } catch {
      setFeedback("স্পিকার চালু করতে স্ক্রিনে একবার ট্যাপ করুন।");
    }
  }, []);

  const requestMic = useCallback(async () => {
    setBusyKey("microphone");
    setFeedback(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatuses((p) => ({ ...p, microphone: "unsupported" }));
        setFeedback("এই ব্রাউজারে মাইক্রোফোন সাপোর্ট পাওয়া যায়নি।");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setStatuses((p) => ({ ...p, microphone: "granted" }));
      setFeedback("মাইক্রোফোন পারমিশন সফলভাবে চালু হয়েছে!");
    } catch {
      const state = await queryBrowserPermission("microphone");
      setStatuses((p) => ({
        ...p,
        microphone: state === "granted" ? "granted" : "denied",
      }));
      setFeedback(
        "মাইক্রোফোন ব্লক করা থাকলে ব্রাউজারের অ্যাড্রেস বারের 🔒 আইকন থেকে Allow করুন।"
      );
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
        setFeedback("এই ব্রাউজারে ক্যামেরা সাপোর্ট পাওয়া যায়নি।");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setStatuses((p) => ({ ...p, camera: "granted" }));
      setFeedback("ক্যামেরা পারমিশন সফলভাবে চালু হয়েছে!");
    } catch {
      const state = await queryBrowserPermission("camera");
      setStatuses((p) => ({
        ...p,
        camera: state === "granted" ? "granted" : "denied",
      }));
      setFeedback(
        "ক্যামেরা ব্লক করা থাকলে ব্রাউজারের 🔒 আইকন → Permissions থেকে Camera Allow করুন।"
      );
    } finally {
      setBusyKey(null);
    }
  }, []);

  const requestLocation = useCallback(async () => {
    setBusyKey("geolocation");
    setFeedback(null);
    if (!("geolocation" in navigator)) {
      setStatuses((p) => ({ ...p, geolocation: "unsupported" }));
      setFeedback("এই ডিভাইসে লোকেশন সাপোর্ট পাওয়া যায়নি।");
      setBusyKey(null);
      return;
    }
    await new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => {
          setStatuses((p) => ({ ...p, geolocation: "granted" }));
          setFeedback("লোকেশন পারমিশন চালু হয়েছে—লাইভ আবহাওয়া আপডেট হচ্ছে!");
          onRefreshWeather?.();
          resolve();
        },
        () => {
          setStatuses((p) => ({ ...p, geolocation: "denied" }));
          setFeedback(
            "লোকেশন ব্লক থাকলে ব্রাউজারের 🔒 আইকন থেকে Location Allow করুন।"
          );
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
        setFeedback("এই ব্রাউজারে নোটিফিকেশন API নেই।");
        return;
      }
      const res = await Notification.requestPermission();
      const mapped: PermState = res === "default" ? "prompt" : (res as PermState);
      setStatuses((p) => ({ ...p, notifications: mapped }));
      if (res === "granted") {
        setSettings((p) => ({ ...p, notificationReadAllowed: true }));
        setFeedback("নোটিফিকেশন ও রিমাইন্ডার পারমিশন চালু হয়েছে!");
      } else {
        setFeedback("ব্রাউজার থেকে Notifications Allow করে দিন।");
      }
    } finally {
      setBusyKey(null);
    }
  }, [setSettings]);

  const requestClipboard = useCallback(async () => {
    setBusyKey("clipboard");
    setFeedback(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText("HUMU AI Ready");
        setStatuses((p) => ({ ...p, clipboard: "granted" }));
        setFeedback("ক্লিপবোর্ড কপি-পেস্ট পারমিশন চালু আছে!");
      } else {
        setStatuses((p) => ({ ...p, clipboard: "unsupported" }));
      }
    } catch {
      setStatuses((p) => ({ ...p, clipboard: "denied" }));
      setFeedback("ক্লিপবোর্ড অ্যাক্সেস ব্রাউজার থেকে অনুমতি দিন।");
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
    await refreshAllStatuses();
    setBusyKey(null);
    setFeedback("সব প্রয়োজনীয় পারমিশন চেক ও চালু করা সম্পন্ন হয়েছে!");
  };

  const renderBadge = (state: PermState | boolean) => {
    if (state === true || state === "granted") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/45 text-[11px] font-semibold text-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          চালু আছে
        </span>
      );
    }
    if (state === "denied") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/20 border border-rose-400/45 text-[11px] font-semibold text-rose-200">
          <XCircle className="w-3 h-3" />
          ব্লকড
        </span>
      );
    }
    if (state === "unsupported") {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-slate-700/60 text-[11px] text-slate-300">
          সাপোর্ট নেই
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/45 text-[11px] font-semibold text-amber-200">
        অনুমতি বাকি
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
      desc: "লাইভ ভয়েস কল, জার্ভিস মোড ও মুখে কথা বলার জন্য",
      icon: Mic,
      state: statuses.microphone,
      onEnable: requestMic,
      buttonLabel: statuses.microphone === "granted" ? "টেস্ট / রিলোড" : "চালু করুন",
    },
    {
      key: "camera",
      title: "Camera (ক্যামেরা ভিশন)",
      desc: "ছবি তুলে হুমাইরাকে দেখানো ও স্ক্যান করার জন্য",
      icon: Camera,
      state: statuses.camera,
      onEnable: requestCamera,
      buttonLabel: statuses.camera === "granted" ? "টেস্ট / রিলোড" : "চালু করুন",
    },
    {
      key: "geolocation",
      title: "Location / GPS (লোকেশন)",
      desc: "সঠিক এলাকার লাইভ আবহাওয়া ও তাপমাত্রা দেখার জন্য",
      icon: MapPin,
      state: statuses.geolocation,
      onEnable: requestLocation,
      buttonLabel: statuses.geolocation === "granted" ? "আপডেট" : "চালু করুন",
    },
    {
      key: "notifications",
      title: "Notifications & Alerts (নোটিফিকেশন)",
      desc: "অ্যালার্ম, টাইমার ও নোটিফিকেশন পড়ে শোনানোর জন্য",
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
      title: "Speaker & Voice Output (স্পিকার অডিও)",
      desc: "হুমাইরার ভয়েস উত্তর সরাসরি স্পিকারে শোনার জন্য",
      icon: Volume2,
      state: statuses.audioUnlocked,
      onEnable: unlockSpeakerAudio,
      buttonLabel: statuses.audioUnlocked ? "আনলকড" : "চালু করুন",
    },
    {
      key: "clipboard",
      title: "Clipboard Copy (কপি-পেস্ট)",
      desc: "চ্যাট, ট্রান্সলেট ও AI Forge থেকে লেখা কপি করার জন্য",
      icon: ClipboardCheck,
      state: statuses.clipboard,
      onEnable: requestClipboard,
      buttonLabel: statuses.clipboard === "granted" ? "টেস্ট করুন" : "চালু করুন",
    },
  ];

  const anyDenied =
    statuses.microphone === "denied" ||
    statuses.camera === "denied" ||
    statuses.geolocation === "denied" ||
    statuses.notifications === "denied";

  return (
    <section className="humu-neon-card-blue rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0" />
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-white">
              Assistant Permissions & Controls (সব পারমিশন কন্ট্রোল)
            </h3>
            <p className="text-[11px] sm:text-xs text-purple-200/80">
              হুমাইরা সঠিকভাবে কাজ করার জন্য প্রয়োজনীয় সব পারমিশন এখান থেকেই ১ ক্লিকে চালু করুন
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refreshAllStatuses}
            aria-label="Refresh permissions"
            className="min-h-[38px] px-3 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs text-purple-100 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>স্ট্যাটাস দেখুন</span>
          </button>
          <button
            type="button"
            disabled={busyKey === "all"}
            onClick={handleEnableAll}
            className="min-h-[38px] px-3.5 rounded-xl humu-orb-glow text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {busyKey === "all" ? "চালু হচ্ছে..." : "সব পারমিশন চালু করুন"}
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl px-3.5 py-2.5 bg-sky-500/15 border border-sky-400/40 text-xs text-sky-100">
          {feedback}
        </div>
      )}

      {anyDenied && (
        <div className="rounded-xl px-3.5 py-2.5 bg-amber-500/15 border border-amber-400/45 text-[11px] sm:text-xs text-amber-100 leading-relaxed">
          কোনো পারমিশন আগে থেকে <strong>ব্লকড</strong> থাকলে ওয়েবসাইটের ওপরের অ্যাড্রেস বারের{" "}
          <strong>🔒 (Lock / Site Settings)</strong> আইকনে ট্যাপ করে সেটি <strong>Allow</strong> করে দিন, তারপর আবার এখান থেকে চালু করুন।
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {permissionItems.map((item) => {
          const Icon = item.icon;
          const isBusy = busyKey === item.key;
          return (
            <div
              key={item.key}
              className="p-3 rounded-xl bg-[#08051c] border border-purple-500/25 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-purple-600/25 border border-purple-400/35 flex items-center justify-center text-sky-300 shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-bold text-white">{item.title}</p>
                    {renderBadge(item.state)}
                  </div>
                  <p className="text-[11px] text-purple-200/75 mt-1 leading-snug">
                    {item.desc}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isBusy}
                onClick={item.onEnable}
                className={`shrink-0 min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                  item.state === true || item.state === "granted"
                    ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25"
                    : "bg-purple-600/40 border-fuchsia-400/50 text-white hover:bg-purple-500/55"
                }`}
              >
                {isBusy ? "..." : item.buttonLabel}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
