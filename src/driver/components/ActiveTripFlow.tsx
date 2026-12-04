import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  MessageSquare,
  Phone,
  PhoneOff,
  Send,
  Share2,
  Shield,
  Star,
  Utensils,
  X
} from 'lucide-react';
import type { ChatMessage, DriverOrder, TripStep, VehicleType } from '../types';
import { QUICK_CHAT_PRESETS } from '../data/mockHcmc';
import { SimulatedHcmcMap } from './SimulatedHcmcMap';

interface ActiveTripFlowProps {
  trip: DriverOrder;
  step: TripStep;
  waitTimerSec: number;
  vehicle: VehicleType;
  chatMessages: ChatMessage[];
  onAdvanceStep: () => void;
  onCompleteSummary: (rating: number) => void;
  onCancelTrip: () => void;
  onSendChat: (text: string) => void;
  onToast: (msg: string) => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ActiveTripFlow: React.FC<ActiveTripFlowProps> = ({
  trip,
  step,
  waitTimerSec,
  vehicle,
  chatMessages,
  onAdvanceStep,
  onCompleteSummary,
  onCancelTrip,
  onSendChat,
  onToast
}) => {
  const [drawer, setDrawer] = useState<'none' | 'chat' | 'call' | 'safety'>('none');
  const [chatInput, setChatInput] = useState('');
  const [callSec, setCallSec] = useState(0);
  const [starRating, setStarRating] = useState(5);

  useEffect(() => {
    if (drawer !== 'call') {
      setCallSec(0);
      return;
    }
    const t = window.setInterval(() => setCallSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [drawer]);

  const stepMeta: Record<TripStep, { badge: string; title: string }> = {
    1: { badge: 'Bước 1/4', title: 'Đang đến điểm đón' },
    2: { badge: 'Bước 2/4', title: trip.category === 'ride' ? 'Đang chờ đón khách' : 'Đang lấy hàng tại điểm đón' },
    3: { badge: 'Bước 3/4', title: trip.category === 'ride' ? 'Đang chở khách đến điểm trả' : 'Đang giao hàng đến khách' },
    4: { badge: 'Bước 4/4', title: 'Tổng kết & Thu tiền' }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput);
    setChatInput('');
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] min-h-0 relative">
      {/* Top Trip Header */}
      <header className="bg-white border-b border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0052CC]">
            <span>{stepMeta[step].badge}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#0F172A] truncate">{trip.serviceLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500 font-semibold tabular-nums">#{trip.id}</span>
          </div>
          <h2 className="text-sm font-extrabold text-[#0F172A] truncate mt-0.5">
            {stepMeta[step].title}
          </h2>
        </div>

        {step < 3 ? (
          <button
            type="button"
            onClick={onCancelTrip}
            className="min-h-[38px] px-2.5 py-1 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold shrink-0"
          >
            Hủy chuyến
          </button>
        ) : null}
      </header>

      {/* Route Map on Steps 1-3 */}
      {step < 4 ? (
        <SimulatedHcmcMap
          online={true}
          vehicle={vehicle}
          openOrdersCount={0}
          activeTrip={trip}
          tripStep={step}
          onSimulateOrder={() => {}}
          compact={true}
        />
      ) : null}

      {/* Trip Body */}
      <div className="flex-1 overflow-y-auto driver-scroll p-3.5 space-y-3">
        {step < 4 ? (
          <>
            {/* Quick Communication & Safety Bar */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setDrawer('call')}
                className="min-h-[48px] bg-white border border-slate-200 hover:border-[#0052CC] rounded-2xl flex items-center justify-center gap-1.5 text-xs font-bold text-[#0F172A] transition-colors"
              >
                <Phone className="w-4 h-4 text-[#0052CC]" />
                <span>Gọi điện</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawer('chat')}
                className="min-h-[48px] bg-white border border-slate-200 hover:border-[#0052CC] rounded-2xl flex items-center justify-center gap-1.5 text-xs font-bold text-[#0F172A] transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-[#0052CC]" />
                <span>Nhắn tin</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawer('safety')}
                className="min-h-[48px] bg-white border border-slate-200 hover:border-[#DC2626] rounded-2xl flex items-center justify-center gap-1.5 text-xs font-bold text-[#0F172A] transition-colors"
              >
                <Shield className="w-4 h-4 text-[#DC2626]" />
                <span>Khiên bảo vệ</span>
              </button>
            </div>

            {/* Step 1: Free Waiting Timer 03:00 */}
            {step === 1 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#0F172A]">Thời gian chờ miễn phí</div>
                    <div className="text-[11px] text-slate-500">Bắt đầu đếm ngược khi đến điểm đón</div>
                  </div>
                </div>
                <div className="text-xl font-extrabold text-amber-700 tabular-nums">
                  {formatTimer(waitTimerSec)}
                </div>
              </div>
            ) : null}

            {/* Route & Customer Details */}
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-500">Khách hàng</div>
                  <div className="text-sm font-extrabold text-[#0F172A] truncate">
                    {trip.customerName} · {trip.customerPhone}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] font-semibold text-slate-500">{trip.paymentLabel}</div>
                  <div className="text-base font-extrabold text-[#0052CC] tabular-nums">
                    {trip.fare.toLocaleString('vi-VN')}đ
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0052CC] mt-1 shrink-0" />
                  <div>
                    <span className="text-slate-500 font-semibold">Đón tại: </span>
                    <span className="font-bold text-[#0F172A]">{trip.pickupAddress}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] mt-1 shrink-0" />
                  <div>
                    <span className="text-slate-500 font-semibold">Trả tại: </span>
                    <span className="font-bold text-[#0F172A]">{trip.dropoffAddress}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Detailed Food Items (if GoFood) or Express Note */}
            {step === 2 && trip.category === 'food' && trip.items?.length ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#0F172A]">
                  <Utensils className="w-4 h-4 text-[#E11D48]" />
                  <span>Chi tiết đơn GoFood cần lấy ({trip.items.length} món)</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {trip.items.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="py-2 flex items-start justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-[#0F172A]">
                          {item.qty}x {item.name}
                        </div>
                        {item.note ? (
                          <div className="text-[11px] text-slate-500 mt-0.5">Ghi chú: {item.note}</div>
                        ) : null}
                      </div>
                      <span className="font-bold text-slate-700 tabular-nums shrink-0">
                        {(item.price * item.qty).toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 2 && trip.packageNote ? (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 text-xs text-blue-900 font-semibold">
                Ghi chú kiện hàng: {trip.packageNote}
              </div>
            ) : null}
          </>
        ) : (
          /* Step 4: Summary, Cash Collection & 1-5 Star Customer Rating */
          <div className="space-y-3 pt-1">
            <div className="bg-white border border-slate-200 rounded-3xl p-5 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#EBF3FF] text-[#0052CC] mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500">Chuyến đi hoàn tất · #{trip.id}</div>
                <h3 className="text-lg font-extrabold text-[#0F172A] mt-0.5">
                  Tổng kết & Thu tiền
                </h3>
              </div>

              {trip.paymentMethod === 'cash' ? (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-800">
                    <Banknote className="w-4 h-4" />
                    <span>Số tiền mặt cần thu của khách</span>
                  </div>
                  <div className="text-3xl font-extrabold text-[#0F172A] tabular-nums mt-1">
                    {trip.fare.toLocaleString('vi-VN')}đ
                  </div>
                </div>
              ) : (
                <div className="bg-[#EBF3FF] border border-[#0052CC]/30 rounded-2xl p-4">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#0052CC]">
                    <CreditCard className="w-4 h-4" />
                    <span>Đã thanh toán qua {trip.paymentLabel}</span>
                  </div>
                  <div className="text-2xl font-extrabold text-[#0052CC] tabular-nums mt-1">
                    +{trip.fare.toLocaleString('vi-VN')}đ
                  </div>
                  <div className="text-[11px] text-[#00419E] mt-1">
                    Không thu tiền mặt từ khách hàng
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-700 mb-2">
                  Đánh giá khách hàng ({starRating}/5 sao)
                </div>
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setStarRating(n)}
                      aria-label={`Đánh giá ${n} sao`}
                      className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-amber-50 transition-colors"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          n <= starRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Primary Action Button */}
      <div className="bg-white border-t border-slate-200 p-3.5 shrink-0">
        {step === 1 ? (
          <button
            type="button"
            onClick={onAdvanceStep}
            className="w-full min-h-[52px] bg-[#0052CC] hover:bg-[#0041A8] active:scale-[0.98] text-white font-extrabold text-sm rounded-2xl shadow-sm transition-all"
          >
            Tôi đã đến điểm đón
          </button>
        ) : step === 2 ? (
          <button
            type="button"
            onClick={onAdvanceStep}
            className="w-full min-h-[52px] bg-[#0052CC] hover:bg-[#0041A8] active:scale-[0.98] text-white font-extrabold text-sm rounded-2xl shadow-sm transition-all"
          >
            Đón khách / Đã lấy hàng
          </button>
        ) : step === 3 ? (
          <button
            type="button"
            onClick={onAdvanceStep}
            className="w-full min-h-[52px] bg-[#0F172A] hover:bg-slate-800 active:scale-[0.98] text-white font-extrabold text-sm rounded-2xl shadow-sm transition-all"
          >
            Hoàn thành chuyến đi
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onCompleteSummary(starRating)}
            className="w-full min-h-[52px] bg-[#0052CC] hover:bg-[#0041A8] active:scale-[0.98] text-white font-extrabold text-base rounded-2xl shadow-sm transition-all"
          >
            Xong
          </button>
        )}
      </div>

      {/* GoChat Quick Chat Drawer */}
      {drawer === 'chat' ? (
        <div className="absolute inset-0 z-50 bg-black/50 flex flex-col justify-end">
          <div className="bg-white rounded-t-3xl h-[75%] flex flex-col overflow-hidden animate-slide-up">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">GoChat · {trip.customerName}</h3>
                <p className="text-[11px] text-slate-500">Nhắn tin nhanh với khách hàng</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawer('none')}
                aria-label="Đóng chat"
                className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto driver-scroll p-3.5 space-y-2.5 bg-[#F8FAFC]">
              {chatMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'driver' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs font-medium ${
                      m.sender === 'driver'
                        ? 'bg-[#0052CC] text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-[#0F172A] rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 tabular-nums">{m.time}</span>
                </div>
              ))}
            </div>

            <div className="p-3 border-t border-slate-200 bg-white space-y-2">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {QUICK_CHAT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSendChat(preset)}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EBF3FF] border border-slate-200 text-[11px] font-semibold text-[#0F172A] transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhập tin nhắn gửi khách..."
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs outline-none focus:border-[#0052CC]"
                />
                <button
                  type="submit"
                  aria-label="Gửi tin nhắn"
                  className="w-11 h-11 rounded-xl bg-[#0052CC] text-white flex items-center justify-center shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      {/* Simulated Call Sheet */}
      {drawer === 'call' ? (
        <div className="absolute inset-0 z-50 bg-[#0F172A]/95 text-white flex flex-col items-center justify-between p-6 animate-slide-up">
          <div className="text-center mt-8">
            <div className="text-xs font-semibold text-blue-400">Cuộc gọi bảo mật GoNow</div>
            <h3 className="text-xl font-extrabold mt-2">{trip.customerName}</h3>
            <p className="text-sm text-slate-300 mt-1 tabular-nums">{trip.customerPhone}</p>
            <div className="text-base font-bold text-white/90 mt-4 tabular-nums">
              {formatTimer(callSec)}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDrawer('none')}
            className="w-16 h-16 rounded-full bg-[#DC2626] hover:bg-red-600 flex items-center justify-center shadow-xl mb-6"
            aria-label="Kết thúc cuộc gọi"
          >
            <PhoneOff className="w-7 h-7" />
          </button>
        </div>
      ) : null}

      {/* Safety Center Sheet */}
      {drawer === 'safety' ? (
        <div className="absolute inset-0 z-50 bg-black/50 flex flex-col justify-end">
          <div className="bg-white rounded-t-3xl p-4 space-y-3 animate-slide-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#DC2626]" />
                <h3 className="text-base font-extrabold text-[#0F172A]">Trung tâm An toàn</h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawer('none')}
                aria-label="Đóng trung tâm an toàn"
                className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onToast('Đã chia sẻ lộ trình trực tiếp cho người thân (mô phỏng).');
                setDrawer('none');
              }}
              className="w-full min-h-[52px] px-4 rounded-2xl border border-slate-200 flex items-center gap-3 text-left hover:bg-slate-50"
            >
              <Share2 className="w-5 h-5 text-[#0052CC] shrink-0" />
              <div>
                <div className="text-sm font-bold text-[#0F172A]">Chia sẻ hành trình trực tiếp</div>
                <div className="text-xs text-slate-500">Gửi liên kết GPS chuyến #{trip.id} cho người thân</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onToast('Đang kết nối khẩn cấp tới Đội Phản Ứng Nhanh GoNow & 113.');
                setDrawer('none');
              }}
              className="w-full min-h-[52px] px-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-left hover:bg-red-100"
            >
              <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0" />
              <div>
                <div className="text-sm font-extrabold text-red-800">Trợ giúp khẩn cấp (113 / SOS)</div>
                <div className="text-xs text-red-700">Gửi tín hiệu cảnh báo kèm vị trí hiện tại ngay lập tức</div>
              </div>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
