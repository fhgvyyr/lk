import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "../hooks/usePWAInstall";

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-amber-500/95 text-slate-950 text-xs font-bold shadow-lg flex items-center gap-1.5">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode — ক্যাশড ডাটা চালু আছে</span>
    </div>
  );
}
