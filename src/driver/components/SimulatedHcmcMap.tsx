import React, { useState } from 'react';
import { Bike, Car, Crosshair, Flame, Navigation, Radio, Zap } from 'lucide-react';
import type { DriverOrder, HeatmapZone, TripStep, VehicleType } from '../types';
import { HEATMAP_ZONES } from '../data/mockHcmc';

interface SimulatedHcmcMapProps {
  online: boolean;
  vehicle: VehicleType;
  openOrdersCount: number;
  activeTrip: DriverOrder | null;
  tripStep?: TripStep;
  onSimulateOrder: () => void;
  compact?: boolean;
}

export const SimulatedHcmcMap: React.FC<SimulatedHcmcMapProps> = ({
  online,
  vehicle,
  openOrdersCount,
  activeTrip,
  tripStep,
  onSimulateOrder,
  compact = false
}) => {
  const [selectedZone, setSelectedZone] = useState<HeatmapZone | null>(HEATMAP_ZONES[0]);
  const [centeredCount, setCenteredCount] = useState(0);

  // Driver coordinate animates along trip route depending on step
  const driverPos = activeTrip
    ? tripStep === 1
      ? { x: 36, y: 60 }
      : tripStep === 2
        ? activeTrip.pickupCoords
        : tripStep === 3
          ? {
              x: Math.round((activeTrip.pickupCoords.x + activeTrip.dropoffCoords.x) / 2),
              y: Math.round((activeTrip.pickupCoords.y + activeTrip.dropoffCoords.y) / 2)
            }
          : activeTrip.dropoffCoords
    : { x: 46 + (centeredCount % 2 === 0 ? 0 : 1), y: 54 };

  const VehicleIcon = vehicle === 'bike' ? Bike : Car;

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#E9F0EC] select-none ${
        compact ? 'h-[205px] shrink-0 border-b border-slate-200' : 'flex-1 min-h-[340px]'
      }`}
    >
      {/* Simulated HCMC Vector Street Grid & Saigon River */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <rect width="100" height="100" fill="#EDF2EF" />

        {/* Urban blocks */}
        <rect x="6" y="10" width="16" height="14" rx="2" fill="#E1E8E4" />
        <rect x="28" y="8" width="18" height="16" rx="2" fill="#E1E8E4" />
        <rect x="53" y="10" width="16" height="12" rx="2" fill="#E1E8E4" />
        <rect x="10" y="34" width="14" height="18" rx="2" fill="#E1E8E4" />
        <rect x="31" y="32" width="18" height="16" rx="2" fill="#DCE6E0" />
        <rect x="55" y="35" width="14" height="18" rx="2" fill="#E1E8E4" />
        <rect x="12" y="60" width="20" height="18" rx="2" fill="#E1E8E4" />
        <rect x="39" y="62" width="18" height="16" rx="2" fill="#E1E8E4" />

        {/* Saigon River curve */}
        <path
          d="M 88 0 C 78 24, 92 46, 80 72 C 74 84, 82 94, 86 100 L 100 100 L 100 0 Z"
          fill="#CBE4F5"
        />

        {/* Major HCMC arterial roads */}
        <path d="M 0 28 L 85 26" stroke="#FFFFFF" strokeWidth="2.4" />
        <path d="M 0 54 L 82 56" stroke="#FFFFFF" strokeWidth="2.8" />
        <path d="M 0 78 L 78 74" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M 24 0 L 26 100" stroke="#FFFFFF" strokeWidth="2.2" />
        <path d="M 50 0 L 52 100" stroke="#FFFFFF" strokeWidth="2.8" />
        <path d="M 70 0 L 66 100" stroke="#FFFFFF" strokeWidth="1.8" />
        <path d="M 10 10 L 76 76" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="1.5 1.5" />

        {/* Route Path during Active Trip */}
        {activeTrip ? (
          <>
            <line
              x1={driverPos.x}
              y1={driverPos.y}
              x2={activeTrip.pickupCoords.x}
              y2={activeTrip.pickupCoords.y}
              stroke="#0284C7"
              strokeWidth="1.6"
              strokeDasharray="2 1.5"
            />
            <line
              x1={activeTrip.pickupCoords.x}
              y1={activeTrip.pickupCoords.y}
              x2={activeTrip.dropoffCoords.x}
              y2={activeTrip.dropoffCoords.y}
              stroke="#0052CC"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        ) : null}
      </svg>

      {/* Street / District labels */}
      <div className="pointer-events-none absolute top-[21%] left-[8%] text-[10px] font-bold text-slate-500">
        Tân Bình
      </div>
      <div className="pointer-events-none absolute top-[50%] left-[38%] text-[10px] font-bold text-slate-600">
        Đ. Nguyễn Huệ, Q.1
      </div>
      <div className="pointer-events-none absolute top-[72%] left-[42%] text-[10px] font-bold text-slate-500">
        Quận 7
      </div>

      {/* Surge Heatmap Zones (only on idle waiting map) */}
      {!activeTrip
        ? HEATMAP_ZONES.map((zone) => {
            const isSelected = selectedZone?.id === zone.id;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => setSelectedZone(zone)}
                style={{
                  left: `${zone.x}%`,
                  top: `${zone.y}%`,
                  width: `${zone.radius * 2}px`,
                  height: `${zone.radius * 2}px`
                }}
                aria-label={`Vùng nhu cầu cao ${zone.area} hệ số ${zone.label}`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center transition-transform active:scale-95 ${
                  isSelected ? 'scale-105' : ''
                }`}
              >
                <span
                  className="absolute inset-0 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(239,68,68,0.34) 0%, rgba(249,115,22,0.22) 55%, rgba(249,115,22,0.03) 100%)'
                  }}
                />
                <span className="relative bg-[#EA580C] text-white text-[11px] font-extrabold px-2 py-0.5 rounded-md shadow-sm tabular-nums flex items-center gap-0.5 border border-white/60">
                  <Flame className="w-3 h-3" />
                  {zone.label}
                </span>
              </button>
            );
          })
        : null}

      {/* Pickup & Dropoff Markers during active trip */}
      {activeTrip ? (
        <>
          <div
            style={{ left: `${activeTrip.pickupCoords.x}%`, top: `${activeTrip.pickupCoords.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
          >
            <div className="w-6 h-6 rounded-full bg-[#0052CC] text-white border-2 border-white shadow-md flex items-center justify-center text-[10px] font-extrabold">
              A
            </div>
          </div>
          <div
            style={{ left: `${activeTrip.dropoffCoords.x}%`, top: `${activeTrip.dropoffCoords.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
          >
            <div className="w-6 h-6 rounded-full bg-[#DC2626] text-white border-2 border-white shadow-md flex items-center justify-center text-[10px] font-extrabold">
              B
            </div>
          </div>
        </>
      ) : null}

      {/* Driver Live Marker */}
      <div
        style={{ left: `${driverPos.x}%`, top: `${driverPos.y}%` }}
        className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-out z-10"
      >
        <div className="relative flex items-center justify-center">
          {online ? (
            <span className="absolute w-12 h-12 rounded-full bg-[#0052CC]/20" />
          ) : null}
          <div
            className={`w-10 h-10 rounded-full border-2 border-white shadow-lg flex items-center justify-center ${
              online ? 'bg-[#0052CC] text-white' : 'bg-slate-600 text-white'
            }`}
          >
            <VehicleIcon className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Top Overlay: Heatmap info or Offline notice */}
      {!activeTrip ? (
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
          {online ? (
            <div className="pointer-events-auto bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl px-3 py-2 shadow-sm max-w-[78%]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <Navigation className="w-3.5 h-3.5 text-[#0052CC] shrink-0" />
                <span className="truncate">
                  {selectedZone ? `${selectedZone.area} · ${selectedZone.label}` : 'TP.HCM · Sẵn sàng'}
                </span>
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5 tabular-nums flex items-center gap-1.5">
                <Radio className="w-3 h-3 text-[#0052CC]" />
                <span>
                  {openOrdersCount > 0
                    ? `Đang có ${openOrdersCount} đơn thực tế chờ nhận`
                    : 'Đang quét đơn realtime quanh khu vực'}
                </span>
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto bg-[#0F172A]/90 text-white rounded-xl px-3 py-2 shadow-sm text-xs font-semibold">
              Đang ngoại tuyến · Gạt Trực tuyến để nhận chuyến
            </div>
          )}

          <button
            type="button"
            onClick={() => setCenteredCount((c) => c + 1)}
            aria-label="Định vị lại vị trí"
            className="pointer-events-auto w-11 h-11 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-[#0F172A] hover:bg-slate-50 active:scale-95 transition-all"
          >
            <Crosshair className="w-5 h-5" />
          </button>
        </div>
      ) : null}

      {/* Floating Quick Test Button when Online & Idle */}
      {online && !activeTrip ? (
        <div className="absolute bottom-3.5 left-3 right-3 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={onSimulateOrder}
            className="pointer-events-auto min-h-[44px] px-4 py-2.5 rounded-full bg-[#0F172A] hover:bg-slate-800 active:scale-[0.97] text-white text-xs font-extrabold shadow-lg flex items-center gap-2 transition-all"
          >
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Giả lập nổ đơn mới</span>
          </button>
        </div>
      ) : null}
    </div>
  );
};
