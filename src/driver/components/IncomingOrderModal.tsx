import React from 'react';
import { Banknote, CreditCard, MapPin, Navigation, Utensils, X } from 'lucide-react';
import type { DriverOrder } from '../types';

interface IncomingOrderModalProps {
  order: DriverOrder;
  countdownMs: number;
  autoAccept: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export const IncomingOrderModal: React.FC<IncomingOrderModalProps> = ({
  order,
  countdownMs,
  autoAccept,
  onAccept,
  onDecline
}) => {
  const progressPct = Math.max(0, Math.min(100, (countdownMs / 15000) * 100));
  const secondsLeft = Math.ceil(countdownMs / 1000);
  const isCash = order.paymentMethod === 'cash';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Thông báo đơn hàng mới"
      className="absolute inset-0 z-40 bg-black/50 backdrop-blur-[2px] flex flex-col justify-end p-3"
    >
      <div className="bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 animate-slide-up">
        {/* 15s Countdown Progress Bar */}
        <div className="h-1.5 w-full bg-slate-200">
          <div
            className="h-full bg-[#0052CC] transition-[width] duration-100 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-4">
          {/* Header: Service Label & Reject Button */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                  order.category === 'food'
                    ? 'bg-[#FFF1F2] text-[#BE123C]'
                    : order.category === 'express'
                      ? 'bg-[#E0F2FE] text-[#0369A1]'
                      : 'bg-[#EBF3FF] text-[#0052CC]'
                }`}
              >
                {order.serviceLabel}
              </span>
              {order.surgeMultiplier && order.surgeMultiplier > 1 ? (
                <span className="text-xs font-extrabold text-[#D97706] tabular-nums">
                  x{order.surgeMultiplier}
                </span>
              ) : null}
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                {autoAccept ? 'Tự động nhận...' : `${secondsLeft}s`}
              </span>
            </div>

            <button
              type="button"
              onClick={onDecline}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-xs font-bold flex items-center gap-1 transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Từ chối</span>
            </button>
          </div>

          {/* Fare & Payment Method */}
          <div className="flex items-end justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="text-xs font-semibold text-slate-500">Giá cước nhận được</div>
              <div className="text-3xl font-extrabold text-[#0F172A] tabular-nums leading-tight mt-0.5">
                {order.fare.toLocaleString('vi-VN')}đ
              </div>
            </div>

            <div className="text-right">
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${
                  isCash ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#EBF3FF] text-[#0052CC]'
                }`}
              >
                {isCash ? <Banknote className="w-3.5 h-3.5" /> : <CreditCard className="w-3.5 h-3.5" />}
                <span>{order.paymentLabel}</span>
              </div>
            </div>
          </div>

          {/* Distances */}
          <div className="grid grid-cols-2 gap-2 py-2.5 border-b border-slate-100 text-xs">
            <div className="flex items-center gap-1.5 text-slate-700 font-semibold tabular-nums">
              <Navigation className="w-3.5 h-3.5 text-[#0052CC] shrink-0" />
              <span>Đón khách: <strong className="text-[#0F172A]">{order.pickupDistanceKm} km</strong></span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-700 font-semibold tabular-nums justify-end">
              <MapPin className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
              <span>Tổng đường: <strong className="text-[#0F172A]">{order.totalDistanceKm} km</strong></span>
            </div>
          </div>

          {/* Pickup & Dropoff Addresses */}
          <div className="py-3 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0052CC] mt-1.5 shrink-0 ring-4 ring-blue-100" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-500">Điểm đón</div>
                <div className="text-sm font-bold text-[#0F172A] leading-snug">
                  {order.pickupAddress}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] mt-1.5 shrink-0 ring-4 ring-red-100" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-500">Điểm trả</div>
                <div className="text-sm font-bold text-[#0F172A] leading-snug">
                  {order.dropoffAddress}
                </div>
              </div>
            </div>

            {order.category === 'food' && order.items?.length ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-[#9F1239] bg-[#FFF1F2] px-3 py-2 rounded-xl">
                <Utensils className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                <span>
                  Đơn GoFood gồm {order.items.reduce((sum, i) => sum + i.qty, 0)} món
                </span>
              </div>
            ) : null}
          </div>

          {/* Accept Button */}
          <button
            type="button"
            onClick={onAccept}
            className="w-full min-h-[52px] bg-[#0052CC] hover:bg-[#0041A8] active:scale-[0.98] text-white font-extrabold text-base rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
          >
            <span>Chấp nhận</span>
            {!autoAccept ? (
              <span className="text-xs font-bold opacity-90 tabular-nums">({secondsLeft}s)</span>
            ) : null}
          </button>
        </div>
      </div>
    </div>
  );
};
