import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

interface MobilePhoneFrameProps {
  children: React.ReactNode;
  toast: string;
}

export const MobilePhoneFrame: React.FC<MobilePhoneFrameProps> = ({ children, toast }) => {
  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] flex flex-col items-center justify-center sm:py-4 sm:px-4">
      {/* Desktop helper bar outside the 9:16 frame for seamless navigation to Customer / Admin */}
      <div className="hidden sm:flex items-center justify-between w-full max-w-[405px] mb-2.5 px-1 text-xs font-semibold text-slate-600">
        <a
          href="/index.html"
          className="inline-flex items-center gap-1.5 hover:text-[#0052CC] transition-colors py-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Trang khách GoNow</span>
        </a>
        <div className="inline-flex items-center gap-1.5 text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0052CC]" />
          <span>GoNow Driver · 9:16</span>
        </div>
        <a
          href="/admin.html"
          className="hover:text-[#0052CC] transition-colors py-1"
        >
          Admin
        </a>
      </div>

      {/* Standard 9:16 mobile device frame on desktop, full viewport on mobile */}
      <div
        className="relative w-full h-[100dvh] sm:w-[405px] sm:h-[720px] sm:max-h-[calc(100dvh-64px)] sm:aspect-[9/16] bg-[#F8FAFC] sm:rounded-[38px] sm:border-[8px] sm:border-[#0F172A] sm:shadow-[0_24px_60px_rgba(15,23,42,0.22)] flex flex-col overflow-hidden"
      >
        {/* Subtle speaker/camera notch bar on desktop frame */}
        <div className="hidden sm:flex items-center justify-center pt-2 pb-1 bg-white shrink-0 border-b border-slate-100">
          <div className="w-20 h-1.5 rounded-full bg-slate-200" />
        </div>

        <div className="relative flex-1 flex flex-col min-h-0 overflow-hidden">
          {children}

          {toast ? (
            <div
              role="status"
              className="pointer-events-none absolute top-3 left-3 right-3 z-50 flex justify-center"
            >
              <div className="bg-[#0F172A] text-white text-xs font-semibold px-4 py-2.5 rounded-2xl shadow-lg text-center max-w-[92%]">
                {toast}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
