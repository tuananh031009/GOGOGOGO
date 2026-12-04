import React from 'react';
import { Power } from 'lucide-react';

interface TopStatsBarProps {
  todayEarnings: number;
  todayTrips: number;
  acceptanceRate: number;
  online: boolean;
  onToggleOnline: () => void;
}

export const TopStatsBar: React.FC<TopStatsBarProps> = ({
  todayEarnings,
  todayTrips,
  acceptanceRate,
  online,
  onToggleOnline
}) => {
  return (
    <header className="bg-white border-b border-slate-200 px-3.5 py-2.5 shrink-0 z-20">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold text-slate-500">
            Thu nhập hôm nay
          </div>
          <div className="text-lg font-extrabold text-[#0F172A] tabular-nums leading-tight">
            {todayEarnings.toLocaleString('vi-VN')}đ
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 mt-0.5 tabular-nums">
            <span>{todayTrips} chuyến</span>
            <span aria-hidden="true">·</span>
            <span>Nhận {acceptanceRate}%</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleOnline}
          aria-pressed={online}
          className={`min-h-[44px] px-3.5 py-2 rounded-2xl font-extrabold text-xs flex items-center gap-2 transition-all shrink-0 whitespace-nowrap active:scale-[0.97] ${
            online
              ? 'bg-[#0052CC] text-white shadow-sm'
              : 'bg-[#0F172A] text-white'
          }`}
        >
          <Power className="w-4 h-4" />
          <span>{online ? 'Trực tuyến' : 'Ngoại tuyến'}</span>
        </button>
      </div>
    </header>
  );
};
