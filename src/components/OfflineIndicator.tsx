import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-[75] flex items-center gap-2 bg-[#1B150A]/95 border-2 border-amber-400 px-3 py-1.5 text-[11px] font-mono font-bold text-amber-200 shadow-[0_6px_20px_rgba(0,0,0,0.75)]">
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>โหมดออฟไลน์ · ใช้ข้อมูลแคช &amp; Local Save</span>
    </div>
  );
};
