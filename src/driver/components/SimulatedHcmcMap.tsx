import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Minus, Navigation, Plus, Radio, Zap } from 'lucide-react';
import type { DriverOrder, HeatmapZone, LatLng, TripStep, VehicleType } from '../types';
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

const DEFAULT_HCMC_CENTER: LatLng = { lat: 10.7769, lng: 106.7009 };
const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const VOYAGER_FALLBACK_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

function coordsToLatLng(coords: { x: number; y: number }): LatLng {
  return {
    lat: Number((10.815 - (coords.y / 100) * 0.08).toFixed(6)),
    lng: Number((106.645 + (coords.x / 100) * 0.095).toFixed(6))
  };
}

function resolveZoneLatLng(zone: HeatmapZone): LatLng {
  return zone.latLng || coordsToLatLng({ x: zone.x, y: zone.y });
}

function resolveOrderPoints(order: DriverOrder): { pickup: LatLng; dropoff: LatLng } {
  return {
    pickup: order.pickupLatLng || coordsToLatLng(order.pickupCoords),
    dropoff: order.dropoffLatLng || coordsToLatLng(order.dropoffCoords)
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createDriverIcon(vehicle: VehicleType, online: boolean): L.DivIcon {
  const isBike = vehicle === 'bike';
  const vehicleSvg = isBike
    ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>`
    : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`;

  const bgColor = online ? '#0052CC' : '#475569';
  const pulseHtml = online
    ? `<span class="gn-driver-pulse" style="position:absolute;inset:-6px;border-radius:9999px;background:rgba(0,82,204,0.28);"></span>`
    : '';

  return L.divIcon({
    className: 'gn-driver-div-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `
      <div style="position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;">
        ${pulseHtml}
        <div style="position:relative;width:38px;height:38px;border-radius:9999px;background:${bgColor};color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.32);display:flex;align-items:center;justify-content:center;">
          ${vehicleSvg}
        </div>
      </div>
    `
  });
}

function createPinIcon(letter: 'A' | 'B'): L.DivIcon {
  const bg = letter === 'A' ? '#0052CC' : '#DC2626';
  return L.divIcon({
    className: 'gn-pin-div-icon',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `
      <div style="width:28px;height:28px;border-radius:9999px;background:${bg};color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(15,23,42,0.3);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;">
        ${letter}
      </div>
    `
  });
}

function createHeatmapIcon(zone: HeatmapZone, isSelected: boolean): L.DivIcon {
  const ring = isSelected ? 'box-shadow:0 0 0 3px rgba(234,88,12,0.35),0 3px 8px rgba(0,0,0,0.22);transform:scale(1.06);' : 'box-shadow:0 2px 6px rgba(0,0,0,0.2);';
  return L.divIcon({
    className: 'gn-heat-div-icon',
    iconSize: [54, 24],
    iconAnchor: [27, 12],
    html: `
      <div style="display:inline-flex;align-items:center;justify-content:center;gap:3px;padding:3px 8px;border-radius:8px;background:#EA580C;color:#ffffff;font-size:11px;font-weight:800;border:1.5px solid rgba(255,255,255,0.85);white-space:nowrap;cursor:pointer;${ring}">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c.7 3.1-1.3 5-2.6 6.6C8.1 10.2 7 11.7 7 14a5 5 0 0 0 10 0c0-2.7-1.4-5-3.4-6.7-.2 1.3-.9 2.2-1.9 2.7.5-2.3.9-4.5.3-8z"/></svg>
        <span>${escapeHtml(zone.label)}</span>
      </div>
    `
  });
}

async function fetchOsrmRoute(from: LatLng, to: LatLng, signal: AbortSignal): Promise<[number, number][] | null> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const data = await res.json();
    const coords = data?.routes?.[0]?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) return null;
    return coords.map((pt: [number, number]) => [pt[1], pt[0]]);
  } catch {
    return null;
  }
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
  const [driverLatLng, setDriverLatLng] = useState<LatLng>(DEFAULT_HCMC_CENTER);
  const [locating, setLocating] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);

  const activePoints = useMemo(() => (activeTrip ? resolveOrderPoints(activeTrip) : null), [activeTrip]);

  // Compute simulated/real driver position along trip steps 1 -> 4
  const displayedDriverLatLng = useMemo<LatLng>(() => {
    if (!activePoints) return driverLatLng;
    const { pickup, dropoff } = activePoints;
    if (tripStep === 1) {
      return {
        lat: Number((pickup.lat - 0.0048).toFixed(6)),
        lng: Number((pickup.lng - 0.0042).toFixed(6))
      };
    }
    if (tripStep === 2) return pickup;
    if (tripStep === 3) {
      return {
        lat: Number(((pickup.lat + dropoff.lat) / 2).toFixed(6)),
        lng: Number(((pickup.lng + dropoff.lng) / 2).toFixed(6))
      };
    }
    return dropoff;
  }, [activePoints, tripStep, driverLatLng]);

  // Initialize Leaflet OpenStreetMap instance once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [DEFAULT_HCMC_CENTER.lat, DEFAULT_HCMC_CENTER.lng],
      zoom: 14,
      zoomControl: false,
      attributionControl: true
    });

    let switched = false;
    let errCount = 0;
    const tileLayer = L.tileLayer(OSM_TILE_URL, {
      subdomains: 'abc',
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);

    tileLayer.on('tileerror', () => {
      errCount += 1;
      if (!switched && errCount >= 4) {
        switched = true;
        try {
          tileLayer.setUrl(VOYAGER_FALLBACK_URL);
        } catch {
          // ignore tile fallback errors
        }
      }
    });

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(el);

    window.setTimeout(() => map.invalidateSize({ animate: false }), 80);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      driverMarkerRef.current = null;
    };
  }, []);

  // Re-invalidate map size when switching between compact and full-height modes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const timer = window.setTimeout(() => map.invalidateSize({ animate: false }), 60);
    return () => window.clearTimeout(timer);
  }, [compact]);

  // Sync markers, heatmap circles, and OSRM real road route onto OpenStreetMap
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const abortController = new AbortController();

    // Update or create Driver live marker
    const driverIcon = createDriverIcon(vehicle, online);
    const driverLatLngTuple: [number, number] = [displayedDriverLatLng.lat, displayedDriverLatLng.lng];
    if (!driverMarkerRef.current) {
      driverMarkerRef.current = L.marker(driverLatLngTuple, { icon: driverIcon, zIndexOffset: 500 }).addTo(map);
    } else {
      driverMarkerRef.current.setLatLng(driverLatLngTuple);
      driverMarkerRef.current.setIcon(driverIcon);
    }

    if (!activeTrip || !activePoints) {
      // Idle map: render real-street surge heatmap zones around HCMC
      HEATMAP_ZONES.forEach((zone) => {
        const pt = resolveZoneLatLng(zone);
        const isSelected = selectedZone?.id === zone.id;

        const circle = L.circle([pt.lat, pt.lng], {
          radius: zone.radius * 9,
          color: isSelected ? '#EA580C' : '#F97316',
          weight: isSelected ? 1.5 : 1,
          opacity: isSelected ? 0.55 : 0.3,
          fillColor: '#F97316',
          fillOpacity: isSelected ? 0.24 : 0.14
        }).addTo(group);

        const badge = L.marker([pt.lat, pt.lng], {
          icon: createHeatmapIcon(zone, isSelected),
          zIndexOffset: isSelected ? 300 : 200
        }).addTo(group);

        const handleSelectZone = () => {
          setSelectedZone(zone);
          map.flyTo([pt.lat, pt.lng], Math.max(map.getZoom(), 14), { duration: 0.55 });
        };

        circle.on('click', handleSelectZone);
        badge.on('click', handleSelectZone);
      });

      return () => {
        abortController.abort();
      };
    }

    // Active Trip map: render Pickup A, Dropoff B, and real OSRM street routes
    const { pickup, dropoff } = activePoints;
    const pickupMarker = L.marker([pickup.lat, pickup.lng], {
      icon: createPinIcon('A'),
      zIndexOffset: 400
    }).addTo(group);
    pickupMarker.bindPopup(
      `<div style="font-size:12px;font-weight:700;color:#0F172A">Điểm đón (A)</div><div style="font-size:11px;color:#475569;margin-top:2px">${escapeHtml(activeTrip.pickupAddress)}</div>`
    );

    const dropoffMarker = L.marker([dropoff.lat, dropoff.lng], {
      icon: createPinIcon('B'),
      zIndexOffset: 400
    }).addTo(group);
    dropoffMarker.bindPopup(
      `<div style="font-size:12px;font-weight:700;color:#0F172A">Điểm trả (B)</div><div style="font-size:11px;color:#475569;margin-top:2px">${escapeHtml(activeTrip.dropoffAddress)}</div>`
    );

    // Draw immediate fallback lines while OSRM real road geometry loads
    const approachLine =
      tripStep === 1
        ? L.polyline(
            [
              [displayedDriverLatLng.lat, displayedDriverLatLng.lng],
              [pickup.lat, pickup.lng]
            ],
            {
              color: '#0284C7',
              weight: 3.5,
              dashArray: '6, 6',
              opacity: 0.9
            }
          ).addTo(group)
        : null;

    const mainRouteLine = L.polyline(
      [
        [pickup.lat, pickup.lng],
        [dropoff.lat, dropoff.lng]
      ],
      {
        color: '#0052CC',
        weight: 4.5,
        opacity: 0.92,
        lineJoin: 'round',
        lineCap: 'round'
      }
    ).addTo(group);

    const bounds = L.latLngBounds([
      [displayedDriverLatLng.lat, displayedDriverLatLng.lng],
      [pickup.lat, pickup.lng],
      [dropoff.lat, dropoff.lng]
    ]);
    map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15, animate: false });

    // Upgrade polylines to real HCMC OSRM street geometry
    void (async () => {
      const [mainRoad, approachRoad] = await Promise.all([
        fetchOsrmRoute(pickup, dropoff, abortController.signal),
        tripStep === 1 ? fetchOsrmRoute(displayedDriverLatLng, pickup, abortController.signal) : Promise.resolve(null)
      ]);

      if (abortController.signal.aborted) return;

      if (mainRoad) {
        mainRouteLine.setLatLngs(mainRoad);
        if (tripStep === 3 && driverMarkerRef.current && mainRoad.length >= 2) {
          const midPt = mainRoad[Math.floor(mainRoad.length / 2)];
          driverMarkerRef.current.setLatLng(midPt);
        }
      }
      if (approachLine && approachRoad) {
        approachLine.setLatLngs(approachRoad);
      }
    })();

    return () => {
      abortController.abort();
    };
  }, [activeTrip, activePoints, tripStep, online, vehicle, selectedZone, displayedDriverLatLng]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;

    if (activeTrip && activePoints) {
      const bounds = L.latLngBounds([
        [displayedDriverLatLng.lat, displayedDriverLatLng.lng],
        [activePoints.pickup.lat, activePoints.pickup.lng],
        [activePoints.dropoff.lat, activePoints.dropoff.lng]
      ]);
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
      return;
    }

    if (!navigator.geolocation) {
      map.flyTo([driverLatLng.lat, driverLatLng.lng], 15, { duration: 0.55 });
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const nextPt: LatLng = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6))
        };
        setDriverLatLng(nextPt);
        map.flyTo([nextPt.lat, nextPt.lng], 15, { duration: 0.6 });
      },
      () => {
        setLocating(false);
        map.flyTo([driverLatLng.lat, driverLatLng.lng], 15, { duration: 0.55 });
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 30000 }
    );
  };

  return (
    <div
      className={`gn-driver-leaflet relative w-full overflow-hidden bg-[#E9F0EC] select-none ${
        compact ? 'h-[205px] shrink-0 border-b border-slate-200' : 'flex-1 min-h-[340px]'
      }`}
    >
      {/* Interactive OpenStreetMap Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full z-0" />

      {/* Top Overlay: Heatmap info or Offline notice */}
      {!activeTrip ? (
        <div className="absolute top-3 left-3 right-3 z-[500] flex items-start justify-between gap-2 pointer-events-none">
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

          <div className="pointer-events-auto flex flex-col gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRecenter}
              aria-label="Định vị lại vị trí"
              title="Định vị lại vị trí"
              className="w-11 h-11 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-[#0F172A] hover:bg-slate-50 active:scale-95 transition-all"
            >
              <Crosshair className={`w-5 h-5 ${locating ? 'animate-spin text-[#0052CC]' : ''}`} />
            </button>
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn()}
                aria-label="Phóng to bản đồ"
                className="w-11 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:bg-slate-100 border-b border-slate-100"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut()}
                aria-label="Thu nhỏ bản đồ"
                className="w-11 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:bg-slate-100"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Căn giữa lộ trình"
          className="absolute top-2.5 right-2.5 z-[500] w-9 h-9 rounded-xl bg-white/95 border border-slate-200 shadow-sm flex items-center justify-center text-[#0F172A] hover:bg-slate-50 active:scale-95"
        >
          <Crosshair className="w-4 h-4" />
        </button>
      )}

      {/* Floating Quick Test Button when Online & Idle */}
      {online && !activeTrip ? (
        <div className="absolute bottom-4 left-3 right-3 z-[500] flex justify-center pointer-events-none">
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
