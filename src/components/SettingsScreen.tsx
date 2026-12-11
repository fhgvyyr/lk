import { useRef, useState } from "react";
import {
  BrainCircuit,
  Check,
  Image,
  ImagePlus,
  MapPin,
  Phone,
  Plus,
  Radio,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  User,
  Volume2,
} from "lucide-react";
import { searchWeatherCities } from "../services/api";
import type {
  AvatarPresetId,
  UserSettings,
  WallpaperPresetId,
} from "../types/humu";
import { DEFAULT_HUMU_AVATAR_SRC } from "./HumuAvatar";
import { PermissionControlPanel } from "./PermissionControlPanel";

interface SettingsScreenProps {
  settings: UserSettings;
  setSettings: (val: UserSettings | ((prev: UserSettings) => UserSettings)) => void;
  availableVoices: SpeechSynthesisVoice[];
  onRefreshWeather: () => void;
  onClearHistory: () => void;
  onClearChat: () => void;
  onTestVoice: () => void;
  onPreviewHumuVoice: (voiceId: string) => void;
  onTriggerCheckInNow: () => void;
  onOpenCamera?: () => void;
}

type SettingsTab = "all" | "permissions" | "model_voice" | "profile" | "appearance";

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: "all", label: "সব সেটিংস" },
  { id: "permissions", label: "পারমিশন" },
  { id: "model_voice", label: "মডেল ও ভয়েস" },
  { id: "profile", label: "প্রোফাইল" },
  { id: "appearance", label: "থিম ও সময়" },
];

const AI_DEPTH_OPTIONS: Array<{
  id: "fast" | "balanced" | "deep";
  title: string;
  desc: string;
}> = [
  {
    id: "fast",
    title: "দ্রুত ও সংক্ষিপ্ত (Fast)",
    desc: "তাৎক্ষণিক, ছোট ও স্মার্ট উত্তর",
  },
  {
    id: "balanced",
    title: "স্বাভাবিক ও মিষ্টি (Balanced)",
    desc: "দৈনন্দিন কথা ও কাজের সেরা ব্যালেন্স",
  },
  {
    id: "deep",
    title: "গভীর ও বিস্তারিত (Deep Smart)",
    desc: "জটিল প্রশ্ন, পড়াশোনা ও কোড বিশ্লেষণের জন্য",
  },
];

const HUMU_FEMALE_VOICES = [
  {
    id: "Sulafat",
    title: "হুমাইরা স্পেশাল (Warm & Sweet)",
    desc: "উষ্ণ, মিষ্টি, ঘনিষ্ঠ ও স্বাভাবিক মেয়ের কণ্ঠ (ডিফল্ট)",
  },
  {
    id: "Achernar",
    title: "মায়াবী ও কোমল (Soft & Soothing)",
    desc: "শান্ত, নরম ও মন ছুঁয়ে যাওয়া সুরেলা কণ্ঠ",
  },
  {
    id: "Leda",
    title: "তরুণী ও প্রাণবন্ত (Youthful & Lively)",
    desc: "উচ্ছ্বল, সতেজ ও তারুণ্যদীপ্ত মেয়ের কণ্ঠ",
  },
  {
    id: "Aoede",
    title: "সাবলীল ও প্রাণখোলা (Breezy & Natural)",
    desc: "হালকা, বন্ধুভাবাপন্ন ও ঘরোয়া কথাবার্তার কণ্ঠ",
  },
  {
    id: "Despina",
    title: "প্রিমিয়াম ও মসৃণ (Smooth & Polished)",
    desc: "মসৃণ, পরিশীলিত ও আকর্ষণীয় কণ্ঠ",
  },
  {
    id: "Callirrhoe",
    title: "আন্তরিক ও সহজ (Casual & Friendly)",
    desc: "সহজ-সরল, হাসিখুশি ও ন্যাচারাল টোন",
  },
];

