import React, { useState } from 'react';
import { Bike, Car, Check, LogOut, Package, Star, Truck, UserCheck, Utensils, Zap } from 'lucide-react';
import type { DriverProfile, ServiceCategory, VehicleType } from '../types';
import { VEHICLE_LABELS } from '../data/mockHcmc';

interface AccountTabProps {
  profile: DriverProfile;
  fbEmail: string | null;
  isAnonymous: boolean;
  syncNote: string;
  onSwitchVehicle: (vehicle: VehicleType) => void;
  onUpdateVehicleDetails: (plate: string, model: string) => void;
  onToggleAutoAccept: () => void;
  onToggleService: (category: ServiceCategory) => void;
  onSignOut: () => Promise<void>;
}

export const AccountTab: React.FC<AccountTabProps> = ({
  profile,
  fbEmail,
  isAnonymous,
  syncNote,
  onSwitchVehicle,
  onUpdateVehicleDetails,
  onToggleAutoAccept,
  onToggleService,
  onSignOut
}) => {
  const activeSpec = profile.vehicles[profile.activeVehicle];
  const [editingVehicle, setEditingVehicle] = useState(false);
  const [plateInput, setPlateInput] = useState(activeSpec.plate);
  const [modelInput, setModelInput] = useState(activeSpec.model);

  const handleSelectVehicle = (v: VehicleType) => {
    onSwitchVehicle(v);
    setPlateInput(profile.vehicles[v].plate);
    setModelInput(profile.vehicles[v].model);
    setEditingVehicle(false);
  };

  const handleSaveVehicleDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plateInput.trim() || !modelInput.trim()) return;
    onUpdateVehicleDetails(plateInput, modelInput);
    setEditingVehicle(false);
  };

  return (
    <div className="flex-1 overflow-y-auto driver-scroll p-3.5 space-y-3.5 bg-[#F8FAFC]">
      {/* Primary Profile Card (1 profile stored per account) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#0052CC] text-white font-extrabold text-lg flex items-center justify-center shrink-0">
              {profile.name.trim().charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-base font-extrabold text-[#0F172A] truncate">
                {profile.name}
              </div>
              <div className="text-xs text-slate-600 tabular-nums mt-0.5">
                {profile.phone} · ID {profile.id}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                <span className="inline-flex items-center gap-0.5 font-bold text-[#0F172A] tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {profile.rating.toFixed(2)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {isAnonymous || !fbEmail ? 'Hồ sơ chính trên tài khoản' : fbEmail}
                </span>
              </div>
            </div>
          </div>
          <UserCheck className="w-5 h-5 text-[#0052CC] shrink-0" />
        </div>

        {syncNote ? (
          <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            {syncNote}
          </div>
        ) : null}
      </div>

      {/* Flexible Vehicle Switcher on 1 Profile */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-[#0F172A]">Phương tiện hoạt động</h3>
            <p className="text-xs text-slate-500">Đổi loại xe linh hoạt trên cùng 1 hồ sơ tài xế</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlateInput(activeSpec.plate);
              setModelInput(activeSpec.model);
              setEditingVehicle((v) => !v);
            }}
            className="text-xs font-bold text-[#0052CC] py-1 px-2"
          >
            {editingVehicle ? 'Đóng' : 'Sửa biển số'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {([
            { id: 'bike', label: 'Xe máy', icon: Bike },
            { id: 'car4', label: 'Ô tô 4 chỗ', icon: Car },
            { id: 'car7', label: 'Ô tô 7 chỗ', icon: Truck }
          ] as const).map((item) => {
            const Icon = item.icon;
            const active = profile.activeVehicle === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectVehicle(item.id)}
                className={`min-h-[60px] rounded-xl border p-2 flex flex-col items-center justify-center gap-1 text-xs font-bold transition-colors ${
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

        {editingVehicle ? (
          <form onSubmit={handleSaveVehicleDetails} className="pt-2 border-t border-slate-100 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={plateInput}
                onChange={(e) => setPlateInput(e.target.value)}
                placeholder="Biển số"
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-[#F8FAFC] outline-none focus:border-[#0052CC]"
              />
              <input
                type="text"
                required
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                placeholder="Dòng xe"
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-[#F8FAFC] outline-none focus:border-[#0052CC]"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[40px] rounded-xl bg-[#0F172A] text-white text-xs font-bold"
            >
              Lưu thông tin {VEHICLE_LABELS[profile.activeVehicle].short}
            </button>
          </form>
        ) : (
          <div className="bg-[#F8FAFC] rounded-xl px-3 py-2.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">{activeSpec.model}</span>
            <span className="font-extrabold text-[#0F172A] tabular-nums">{activeSpec.plate}</span>
          </div>
        )}
      </div>

      {/* Dispatch Settings */}
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        <div className="p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Zap className="w-4 h-4 text-[#0052CC] shrink-0" />
            <div>
              <div className="text-sm font-bold text-[#0F172A]">Tự động nhận chuyến</div>
              <div className="text-xs text-slate-500">Tự động chấp nhận sau 1.5 giây khi đơn nổ</div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.autoAccept}
            onClick={onToggleAutoAccept}
            className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
              profile.autoAccept ? 'bg-[#0052CC]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                profile.autoAccept ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-3.5 space-y-2.5">
          <div className="text-xs font-extrabold text-slate-600">Loại dịch vụ đang nhận</div>
          <div className="space-y-2">
            {([
              {
                id: 'ride',
                label: profile.activeVehicle === 'bike' ? 'Chở khách (GoBike)' : 'Chở khách (GoCar)',
                icon: Car
              },
              { id: 'food', label: 'Giao đồ ăn (GoFood)', icon: Utensils },
              { id: 'express', label: 'Giao hàng nhanh (GoExpress)', icon: Package }
            ] as const).map((svc) => {
              const Icon = svc.icon;
              const enabled = profile.enabledServices[svc.id];
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => onToggleService(svc.id)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs font-bold hover:bg-slate-50 transition-colors"
                >
                  <span className="flex items-center gap-2 text-[#0F172A]">
                    <Icon className="w-4 h-4 text-slate-600" />
                    <span>{svc.label}</span>
                  </span>
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                      enabled ? 'bg-[#0052CC] text-white' : 'bg-slate-200 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sign out / Switch Account */}
      <button
        type="button"
        onClick={() => void onSignOut()}
        className="w-full min-h-[48px] bg-white border border-red-200 hover:bg-red-50 text-red-700 font-extrabold text-xs rounded-2xl flex items-center justify-center gap-2 transition-colors"
      >
        <LogOut className="w-4 h-4" />
        <span>Đổi tài khoản / Đăng xuất</span>
      </button>
    </div>
  );
};
