import {
  ChevronRight,
  Clock,
  Globe,
  HelpCircle,
  Info,
  Languages,
  Smartphone,
  Wand2,
} from "lucide-react";
import type { AppScreen } from "../types/humu";

interface MoreMenuScreenProps {
  onNavigate: (screen: AppScreen) => void;
}

const MORE_ITEMS: Array<{
  screen: AppScreen;
  title: string;
  subtitle: string;
  icon: typeof Globe;
  accent: string;
}> = [
  {
    screen: "search",
    title: "Internet Search",
    subtitle: "Live web answers with verified source links",
    icon: Globe,
    accent: "from-sky-500/40 to-blue-600/40 border-sky-400/45 text-sky-200",
  },
  {
    screen: "translator",
    title: "AI Translator",
    subtitle: "Bengali, English & global languages with audio",
    icon: Languages,
    accent: "from-purple-500/40 to-fuchsia-600/40 border-fuchsia-400/45 text-fuchsia-200",
  },
  {
    screen: "forge",
    title: "AI Forge",
    subtitle: "Draft emails, code, summaries & creative writing",
    icon: Wand2,
    accent: "from-fuchsia-500/40 to-indigo-600/40 border-purple-400/45 text-purple-200",
  },
  {
    screen: "phone_control",
    title: "Phone Control",
    subtitle: "Battery, torch, timer, apps & notification reader",
    icon: Smartphone,
    accent: "from-cyan-500/40 to-purple-600/40 border-sky-400/45 text-cyan-200",
  },
  {
    screen: "history",
    title: "History",
    subtitle: "Browse past chats, voice, camera & Jarvis logs",
    icon: Clock,
    accent: "from-indigo-500/40 to-purple-600/40 border-indigo-400/45 text-indigo-200",
  },
  {
    screen: "help",
    title: "Help & Support",
    subtitle: "Voice commands, permissions & troubleshooting",
    icon: HelpCircle,
    accent: "from-purple-500/35 to-blue-600/35 border-purple-400/40 text-purple-200",
  },
  {
    screen: "about",
    title: "About HUMU AI",
    subtitle: "Capabilities, design ethos & privacy overview",
    icon: Info,
    accent: "from-sky-500/35 to-purple-600/35 border-sky-400/40 text-sky-200",
  },
];

export function MoreMenuScreen({ onNavigate }: MoreMenuScreenProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-24">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {MORE_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.screen}
              type="button"
              onClick={() => onNavigate(item.screen)}
              className="humu-neon-btn rounded-2xl p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-tr border flex items-center justify-center shrink-0 ${item.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                    {item.title}
                  </h3>
                  <p className="text-xs text-purple-200/75 truncate mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-purple-300/70 shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