const AVATAR_PRESETS: Array<{ id: AvatarPresetId; label: string; desc: string }> = [
  { id: "humu_portrait", label: "HUMU Portrait", desc: "Signature neon halo portrait" },
  { id: "celestial_halo", label: "Celestial Halo", desc: "Luminous purple energy ring" },
  { id: "cyber_butterfly", label: "Neon Butterfly", desc: "Glowing violet butterfly core" },
  { id: "quantum_prism", label: "Quantum Prism", desc: "Electric geometric crystal" },
];

const WALLPAPER_PRESETS: Array<{
  id: WallpaperPresetId;
  label: string;
  desc: string;
}> = [
  {
    id: "screenshot_bloom",
    label: "Neon Blossom Halo",
    desc: "Sakura blossoms, butterflies & purple-blue aura",
  },
  {
    id: "reference_full",
    label: "Reference Artwork",
    desc: "Uploaded character illustration backdrop",
  },
  {
    id: "midnight_neon",
    label: "Deep Midnight",
    desc: "Minimal electric blue & violet gradient",
  },
];

export function SettingsScreen({
  settings,
  setSettings,
  availableVoices,
  onRefreshWeather,
  onClearHistory,
  onClearChat,
  onTestVoice,
  onPreviewHumuVoice,
  onTriggerCheckInNow,
  onOpenCamera,
}: SettingsScreenProps) {
  const avatarFileRef = useRef<HTMLInputElement>(null);
  const wallpaperFileRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<SettingsTab>("all");
  const [cityQuery, setCityQuery] = useState("");
  const [cityResults, setCityResults] = useState<
    Array<{ id: number; name: string; label: string; latitude: number; longitude: number }>
  >([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const [newContactName, setNewContactName] = useState("");
  const [newContactPhone, setNewContactPhone] = useState("");

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSettings((prev) => ({
          ...prev,
          avatarId: "custom",
          customAvatarDataUrl: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSettings((prev) => ({
          ...prev,
          wallpaperId: "custom",
          customWallpaperDataUrl: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newContactName.trim();
    const phone = newContactPhone.trim();
    if (!name || !phone) return;
    setSettings((prev) => ({
      ...prev,
      contacts: [
        ...(prev.contacts || []),
        { id: `${Date.now()}`, name, phone },
      ],
    }));
    setNewContactName("");
    setNewContactPhone("");
  };

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cityQuery.trim().length < 2) return;
    setSearchingCity(true);
    try {
      const results = await searchWeatherCities(cityQuery.trim());
      setCityResults(results);
    } catch {
      setCityResults([]);
    } finally {
      setSearchingCity(false);
    }
  };

  const contacts = settings.contacts || [];
  const currentDepth = settings.aiResponseDepth || "balanced";
  const keepAwake = settings.keepScreenAwake !== false;

  const showPermissions = activeTab === "all" || activeTab === "permissions";
  const showModelVoice = activeTab === "all" || activeTab === "model_voice";
  const showProfile = activeTab === "all" || activeTab === "profile";
  const showAppearance = activeTab === "all" || activeTab === "appearance";

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-24 space-y-5">
      {/* Modern Header & Category Filter Tabs */}
      <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/25 p-4 sm:p-5 space-y-4 shadow-[0_12px_36px_rgba(6,4,20,0.6)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center text-violet-200 shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
                HUMU আধুনিক সেটিংস ও কন্ট্রোল
              </h1>
              <p className="text-xs text-purple-200/75">
                পারমিশন, এআই বুদ্ধিমত্তা, মেয়ের কণ্ঠ এবং প্রোফাইল সহজভাবে নিয়ন্ত্রণ করুন
              </p>
            </div>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Settings Categories"
          className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
        >
          {SETTINGS_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={selected}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-all ${
                  selected
                    ? "bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 border-violet-300/60 text-white shadow-[0_6px_18px_rgba(139,92,246,0.35)]"
                    : "bg-[#070518]/90 border-purple-400/20 text-purple-200 hover:border-purple-400/45 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. All-in-One Permissions & Diagnostics Hub */}
      {showPermissions && (
        <PermissionControlPanel
          settings={settings}
          setSettings={setSettings}
          onRefreshWeather={onRefreshWeather}
          onOpenCameraScreen={onOpenCamera}
        />
      )}

      {/* 2. Modern AI Model Depth, 24/7 Live Mode & Human Female Voice */}
      {showModelVoice && (
        <>
          <section className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/25 p-5 sm:p-6 space-y-5 shadow-[0_12px_36px_rgba(6,4,20,0.6)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-300 shrink-0">
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-white">
                    আধুনিক এআই মডেল ও স্মার্টনেস মোড
                  </h2>
                  <p className="text-xs text-purple-200/75">
                    হুমাইরা কেমন গতিতে ও কতটা গভীরভাবে উত্তর দিবে তা নির্বাচন করুন (সার্ভারের সাথে সরাসরি সংযুক্ত)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onTriggerCheckInNow}
                className="min-h-[44px] px-4 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-sky-400/35 text-xs font-semibold text-sky-100 cursor-pointer whitespace-nowrap"
              >
                এখনই খোঁজ নিন
              </button>
            </div>

            {/* AI Response Depth Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {AI_DEPTH_OPTIONS.map((opt) => {
                const active = currentDepth === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({ ...prev, aiResponseDepth: opt.id }))
                    }
                    className={`p-4 rounded-2xl text-left border transition-all cursor-pointer min-h-[96px] flex flex-col justify-between ${
                      active
                        ? "bg-violet-500/25 border-violet-300/75 shadow-[0_0_22px_rgba(139,92,246,0.3)]"
                        : "bg-[#070518]/90 border-purple-400/20 hover:border-purple-400/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-white leading-snug">
                        {opt.title}
                      </span>
                      {active && <Check className="w-4 h-4 text-violet-200 shrink-0" />}
                    </div>
                    <p className="text-[11px] sm:text-xs text-purple-200/75 mt-2 leading-snug">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Live Assist, Screen Wake & Proactive Check-Ins */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#070518]/90 border border-purple-400/20">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-white">
                    24/7 লাইভ ভয়েস লুপ
                  </p>
                  <p className="text-[11px] text-purple-200/70 mt-0.5 leading-snug">
                    উত্তর শেষ হলে নিজেই আবার শুনবে
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((p) => ({ ...p, alwaysOnMode: !p.alwaysOnMode }))
                  }
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold cursor-pointer shrink-0 border transition-colors ${
                    settings.alwaysOnMode
                      ? "bg-emerald-500/20 border-emerald-400/55 text-emerald-200"
                      : "bg-slate-800/80 border-slate-600/40 text-slate-300"
                  }`}
                >
                  {settings.alwaysOnMode ? "চালু" : "বন্ধ"}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#070518]/90 border border-purple-400/20">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-white">
                    স্ক্রিন চালু রাখা (Wake)
                  </p>
                  <p className="text-[11px] text-purple-200/70 mt-0.5 leading-snug">
                    লাইভ কলের সময় স্ক্রিন অফ হবে না
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((p) => ({ ...p, keepScreenAwake: !keepAwake }))
                  }
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold cursor-pointer shrink-0 border transition-colors ${
                    keepAwake
                      ? "bg-emerald-500/20 border-emerald-400/55 text-emerald-200"
                      : "bg-slate-800/80 border-slate-600/40 text-slate-300"
                  }`}
                >
                  {keepAwake ? "চালু" : "বন্ধ"}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 p-4 rounded-2xl bg-[#070518]/90 border border-purple-400/20">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>খোঁজখবর নেওয়া</span>
                  </p>
                  <p className="text-[11px] text-purple-200/70 mt-0.5">
                    সময় পরপর কথা বলবে
                  </p>
                </div>
                <select
                  value={settings.proactiveCheckInMinutes}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      proactiveCheckInMinutes: Number(e.target.value),
                    }))
                  }
                  className="min-h-[44px] px-3 rounded-xl bg-[#0d0924] border border-purple-400/35 text-xs text-white"
                >
                  <option value={0}>বন্ধ</option>
                  <option value={5}>৫ মিনিট</option>
                  <option value={15}>১৫ মিনিট</option>
                  <option value={30}>৩০ মিনিট</option>
                  <option value={60}>১ ঘণ্টা</option>
                </select>
              </div>
            </div>
          </section>

          {/* Human Female Voice & Language Section */}
          <section className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/25 p-5 sm:p-6 space-y-5 shadow-[0_12px_36px_rgba(6,4,20,0.6)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-fuchsia-500/15 border border-fuchsia-400/35 flex items-center justify-center text-fuchsia-300 shrink-0">
                  <Volume2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-white">
                    ভয়েস, ভাষা ও হুমাইরার মেয়ের কণ্ঠ
                  </h2>
                  <p className="text-xs text-purple-200/75">
                    কথাবার্তার ভাষা এবং প্রিমিয়াম হিউম্যান ভয়েস পছন্দ করুন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onTestVoice}
                className="min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 text-xs font-bold text-white cursor-pointer shadow-[0_6px_18px_rgba(139,92,246,0.35)]"
              >
                কণ্ঠ টেস্ট করুন
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-purple-200 mb-1.5">
                  উত্তরের ভাষা (Reply Language)
                </label>
                <select
                  value={settings.language}
                  onChange={(e) => {
                    const nextLang = e.target.value as "auto" | "en" | "bn";
                    setSettings((p) => ({
                      ...p,
                      language: nextLang,
                      speechLang:
                        nextLang === "bn"
                          ? "bn-BD"
                          : nextLang === "en"
                          ? "en-US"
                          : p.speechLang || "bn-BD",
                    }));
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#070518] border border-purple-400/30 text-xs sm:text-sm text-white"
                >
                  <option value="auto">Auto (বাংলা & English)</option>
                  <option value="bn">Bengali (বাংলা)</option>
                  <option value="en">English</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-purple-200 mb-1.5">
                  কথা বোঝার ভাষা (Mic Recognition)
                </label>
                <select
                  value={settings.speechLang || "bn-BD"}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      speechLang: e.target.value as "bn-BD" | "en-US",
                    }))
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#070518] border border-purple-400/30 text-xs sm:text-sm text-white"
                >
                  <option value="bn-BD">বাংলা (Bangladesh / India)</option>
                  <option value="en-US">English (US)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-purple-200 mb-1.5">
                  অফলাইন ব্যাকআপ ভয়েস
                </label>
                <select
                  value={settings.selectedVoiceName}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, selectedVoiceName: e.target.value }))
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#070518] border border-purple-400/30 text-xs sm:text-sm text-white"
                >
                  <option value="">Humaira Natural Voice (Recommended)</option>
                  {availableVoices.map((v, idx) => (
                    <option key={`${v.voiceURI}-${v.name}-${v.lang}-${idx}`} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Female Human Voice Selector */}
            <div className="space-y-3 pt-2 border-t border-purple-400/15">
              <div>
                <p className="text-xs sm:text-sm font-semibold text-white">
                  হুমাইরার অরিজিনাল মেয়ের কণ্ঠ (Human Female Voice)
                </p>
                <p className="text-[11px] sm:text-xs text-purple-200/70">
                  লাইভ কল এবং ভয়েস উত্তরের জন্য সবচেয়ে প্রিমিয়াম ও মানুষের মতো মেয়ের কণ্ঠ বেছে নিন
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {HUMU_FEMALE_VOICES.map((voice) => {
                  const currentVoice = settings.humuVoiceId || "Sulafat";
                  const isSelected = currentVoice === voice.id;
                  return (
                    <div
                      key={voice.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                        isSelected
                          ? "bg-violet-500/25 border-violet-300/75 shadow-[0_0_20px_rgba(139,92,246,0.28)]"
                          : "bg-[#070518]/90 border-purple-400/20 hover:border-purple-400/45"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((p) => ({
                            ...p,
                            humuVoiceId: voice.id,
                            selectedVoiceName: "",
                          }))
                        }
                        className="text-left cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-bold text-white">{voice.title}</span>
                          {isSelected && <Check className="w-4 h-4 text-violet-200 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-purple-200/75 mt-1 leading-snug">
                          {voice.desc}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSettings((p) => ({
                            ...p,
                            humuVoiceId: voice.id,
                            selectedVoiceName: "",
                          }));
                          onPreviewHumuVoice(voice.id);
                        }}
                        className="self-start min-h-[38px] px-3.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-xs font-semibold text-sky-100 cursor-pointer"
                      >
                        ভয়েস শুনুন
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div className="p-4 rounded-2xl bg-[#070518]/90 border border-purple-400/20 flex flex-col justify-center">
                <div className="flex justify-between text-xs text-purple-200 mb-2">
                  <span className="font-semibold text-white">কথার গতি (Speech Speed)</span>
                  <span className="font-mono-num text-violet-200 font-bold">{settings.voiceRate.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.7"
                  max="1.4"
                  step="0.1"
                  value={settings.voiceRate}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, voiceRate: Number(e.target.value) }))
                  }
                  className="w-full accent-violet-400"
                />
              </div>

              <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#070518]/90 border border-purple-400/20">
                <div>
                  <span className="block text-xs sm:text-sm font-semibold text-white">
                    চ্যাটের উত্তর মুখে শোনানো
                  </span>
                  <span className="text-[11px] text-purple-200/70">
                    Auto-Speak Chat Replies
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((p) => ({ ...p, autoSpeakReplies: !p.autoSpeakReplies }))
                  }
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold cursor-pointer border ${
                    settings.autoSpeakReplies
                      ? "bg-violet-500/35 border-violet-300/60 text-white"
                      : "bg-slate-800/80 border-slate-600/40 text-slate-300"
                  }`}
                >
                  {settings.autoSpeakReplies ? "চালু" : "বন্ধ"}
                </button>
              </div>
            </div>
          </section>
        </>
      )}

      {/* 3. Profile, Owner FB ID & Quick Contacts */}
      {showProfile && (
        <section className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/25 p-5 sm:p-6 space-y-5 shadow-[0_12px_36px_rgba(6,4,20,0.6)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-400/35 flex items-center justify-center text-fuchsia-300 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                প্রোফাইল, মালিকের ফেসবুক ও দ্রুত কনট্যাক্টস
              </h2>
              <p className="text-xs text-purple-200/75">
                আপনার নাম, ফেসবুক আইডি এবং কল/মেসেজের জন্য সেভ করা নম্বর
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="humu-user-name"
              className="block text-xs font-medium text-purple-200 mb-1.5"
            >
              আপনার নাম (Display Name)
            </label>
            <input
              id="humu-user-name"
              type="text"
              value={settings.userName}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, userName: e.target.value }))
              }
              placeholder="আপনার নাম লিখুন"
              className="w-full min-h-[46px] px-4 rounded-2xl bg-[#070518] border border-purple-400/30 text-sm text-white focus:outline-none focus:border-violet-400"
            />
          </div>

          {/* Owner Facebook ID Link (Rakib Mahmud) */}
          <div className="pt-3 border-t border-purple-400/15 space-y-2.5">
            <label
              htmlFor="humu-owner-fb"
              className="block text-xs sm:text-sm font-semibold text-white"
            >
              Owner Facebook ID (রাকিব মাহমুদের ফেসবুক প্রোফাইল লিংক / ইউজারনেম)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="humu-owner-fb"
                type="text"
                value={settings.ownerFacebookUrl || ""}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, ownerFacebookUrl: e.target.value }))
                }
                placeholder="যেমন: https://facebook.com/your.id অথবা username"
                className="flex-1 min-h-[46px] px-4 rounded-2xl bg-[#070518] border border-purple-400/30 text-xs sm:text-sm text-white focus:outline-none focus:border-violet-400"
              />
              {settings.ownerFacebookUrl?.trim() && (
                <a
                  href={
                    settings.ownerFacebookUrl.trim().startsWith("http")
                      ? settings.ownerFacebookUrl.trim()
                      : `https://www.facebook.com/${settings.ownerFacebookUrl.trim().replace(/^@/, "")}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-4 rounded-2xl bg-sky-500/20 border border-sky-400/45 text-sky-200 hover:text-white text-xs font-semibold flex items-center justify-center shrink-0"
                >
                  Open FB ID
                </a>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-purple-200/75 leading-relaxed">
              এখানে আপনার নিজের ফেসবুক লিংক বা ইউজারনেম সেভ করে রাখলে ভয়েসে &ldquo;তোমার মালিকের ফেসবুক আইডি দেখাও&rdquo; বললেই হুমু সরাসরি আপনার প্রোফাইল ওপেন করে দেখাবে। না দিলে রাকিব মাহমুদ নামে ফেসবুকে সার্চ করবে।
            </p>
          </div>

          {/* Saved Contacts for Voice Call & SMS */}
          <div className="pt-3 border-t border-purple-400/15 space-y-3">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-sky-300" />
              <p className="text-xs sm:text-sm font-semibold text-white">
                দ্রুত কল ও মেসেজের কনট্যাক্ট (Quick Contacts)
              </p>
            </div>
            <form onSubmit={handleAddContact} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={newContactName}
                onChange={(e) => setNewContactName(e.target.value)}
                placeholder="নাম (যেমন: মা, রাহুল)"
                className="sm:col-span-4 min-h-[44px] px-3.5 rounded-2xl bg-[#070518] border border-purple-400/30 text-xs sm:text-sm text-white focus:outline-none focus:border-violet-400"
              />
              <input
                type="tel"
                value={newContactPhone}
                onChange={(e) => setNewContactPhone(e.target.value)}
                placeholder="ফোন নম্বর (+8801...)"
                className="sm:col-span-5 min-h-[44px] px-3.5 rounded-2xl bg-[#070518] border border-purple-400/30 text-xs sm:text-sm text-white font-mono-num focus:outline-none focus:border-violet-400"
              />
              <button
                type="submit"
                className="sm:col-span-3 min-h-[44px] rounded-2xl bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_6px_18px_rgba(139,92,246,0.35)]"
              >
                <Plus className="w-4 h-4" />
                <span>সেভ করুন</span>
              </button>
            </form>

            {contacts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {contacts.map((c) => (
                  <div
                    key={c.id}
                    className="px-3.5 py-2.5 rounded-2xl bg-[#070518] border border-purple-400/25 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-white truncate">{c.name}</p>
                      <p className="text-[11px] text-sky-200/80 font-mono-num truncate">
                        {c.phone}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          contacts: (prev.contacts || []).filter((x) => x.id !== c.id),
                        }))
                      }
                      aria-label={`Remove ${c.name}`}
                      className="min-w-[40px] min-h-[40px] rounded-xl text-rose-300 hover:bg-rose-500/20 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. Wallpaper, Avatar, Time, Weather & Safety Controls */}
      {showAppearance && (
        <>
          <section className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/25 p-5 sm:p-6 space-y-5 shadow-[0_12px_36px_rgba(6,4,20,0.6)]">
            {/* Wallpaper Picker */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-400/35 flex items-center justify-center text-fuchsia-300 shrink-0">
                    <Image className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-white">
                    ওয়ালপেপার ও এআই অ্যাভাটার
                  </h2>
                </div>
                <input
                  ref={wallpaperFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleWallpaperUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => wallpaperFileRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-xs font-semibold text-white flex items-center gap-2 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>ওয়ালপেপার আপলোড</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {WALLPAPER_PRESETS.map((wp) => {
                  const active = settings.wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({ ...prev, wallpaperId: wp.id }))
                      }
                      className={`p-4 rounded-2xl text-left border transition-all cursor-pointer ${
                        active
                          ? "bg-violet-500/25 border-violet-300/75 shadow-[0_0_18px_rgba(139,92,246,0.28)]"
                          : "bg-[#070518]/90 border-purple-400/20 hover:border-purple-400/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs sm:text-sm font-bold text-white">{wp.label}</p>
                        {active && <Check className="w-4 h-4 text-violet-200 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-purple-200/70 mt-1">{wp.desc}</p>
                    </button>
                  );
                })}
              </div>

              {settings.customWallpaperDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setSettings((prev) => ({ ...prev, wallpaperId: "custom" }))
                  }
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl border flex items-center justify-between cursor-pointer ${
                    settings.wallpaperId === "custom"
                      ? "bg-violet-500/25 border-sky-400"
                      : "bg-[#070518]/90 border-purple-400/20"
                  }`}
                >
                  <span className="text-xs font-semibold text-white">
                    Custom Uploaded Wallpaper
                  </span>
                  {settings.wallpaperId === "custom" && (
                    <Check className="w-4 h-4 text-sky-300" />
                  )}
                </button>
              )}
            </div>

            {/* Avatar Picker */}
            <div className="pt-3 border-t border-purple-400/15 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-300" />
                  <span className="text-xs sm:text-sm font-bold text-white">AI Avatar Character</span>
                </div>
                <input
                  ref={avatarFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarFileRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-2xl bg-violet-500/25 hover:bg-violet-500/35 border border-violet-400/45 text-xs font-semibold text-white flex items-center gap-2 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>অ্যাভাটার আপলোড</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {AVATAR_PRESETS.map((preset) => {
                  const active = settings.avatarId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({ ...prev, avatarId: preset.id }))
                      }
                      className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer ${
                        active
                          ? "bg-violet-500/25 border-violet-300/75 shadow-[0_0_18px_rgba(139,92,246,0.28)]"
                          : "bg-[#070518]/90 border-purple-400/20 hover:border-purple-400/50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        {preset.id === "humu_portrait" ? (
                          <img
                            src={DEFAULT_HUMU_AVATAR_SRC}
                            alt="HUMU Portrait preview"
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-full object-cover object-top border border-fuchsia-300/60"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full humu-orb-glow border border-white/30" />
                        )}
                        {active && <Check className="w-4 h-4 text-violet-200" />}
                      </div>
                      <p className="text-xs font-bold text-white">{preset.label}</p>
                      <p className="text-[11px] text-purple-200/70 mt-0.5">
                        {preset.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/25 p-5 sm:p-6 space-y-4 shadow-[0_12px_36px_rgba(6,4,20,0.6)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-300 shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-white">
                  সময়, আবহাওয়া ও নিরাপত্তা সেটিংস
                </h2>
                <p className="text-xs text-purple-200/75">
                  শহর নির্বাচন, ঘড়ি ও ব্যক্তিগত ডেটা নিয়ন্ত্রণ
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-[#070518]/90 border border-purple-400/20">
                <span className="text-xs sm:text-sm font-medium text-purple-100">সময়ের ফরম্যাট (Clock)</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSettings((p) => ({ ...p, clock24h: false }))}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      !settings.clock24h ? "bg-violet-600 text-white" : "text-purple-300"
                    }`}
                  >
                    12h
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((p) => ({ ...p, clock24h: true }))}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      settings.clock24h ? "bg-violet-600 text-white" : "text-purple-300"
                    }`}
                  >
                    24h
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl bg-[#070518]/90 border border-purple-400/20">
                <span className="text-xs sm:text-sm font-medium text-purple-100">তাপমাত্রা (Temperature)</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSettings((p) => ({ ...p, tempUnit: "C" }))}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      settings.tempUnit === "C" ? "bg-sky-600 text-white" : "text-purple-300"
                    }`}
                  >
                    °C
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((p) => ({ ...p, tempUnit: "F" }))}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      settings.tempUnit === "F" ? "bg-sky-600 text-white" : "text-purple-300"
                    }`}
                  >
                    °F
                  </button>
                </div>
              </div>
            </div>

            {/* City Search */}
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-purple-200">
                  আবহাওয়ার উৎস:{" "}
                  <strong className="text-white">
                    {settings.manualWeatherCity
                      ? settings.manualWeatherCity.label
                      : "স্বয়ংক্রিয় (GPS / IP Location)"}
                  </strong>
                </span>
                {settings.manualWeatherCity && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettings((p) => ({ ...p, manualWeatherCity: null }));
                      window.setTimeout(onRefreshWeather, 100);
                    }}
                    className="text-xs text-sky-300 underline cursor-pointer"
                  >
                    স্বয়ংক্রিয় লোকেশন চালু করুন
                  </button>
                )}
              </div>

              <form onSubmit={handleCitySearch} className="flex gap-2">
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="শহর খুঁজুন (যেমন: Rajshahi, Dhaka, Puthia)..."
                  className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[#070518] border border-purple-400/30 text-xs sm:text-sm text-white focus:outline-none focus:border-violet-400"
                />
                <button
                  type="submit"
                  disabled={searchingCity}
                  className="min-h-[44px] px-4 rounded-2xl bg-sky-600/80 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>{searchingCity ? "..." : "খুঁজুন"}</span>
                </button>
              </form>

              {cityResults.length > 0 && (
                <div className="rounded-2xl bg-[#070518] border border-purple-400/30 divide-y divide-purple-500/20 overflow-hidden">
                  {cityResults.map((city) => (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => {
                        setSettings((p) => ({
                          ...p,
                          manualWeatherCity: {
                            label: city.label,
                            latitude: city.latitude,
                            longitude: city.longitude,
                          },
                        }));
                        setCityResults([]);
                        setCityQuery("");
                        window.setTimeout(onRefreshWeather, 100);
                      }}
                      className="w-full min-h-[44px] px-4 py-2.5 text-left text-xs sm:text-sm text-purple-100 hover:bg-purple-600/20 cursor-pointer"
                    >
                      {city.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Privacy toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-purple-400/15">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-[#070518]/90 border border-purple-400/20">
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-sky-300" />
                    <span>নোটিফিকেশন পড়া</span>
                  </p>
                  <p className="text-[11px] text-purple-200/70">Explicit permission</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((p) => ({
                      ...p,
                      notificationReadAllowed: !p.notificationReadAllowed,
                    }))
                  }
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold cursor-pointer border ${
                    settings.notificationReadAllowed
                      ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/50"
                      : "bg-slate-800/80 border-slate-600/40 text-slate-300"
                  }`}
                >
                  {settings.notificationReadAllowed ? "অনুমতি চালু" : "বন্ধ"}
                </button>
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl bg-[#070518]/90 border border-purple-400/20">
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-white">গুরুত্বপূর্ণ কাজে অনুমতি নেওয়া</p>
                  <p className="text-[11px] text-purple-200/70">কল বা ডিলিটের আগে জিজ্ঞেস করবে</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((p) => ({
                      ...p,
                      jarvisConfirmSensitive: !p.jarvisConfirmSensitive,
                    }))
                  }
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold cursor-pointer border ${
                    settings.jarvisConfirmSensitive
                      ? "bg-violet-600/45 border-violet-300/60 text-white"
                      : "bg-slate-800/80 border-slate-600/40 text-slate-300"
                  }`}
                >
                  {settings.jarvisConfirmSensitive ? "চালু" : "বন্ধ"}
                </button>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-rose-200 flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>সব চ্যাট ও হিস্ট্রি মুছুন</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-rose-200">সব সেভ করা চ্যাট ও হিস্ট্রি মুছে ফেলবেন?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearChat();
                      onClearHistory();
                      setConfirmClear(false);
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    হ্যাঁ, মুছুন
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-800 text-slate-200 text-xs cursor-pointer"
                  >
                    বাতিল
                  </button>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
