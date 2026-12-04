import React from 'react';
import { Award, CheckCircle2, Gem, Lock } from 'lucide-react';
import type { DriverStats } from '../types';

interface RewardsTabProps {
  stats: DriverStats;
}

const GEM_TIERS = [
  { gems: 10, bonus: 50000, title: 'Mốc Khởi Động' },
  { gems: 20, bonus: 150000, title: 'Mốc Bứt Phá' },
  { gems: 30, bonus: 300000, title: 'Mốc Kim Cương' }
];

export const RewardsTab: React.FC<RewardsTabProps> = ({ stats }) => {
  const maxGems = 30;
  const pct = Math.min(100, Math.round((stats.gemsCount / maxGems) * 100));

  return (
    <div className="flex-1 overflow-y-auto driver-scroll p-3.5 space-y-3.5 bg-[#F8FAFC]">
      <div>
        <h2 className="text-lg font-extrabold text-[#0F172A]">Chương trình Thưởng Ngọc</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Hoàn thành mỗi chuyến xe để tích lũy thêm 1 Ngọc thưởng trong ngày
        </p>
      </div>

      {/* Gem Progress Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-[#EBF3FF] text-[#0052CC] flex items-center justify-center">
              <Gem className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Số Ngọc hiện tại</div>
              <div className="text-xl font-extrabold text-[#0F172A] tabular-nums">
                {stats.gemsCount} / {maxGems} Ngọc
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-[#0052CC] tabular-nums">{pct}%</div>
            <div className="text-[11px] text-slate-500">Mục tiêu ngày</div>
          </div>
        </div>

        {/* Milestone Progress Bar */}
        <div className="space-y-1.5">
          <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0052CC] rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-bold text-slate-500 tabular-nums">
            <span>0</span>
            <span className={stats.gemsCount >= 10 ? 'text-[#0052CC]' : ''}>10 Ngọc</span>
            <span className={stats.gemsCount >= 20 ? 'text-[#0052CC]' : ''}>20 Ngọc</span>
            <span className={stats.gemsCount >= 30 ? 'text-[#0052CC]' : ''}>30 Ngọc</span>
          </div>
        </div>
      </div>

      {/* Tier List */}
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {GEM_TIERS.map((tier) => {
          const unlocked = stats.gemsCount >= tier.gems;
          const remaining = Math.max(0, tier.gems - stats.gemsCount);
          return (
            <div key={tier.gems} className="p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    unlocked ? 'bg-[#EBF3FF] text-[#0052CC]' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {unlocked ? <CheckCircle2 className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#0F172A] flex items-center gap-1.5">
                    <span>{tier.title}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-slate-600">{tier.gems} Ngọc</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {unlocked ? 'Đã đạt mốc thưởng hôm nay' : `Còn thiếu ${remaining} Ngọc nữa`}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div
                  className={`text-sm font-extrabold tabular-nums flex items-center gap-1 ${
                    unlocked ? 'text-[#0052CC]' : 'text-slate-700'
                  }`}
                >
                  <Award className="w-4 h-4" />
                  <span>+{tier.bonus.toLocaleString('vi-VN')}đ</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
