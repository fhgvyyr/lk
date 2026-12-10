import { useRef, useState } from "react";
import {
  Check,
  Image,
  ImagePlus,
  MapPin,
  Phone,
  Plus,
  Radio,
  Search,
  Shield,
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
}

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
}: SettingsScreenProps) {
  const avatarFileRef = useRef<HTMLInputElement>(null);
  const wallpaperFileRef = useRef<HTMLInputElement>(null);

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

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-24 space-y-5">
      {/* 1. Profile & Quick Contacts */}
      <section className="humu-neon-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <User className="w-5 h-5 text-fuchsia-300" />
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            1. Profile & Quick Contacts
          </h2>
        </div>
        <div>
          <label
            htmlFor="humu-user-name"
            className="block text-xs font-medium text-purple-200 mb-1.5"
          >
            Your Display Name
          </label>
          <input
            id="humu-user-name"
            type="text"
            value={settings.userName}
            onChange={(e) =>
              setSettings((prev) => ({ ...prev, userName: e.target.value }))
            }
            placeholder="Enter your name"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#08051c] border border-purple-400/35 text-sm text-white focus:outline-none focus:border-sky-400"
          />
        </div>

        {/* Owner Facebook ID Link (Rakib Mahmud) */}
        <div className="pt-2 border-t border-purple-400/20 space-y-2">
          <label
            htmlFor="humu-owner-fb"
            className="block text-xs font-semibold text-white"
          >
            Owner Facebook ID (রাকিব মাহমুদের ফেসবুক প্রোফাইল লিংক / ইউজারনেম)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="humu-owner-fb"
              type="text"
              value={settings.ownerFacebookUrl || ""}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, ownerFacebookUrl: e.target.value }))
              }
              placeholder="e.g. https://facebook.com/your.id অথবা আপনার username"
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs sm:text-sm text-white focus:outline-none focus:border-sky-400"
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
                className="px-3.5 py-2 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 hover:text-white text-xs font-semibold flex items-center justify-center shrink-0"
              >
                Open FB ID
              </a>
            )}
          </div>
          <p className="text-[11px] text-purple-200/75 leading-relaxed">
            এখানে আপনার নিজের ফেসবুক লিংক বা ইউজারনেম সেভ করে রাখলে ভয়েসে &ldquo;তোমার মালিকের ফেসবুক আইডি দেখাও&rdquo; বললেই হুমু সরাসরি আপনার প্রোফাইল ওপেন করে দেখাবে। না দিলে রাকিব মাহমুদ নামে ফেসবুকে সার্চ করবে।
          </p>
        </div>

        {/* Saved Contacts for Voice Call & SMS */}
        <div className="pt-2 border-t border-purple-400/20 space-y-3">
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-sky-300" />
            <p className="text-xs font-semibold text-white">
              Quick Contacts (for Voice Call & SMS)
            </p>
          </div>
          <form onSubmit={handleAddContact} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={newContactName}
              onChange={(e) => setNewContactName(e.target.value)}
              placeholder="Name (e.g. মা, Rahul)"
              className="sm:col-span-4 px-3 py-2 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs text-white focus:outline-none focus:border-sky-400"
            />
            <input
              type="tel"
              value={newContactPhone}
              onChange={(e) => setNewContactPhone(e.target.value)}
              placeholder="Phone (+8801...)"
              className="sm:col-span-5 px-3 py-2 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs text-white font-mono-num focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              className="sm:col-span-3 min-h-[38px] rounded-xl humu-orb-glow text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </form>

          {contacts.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {contacts.map((c) => (
                <div
                  key={c.id}
                  className="px-3 py-2 rounded-xl bg-[#08051c] border border-purple-500/25 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{c.name}</p>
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
                    className="p-1.5 rounded-lg text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. 24/7 Active Assistant & Proactive Check-Ins */}
      <section className="humu-neon-card-blue rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Radio className="w-5 h-5 text-emerald-300" />
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              2. 24/7 Active Assistant & Check-Ins
            </h2>
          </div>
          <button
            type="button"
            onClick={onTriggerCheckInNow}
            className="px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-400/45 text-xs font-semibold text-sky-100 cursor-pointer"
          >
            Check In Now
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#08051c] border border-sky-400/25">
            <div>
              <p className="text-xs font-semibold text-white">
                24/7 Always-On Voice Loop
              </p>
              <p className="text-[11px] text-sky-200/75">
                Auto-resumes listening after every spoken answer
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSettings((p) => ({ ...p, alwaysOnMode: !p.alwaysOnMode }))
              }
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                settings.alwaysOnMode
                  ? "bg-emerald-500/30 border border-emerald-400/60 text-emerald-100"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {settings.alwaysOnMode ? "Active" : "Off"}
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#08051c] border border-sky-400/25 gap-2">
            <div>
              <p className="text-xs font-semibold text-white">
                Proactive Check-Ins (খোঁজখবর)
              </p>
              <p className="text-[11px] text-sky-200/75">
                HUMU checks in periodically while open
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
              className="px-2.5 py-1.5 rounded-lg bg-[#0c0829] border border-sky-400/35 text-xs text-white"
            >
              <option value={0}>Off</option>
              <option value={5}>Every 5m</option>
              <option value={15}>Every 15m</option>
              <option value={30}>Every 30m</option>
              <option value={60}>Every 1h</option>
            </select>
          </div>
        </div>
      </section>

      {/* 3. Wallpaper & AI Avatar */}
      <section className="humu-neon-card rounded-2xl p-4 sm:p-5 space-y-5">
        {/* Wallpaper Picker */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Image className="w-5 h-5 text-fuchsia-300" />
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                3. Wallpaper & AI Avatar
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
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-600/30 border border-sky-400/45 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Upload Wallpaper</span>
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
                  className={`p-3 rounded-2xl text-left border transition-all cursor-pointer ${
                    active
                      ? "bg-purple-600/30 border-fuchsia-400 shadow-[0_0_18px_rgba(232,121,249,0.3)]"
                      : "bg-[#0a0622]/75 border-purple-500/25 hover:border-purple-400/55"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-white">{wp.label}</p>
                    {active && <Check className="w-4 h-4 text-fuchsia-300" />}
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
              className={`w-full p-2.5 rounded-xl border flex items-center justify-between cursor-pointer ${
                settings.wallpaperId === "custom"
                  ? "bg-purple-600/30 border-sky-400"
                  : "bg-[#0a0622]/75 border-purple-500/25"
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
        <div className="pt-3 border-t border-purple-400/20 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-300" />
              <span className="text-xs font-bold text-white">AI Avatar Character</span>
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
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-purple-600/35 border border-fuchsia-400/45 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Upload Avatar</span>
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
                  className={`p-3 rounded-2xl text-left border transition-all cursor-pointer ${
                    active
                      ? "bg-purple-600/30 border-fuchsia-400 shadow-[0_0_18px_rgba(232,121,249,0.3)]"
                      : "bg-[#0a0622]/75 border-purple-500/25 hover:border-purple-400/55"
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
                    {active && <Check className="w-4 h-4 text-fuchsia-300" />}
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

      {/* 4. Voice & Language */}
      <section className="humu-neon-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 text-fuchsia-300" />
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              4. Voice & Language
            </h2>
          </div>
          <button
            type="button"
            onClick={onTestVoice}
            className="px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-xs font-semibold text-sky-100 cursor-pointer"
          >
            Test Voice
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-purple-200 mb-1.5">
              Assistant Reply Language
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
              className="w-full px-3 py-2.5 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs sm:text-sm text-white"
            >
              <option value="auto">Auto (বাংলা & English)</option>
              <option value="bn">Bengali (বাংলা)</option>
              <option value="en">English</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-purple-200 mb-1.5">
              Voice Recognition (কথা বলার ভাষা)
            </label>
            <select
              value={settings.speechLang || "bn-BD"}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  speechLang: e.target.value as "bn-BD" | "en-US",
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs sm:text-sm text-white"
            >
              <option value="bn-BD">বাংলা (Bangladesh / India)</option>
              <option value="en-US">English (US)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-purple-200 mb-1.5">
              Browser Fallback Voice (অফলাইনে)
            </label>
            <select
              value={settings.selectedVoiceName}
              onChange={(e) =>
                setSettings((p) => ({ ...p, selectedVoiceName: e.target.value }))
              }
              className="w-full px-3 py-2.5 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs sm:text-sm text-white"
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
        <div className="space-y-2.5 pt-2 border-t border-purple-400/20">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-white">
                হুমাইরার অরিজিনাল মেয়ের কণ্ঠ (Human Female Voice)
              </p>
              <p className="text-[11px] text-purple-200/70">
                লাইভ কল এবং ভয়েস উত্তরের জন্য সবচেয়ে প্রিমিয়াম ও মানুষের মতো মেয়ের কণ্ঠ বেছে নিন
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {HUMU_FEMALE_VOICES.map((voice) => {
              const currentVoice = settings.humuVoiceId || "Sulafat";
              const isSelected = currentVoice === voice.id;
              return (
                <div
                  key={voice.id}
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                    isSelected
                      ? "bg-purple-600/30 border-fuchsia-400 shadow-[0_0_16px_rgba(232,121,249,0.28)]"
                      : "bg-[#0a0622]/75 border-purple-500/25 hover:border-purple-400/50"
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
                      <span className="text-xs font-bold text-white">{voice.title}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />}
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
                    className="self-start px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-[11px] font-semibold text-sky-100 cursor-pointer"
                  >
                    ভয়েস শুনুন
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs text-purple-200 mb-1">
              <span>Speech Speed</span>
              <span className="font-mono-num">{settings.voiceRate.toFixed(1)}x</span>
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
              className="w-full accent-fuchsia-400"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#08051c] border border-purple-500/25">
            <span className="text-xs font-medium text-purple-100">
              Auto-Speak Chat Replies
            </span>
            <button
              type="button"
              onClick={() =>
                setSettings((p) => ({ ...p, autoSpeakReplies: !p.autoSpeakReplies }))
              }
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                settings.autoSpeakReplies
                  ? "bg-fuchsia-600 text-white"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {settings.autoSpeakReplies ? "On" : "Off"}
            </button>
          </div>
        </div>
      </section>

      {/* 5. Controls, Permissions, Time & Weather */}
      <PermissionControlPanel
        settings={settings}
        setSettings={setSettings}
        onRefreshWeather={onRefreshWeather}
      />

      <section className="humu-neon-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <MapPin className="w-5 h-5 text-sky-300" />
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            5. Time, Weather & Safety Controls
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#08051c] border border-purple-500/25">
            <span className="text-xs font-medium text-purple-100">Clock Format</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setSettings((p) => ({ ...p, clock24h: false }))}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  !settings.clock24h ? "bg-purple-600 text-white" : "text-purple-300"
                }`}
              >
                12h
              </button>
              <button
                type="button"
                onClick={() => setSettings((p) => ({ ...p, clock24h: true }))}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  settings.clock24h ? "bg-purple-600 text-white" : "text-purple-300"
                }`}
              >
                24h
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#08051c] border border-purple-500/25">
            <span className="text-xs font-medium text-purple-100">Temperature Unit</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setSettings((p) => ({ ...p, tempUnit: "C" }))}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  settings.tempUnit === "C" ? "bg-sky-600 text-white" : "text-purple-300"
                }`}
              >
                °C
              </button>
              <button
                type="button"
                onClick={() => setSettings((p) => ({ ...p, tempUnit: "F" }))}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  settings.tempUnit === "F" ? "bg-sky-600 text-white" : "text-purple-300"
                }`}
              >
                °F
              </button>
            </div>
          </div>
        </div>

        {/* City Search */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-purple-200">
              Weather source:{" "}
              <strong className="text-white">
                {settings.manualWeatherCity
                  ? settings.manualWeatherCity.label
                  : "Automatic (GPS / IP Location)"}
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
                Use Auto Location
              </button>
            )}
          </div>

          <form onSubmit={handleCitySearch} className="flex gap-2">
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="Search city (e.g., Dhaka, Chattogram, London)..."
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#08051c] border border-purple-400/35 text-xs sm:text-sm text-white focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={searchingCity}
              className="min-h-[40px] px-4 rounded-xl bg-sky-600/75 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{searchingCity ? "..." : "Find"}</span>
            </button>
          </form>

          {cityResults.length > 0 && (
            <div className="rounded-xl bg-[#08051c] border border-purple-500/30 divide-y divide-purple-500/20">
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
                  className="w-full px-3.5 py-2.5 text-left text-xs text-purple-100 hover:bg-purple-600/20 cursor-pointer"
                >
                  {city.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Privacy toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-purple-400/20">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#08051c] border border-purple-500/25">
            <div>
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-sky-300" />
                <span>Read Notifications</span>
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
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                settings.notificationReadAllowed
                  ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/50"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {settings.notificationReadAllowed ? "Granted" : "Denied"}
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#08051c] border border-purple-500/25">
            <div>
              <p className="text-xs font-semibold text-white">Confirm Sensitive Actions</p>
              <p className="text-[11px] text-purple-200/70">Ask before calls & deletes</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSettings((p) => ({
                  ...p,
                  jarvisConfirmSensitive: !p.jarvisConfirmSensitive,
                }))
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                settings.jarvisConfirmSensitive
                  ? "bg-purple-600 text-white"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {settings.jarvisConfirmSensitive ? "Enabled" : "Off"}
            </button>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-rose-200 flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All Chats & History</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-200">Confirm erase all local data?</span>
              <button
                type="button"
                onClick={() => {
                  onClearChat();
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                Yes, Erase
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
