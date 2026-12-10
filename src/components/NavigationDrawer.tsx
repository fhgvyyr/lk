import {
  Camera,
  Clock,
  Cpu,
  Globe,
  HelpCircle,
  Home,
  Info,
  Languages,
  MessageSquare,
  Mic,
  Settings,
  Smartphone,
  Wand2,
  X,
} from "lucide-react";
import type { AppScreen, UserSettings } from "../types/humu";
import { DEFAULT_HUMU_AVATAR_SRC } from "./HumuAvatar";

interface NavigationDrawerProps {
  open: boolean;
  currentScreen: AppScreen;
  settings: UserSettings;
  onClose: () => void;
  onNavigate: (screen: AppScreen) => void;
}

const DRAWER_LINKS: Array<{
  screen: AppScreen;
  label: string;
  icon: typeof Home;
}> = [
  { screen: "home", label: "Home Dashboard", icon: Home },
  { screen: "chat", label: "Chat with AI", icon: MessageSquare },
  { screen: "voice", label: "Voice Assistant", icon: Mic },
  { screen: "camera", label: "Camera Vision", icon: Camera },
  { screen: "jarvis", label: "Jarvis Mode", icon: Cpu },
  { screen: "search", label: "Internet Search", icon: Globe },
  { screen: "translator", label: "AI Translator", icon: Languages },
  { screen: "forge", label: "AI Forge", icon: Wand2 },
  { screen: "phone_control", label: "Phone Control", icon: Smartphone },
  { screen: "history", label: "History", icon: Clock },
  { screen: "settings", label: "Settings", icon: Settings },
  { screen: "help", label: "Help & Support", icon: HelpCircle },
  { screen: "about", label: "About HUMU AI", icon: Info },
];

export function NavigationDrawer({
  open,
  currentScreen,
  settings,
  onClose,
  onNavigate,
}: NavigationDrawerProps) {
  if (!open) return null;

  const avatarSrc =
    settings.avatarId === "custom" && settings.customAvatarDataUrl
      ? settings.customAvatarDataUrl
      : DEFAULT_HUMU_AVATAR_SRC;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-76 max-w-[85vw] h-full bg-[#09051f] border-r border-purple-500/35 shadow-[12px_0_40px_rgba(88,28,135,0.45)] flex flex-col">
        <div className="p-4 border-b border-purple-500/25 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={avatarSrc}
              alt="HUMU AI avatar"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover object-top border border-fuchsia-400/60"
            />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-white truncate">
                HUMU AI
              </p>
              <p className="text-xs text-purple-200/75 truncate">
                {settings.userName || "Friend"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-purple-200 hover:text-white hover:bg-purple-500/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-1">
          {DRAWER_LINKS.map((item) => {
            const Icon = item.icon;
            const active = currentScreen === item.screen;
            return (
              <button
                key={item.screen}
                type="button"
                onClick={() => {
                  onNavigate(item.screen);
                  onClose();
                }}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-purple-600/45 to-blue-600/35 text-white border border-fuchsia-400/50"
                    : "text-purple-100/85 hover:text-white hover:bg-purple-500/15"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 text-sky-300" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>
    </div>
  );
}
