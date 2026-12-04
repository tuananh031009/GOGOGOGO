import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Banknote, CreditCard, Star, Wallet } from 'lucide-react';
import type { DriverStats } from '../types';

interface EarningsTabProps {
  stats: DriverStats;
  onTopUpCredit: (amount: number) => void;
  onWithdrawCash: () => void;
}

export const EarningsTab: React.FC<EarningsTabProps> = ({
  stats,
  onTopUpCredit,
  onWithdrawCash
}) => {
  return (
    <div className="flex-1 overflow-y-auto driver-scroll p-3.5 space-y-3.5 bg-[#F8FAFC]">
      <div>
        <h2 className="text-lg font-extrabold text-[#0F172A]">Thu nhập & Ví tài xế</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Doanh thu hôm nay: <strong className="text-[#0052CC] tabular-nums">{stats.todayEarnings.toLocaleString('vi-VN')}đ</strong> · {stats.todayTrips} chuyến
        </p>
      </div>

      {/* Cash Wallet & Credit Wallet */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <Banknote className="w-4 h-4 text-[#0052CC]" />
              <span>Ví tiền mặt</span>
            </div>
            <div className="text-lg font-extrabold text-[#0F172A] tabular-nums mt-1.5">
              {stats.cashWallet.toLocaleString('vi-VN')}đ
            </div>
          </div>
          <button
            type="button"
            onClick={onWithdrawCash}
            className="mt-3 min-h-[40px] w-full rounded-xl bg-[#F8FAFC] hover:bg-slate-200 border border-slate-200 text-xs font-bold text-[#0F172A] flex items-center justify-center gap-1 transition-colors"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Rút về NH</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <CreditCard className="w-4 h-4 text-[#0052CC]" />
              <span>Ví tín dụng</span>
            </div>
            <div className="text-lg font-extrabold text-[#0F172A] tabular-nums mt-1.5">
              {stats.creditWallet.toLocaleString('vi-VN')}đ
            </div>
          </div>
          <button
            type="button"
            onClick={() => onTopUpCredit(200000)}
            className="mt-3 min-h-[40px] w-full rounded-xl bg-[#EBF3FF] hover:bg-blue-100 text-xs font-bold text-[#0052CC] flex items-center justify-center gap-1 transition-colors"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>Nạp +200k</span>
          </button>
        </div>
      </div>

      {/* Trip History */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
            <Wallet className="w-4 h-4 text-[#0052CC]" />
            <span>Lịch sử chuyến đã hoàn thành</span>
          </div>
          <span className="text-xs font-bold text-slate-500 tabular-nums">{stats.history.length}</span>
        </div>

        <div className="divide-y divide-slate-100">
          {stats.history.map((item, idx) => (
            <div key={`${item.id}-${idx}`} className="p-3.5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                  <span>{item.serviceLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500 font-semibold tabular-nums">{item.completedAt}</span>
                </div>
                <div className="text-xs text-slate-600 mt-1 line-clamp-2">{item.route}</div>
                <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                  <span>{item.paymentMethod === 'cash' ? 'Tiền mặt' : 'Ví / Thẻ'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-600 tabular-nums">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {item.rating}
                  </span>
                </div>
              </div>
              <div className="text-sm font-extrabold text-[#0052CC] tabular-nums shrink-0">
                +{item.fare.toLocaleString('vi-VN')}đ
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
