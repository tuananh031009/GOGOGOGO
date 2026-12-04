import React from 'react';
import { Award, Home, User, Wallet } from 'lucide-react';
import type { DriverTab } from '../types';

interface BottomNavProps {
  activeTab: DriverTab;
  onChangeTab: (tab: DriverTab) => void;
}

const TABS: { id: DriverTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Trang chủ', icon: Home },
  { id: 'earnings', label: 'Thu nhập', icon: Wallet },
  { id: 'rewards', label: 'Thưởng', icon: Award },
  { id: 'account', label: 'Tài khoản', icon: User }
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChangeTab }) => {
  return (
    <nav
      aria-label="Điều hướng tài xế"
      className="bg-white border-t border-slate-200 grid grid-cols-4 shrink-0 z-20"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            className={`min-h-[56px] flex flex-col items-center justify-center gap-1 py-1.5 transition-colors ${
              active ? 'text-[#0052CC]' : 'text-slate-500 hover:text-[#0F172A]'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className={`text-[11px] leading-none whitespace-nowrap ${active ? 'font-extrabold' : 'font-semibold'}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
