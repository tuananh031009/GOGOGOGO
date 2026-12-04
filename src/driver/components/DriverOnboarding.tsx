import React, { useState } from 'react';
import { ArrowLeft, Bike, Car, CheckCircle2, LogIn, ShieldCheck, Truck } from 'lucide-react';
import type { VehicleType } from '../types';
import { VEHICLE_LABELS } from '../data/mockHcmc';

interface DriverOnboardingProps {
  fbEmail: string | null;
  isAnonymous: boolean;
  onRegister: (data: {
    name: string;
    phone: string;
    vehicle: VehicleType;
    plate: string;
    model: string;
  }) => void;
  onSignIn: (email: string, password: string) => Promise<void>;
}

export const DriverOnboarding: React.FC<DriverOnboardingProps> = ({
  fbEmail,
  isAnonymous,
  onRegister,
  onSignIn
}) => {
  const [name, setName] = useState('Nguyễn Văn Tài');
  const [phone, setPhone] = useState('0909 123 456');
  const [vehicle, setVehicle] = useState<VehicleType>('bike');
  const [plate, setPlate] = useState(VEHICLE_LABELS.bike.defaultPlate);
  const [model, setModel] = useState(VEHICLE_LABELS.bike.defaultModel);

  const [showAuth, setShowAuth] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authErr, setAuthErr] = useState('');
  const [busy, setBusy] = useState(false);

  const handleVehiclePick = (v: VehicleType) => {
    setVehicle(v);
    setPlate(VEHICLE_LABELS[v].defaultPlate);
    setModel(VEHICLE_LABELS[v].defaultModel);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !plate.trim()) return;
    onRegister({ name, phone, vehicle, plate, model });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    setBusy(true);
    try {
      await onSignIn(email, password);
      setShowAuth(false);
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Đăng nhập thất bại. Kiểm tra email/mật khẩu.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] overflow-y-auto driver-scroll">
      <div className="bg-[#0052CC] text-white px-4 pt-4 pb-5 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <a
            href="/index.html"
            className="sm:hidden inline-flex items-center gap-1 text-xs font-semibold text-white/90 py-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Trang khách</span>
          </a>
          <span className="text-xs font-semibold text-white/90">
            {isAnonymous || !fbEmail ? 'Phiên tài khoản thiết bị' : fbEmail}
          </span>
          <button
            type="button"
            onClick={() => setShowAuth((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-bold bg-white/15 hover:bg-white/25 px-2.5 py-1.5 rounded-lg transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{showAuth ? 'Đóng' : 'Đổi tài khoản'}</span>
          </button>
        </div>

        <h1 className="text-xl font-extrabold tracking-tight leading-snug">
          GoNow Driver
        </h1>
        <p className="text-xs text-white/90 mt-1">
          Lưu 1 hồ sơ tài xế chính trên tài khoản · Đổi xe linh hoạt bất kỳ lúc nào
        </p>
      </div>

      <div className="p-4 space-y-4">
        {showAuth ? (
          <form onSubmit={handleLogin} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
            <h2 className="text-sm font-bold text-[#0F172A]">Đăng nhập tài khoản GoNow</h2>
            <p className="text-xs text-slate-500">
              Dùng chung email/mật khẩu GoNow để đồng bộ hồ sơ tài xế giữa các thiết bị.
            </p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (vd: taixe@gmail.com)"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:border-[#0052CC] outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu (tối thiểu 6 ký tự)"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:border-[#0052CC] outline-none"
            />
            {authErr ? <p className="text-xs font-semibold text-red-600">{authErr}</p> : null}
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] bg-[#0F172A] text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-60"
            >
              {busy ? 'Đang đăng nhập...' : 'Đăng nhập tài khoản'}
            </button>
          </form>
        ) : null}

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3.5">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Thiết lập hồ sơ Tài xế chính</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hồ sơ này gắn với tài khoản hiện tại và tự nhận đơn realtime từ toàn hệ thống.
            </p>
          </div>

          <div className="space-y-2.5">
            <label className="block">
              <span className="text-xs font-bold text-slate-700 block mb-1">Họ và tên tài xế</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Nguyễn Văn Tài"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:border-[#0052CC] outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-slate-700 block mb-1">Số điện thoại liên hệ</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="VD: 0909 123 456"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:border-[#0052CC] outline-none tabular-nums"
              />
            </label>

            <div>
              <span className="text-xs font-bold text-slate-700 block mb-1.5">Phương tiện hoạt động mặc định</span>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'bike', label: 'Xe máy', icon: Bike },
                  { id: 'car4', label: 'Ô tô 4 chỗ', icon: Car },
                  { id: 'car7', label: 'Ô tô 7 chỗ', icon: Truck }
                ] as const).map((item) => {
                  const Icon = item.icon;
                  const active = vehicle === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleVehiclePick(item.id)}
                      className={`min-h-[58px] rounded-xl border p-2 flex flex-col items-center justify-center gap-1 text-xs font-bold transition-colors ${
                        active
                          ? 'bg-[#EBF3FF] border-[#0052CC] text-[#0052CC]'
                          : 'bg-[#F8FAFC] border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-xs font-bold text-slate-700 block mb-1">Biển số xe</span>
                <input
                  type="text"
                  required
                  value={plate}
                  onChange={(e) => setPlate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:border-[#0052CC] outline-none font-semibold"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-slate-700 block mb-1">Dòng xe</span>
                <input
                  type="text"
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:border-[#0052CC] outline-none"
                />
              </label>
            </div>
          </div>

          <div className="flex items-start gap-2.5 bg-[#EBF3FF] border border-[#0052CC]/30 rounded-xl p-3 text-xs text-[#00419E]">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Tài khoản được kích hoạt tức thì ở chế độ đối tác GoNow Driver và đồng bộ realtime với khách hàng.
            </span>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] bg-[#0052CC] hover:bg-[#0041A8] active:scale-[0.99] text-white font-extrabold text-sm rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Lưu hồ sơ & Bắt đầu chạy xe</span>
          </button>
        </form>
      </div>
    </div>
  );
};
