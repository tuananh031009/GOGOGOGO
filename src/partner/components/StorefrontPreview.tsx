import React, { useState } from 'react';
import { Clock, MapPin, Star, Store } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-[#EBF3FF] text-[#0052CC] ${className}`}>
        <Store className="h-8 w-8" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

interface StorefrontPreviewProps {
  storeName: string;
  district: string;
  address?: string;
  mainCat: string;
  prepMinutes?: number;
  openTime?: string;
  closeTime?: string;
  coverImg: string;
  promoBadge?: string;
  isOpen?: boolean;
}

export const StorefrontPreview: React.FC<StorefrontPreviewProps> = ({
  storeName,
  district,
  address,
  mainCat,
  prepMinutes = 15,
  openTime = '07:00',
  closeTime = '22:00',
  coverImg,
  promoBadge,
  isOpen = true
}) => {
  const displayName = storeName.trim() || 'Tên cửa hàng của bạn';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
      <div className="relative h-40 w-full bg-[#E2E8F0]">
        <SafeImage
          src={coverImg}
          alt={displayName}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span
            className={`rounded-md px-2 py-1 text-[11px] font-bold tracking-tight ${
              isOpen
                ? 'bg-[#0052CC] text-white'
                : 'bg-[#0F172A]/80 text-white'
            }`}
          >
            {isOpen ? 'Đang mở cửa' : 'Tạm ngưng'}
          </span>
        </div>
        {promoBadge ? (
          <div className="absolute bottom-3 left-3 rounded-md bg-[#E11D48] px-2 py-0.5 text-[11px] font-bold text-white">
            {promoBadge}
          </div>
        ) : null}
      </div>

      <div className="relative px-4 pb-4 pt-3">
        <div className="flex items-start gap-3">
          <div className="-mt-8 flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-white bg-[#0052CC] text-xl font-extrabold text-white shadow-sm">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="truncate text-[16px] font-extrabold text-[#0F172A]">
              {displayName}
            </h4>
            <p className="mt-0.5 truncate text-[12.5px] font-medium text-[#64748B]">
              {mainCat} · {district}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#F1F5F9] pt-3 text-[12px] text-[#475569] tabular-nums">
          <span className="inline-flex items-center gap-1 font-bold text-[#0F172A]">
            <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            4.9
          </span>
          <span className="text-[#CBD5E1]">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#0052CC]" />
            {prepMinutes} phút
          </span>
          <span className="text-[#CBD5E1]">·</span>
          <span>
            {openTime} – {closeTime}
          </span>
        </div>

        {address ? (
          <div className="mt-2 flex items-start gap-1.5 text-[12px] text-[#64748B]">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
            <span className="line-clamp-1">
              {address}, {district}, TP.HCM
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
};
