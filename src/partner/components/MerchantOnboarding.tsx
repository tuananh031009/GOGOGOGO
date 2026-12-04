import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Image as ImageIcon,
  Landmark,
  ShieldCheck,
  Store,
  Upload
} from 'lucide-react';
import { OnboardingStep, PartnerStore, StoreDraft } from '../types';
import {
  BANK_OPTIONS,
  COVER_PRESETS,
  CUISINE_CATEGORIES,
  HCMC_DISTRICTS
} from '../data/merchantPresets';
import { StorefrontPreview } from './StorefrontPreview';

interface MerchantOnboardingProps {
  partners: PartnerStore[];
  onSelectPartner: (id: string) => void;
  onCreateStore: (draft: StoreDraft) => void;
}

const INITIAL_DRAFT: StoreDraft = {
  storeName: '',
  owner: '',
  phone: '',
  email: '',
  district: 'Quận 1',
  address: '',
  mainCat: 'Cơm',
  businessType: 'restaurant',
  openTime: '07:00',
  closeTime: '22:00',
  prepMinutes: 15,
  coverImg: '/images/hero/1.jpg',
  promoBadge: 'Giảm 20% món đầu',
  bankName: 'Vietcombank',
  bankAccount: '',
  docFileName: '',
  seedStarterMenu: true
};

const BUSINESS_TYPES: Array<{ id: StoreDraft['businessType']; title: string; desc: string }> = [
  { id: 'restaurant', title: 'Quán ăn / Nhà hàng độc lập', desc: '1 chi nhánh phục vụ tại chỗ & giao đi' },
  { id: 'chain', title: 'Chuỗi cửa hàng', desc: 'Thương hiệu có nhiều chi nhánh' },
  { id: 'home_kitchen', title: 'Bếp gia đình / Online', desc: 'Bán mang về & giao qua GoNow' }
];

export const MerchantOnboarding: React.FC<MerchantOnboardingProps> = ({
  partners,
  onSelectPartner,
  onCreateStore
}) => {
  const [step, setStep] = useState<OnboardingStep>(1);
  const [draft, setDraft] = useState<StoreDraft>(INITIAL_DRAFT);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const updateField = <K extends keyof StoreDraft>(key: K, value: StoreDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleNext = () => {
    if (step === 1) {
      if (!draft.storeName.trim()) {
        setErrorMsg('Vui lòng nhập tên cửa hàng hoặc thương hiệu.');
        return;
      }
      if (!draft.owner.trim()) {
        setErrorMsg('Vui lòng nhập họ tên người đại diện.');
        return;
      }
      if (!draft.phone.trim() || draft.phone.replace(/\D/g, '').length < 9) {
        setErrorMsg('Vui lòng nhập số điện thoại liên hệ hợp lệ.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!draft.address.trim()) {
        setErrorMsg('Vui lòng nhập địa chỉ số nhà, tên đường của quán.');
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.storeName.trim() || !draft.owner.trim() || !draft.phone.trim()) {
      setStep(1);
      setErrorMsg('Vui lòng hoàn tất thông tin bắt buộc ở Bước 1.');
      return;
    }
    onCreateStore(draft);
  };

  const stepsMeta = [
    { num: 1 as OnboardingStep, label: 'Thông tin quán' },
    { num: 2 as OnboardingStep, label: 'Địa chỉ & Giờ bán' },
    { num: 3 as OnboardingStep, label: 'Hình ảnh & Duyệt' }
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0052CC] text-white">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[16px] font-extrabold tracking-tight text-[#0F172A]">
                  GoNow Merchant
                </span>
                <span className="hidden rounded bg-[#EBF3FF] px-1.5 py-0.5 text-[11px] font-bold text-[#0052CC] sm:inline-block">
                  Partner Portal
                </span>
              </div>
              <p className="text-[11.5px] font-medium text-[#64748B]">
                Đăng ký & vận hành gian hàng GoNow Food
              </p>
            </div>
          </div>

          <a
            href="/index.html"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13px] font-bold text-[#334155] transition hover:bg-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" />
            Trang khách hàng
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Existing stores quick switcher */}
        {partners.length > 0 && (
          <section className="mb-6 rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-extrabold text-[#0F172A]">
                  Cửa hàng đã đăng ký ({partners.length})
                </h2>
                <p className="text-[12.5px] text-[#64748B]">
                  Chọn một gian hàng để vào trung tâm quản lý đơn hàng và thực đơn
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {partners.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPartner(p.id)}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-left transition hover:border-[#0052CC] hover:bg-[#EBF3FF]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0052CC] text-[15px] font-extrabold text-white">
                      {p.storeName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-bold text-[#0F172A]">
                        {p.storeName}
                      </div>
                      <div className="truncate text-[12px] text-[#64748B]">
                        {p.district} · {p.mainCat}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-[#0052CC]" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Main Onboarding Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Step-by-step Store Registration */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-7">
              <div className="mb-6 border-b border-[#F1F5F9] pb-5">
                <span className="text-[12px] font-bold uppercase tracking-wider text-[#0052CC]">
                  Thiết lập cửa hàng mới
                </span>
                <h1 className="mt-1 text-[22px] font-extrabold tracking-tight text-[#0F172A] sm:text-[24px]">
                  Mở gian hàng trên GoNow Food
                </h1>
                <p className="mt-1 text-[13.5px] text-[#64748B]">
                  Hoàn tất 3 bước dưới đây để xuất hiện trên bản đồ ăn uống GoNow và nhận đơn ngay.
                </p>

                {/* Stepper */}
                <div className="mt-5 grid grid-cols-3 gap-2">
                  {stepsMeta.map((s) => {
                    const isDone = step > s.num;
                    const isActive = step === s.num;
                    return (
                      <button
                        key={s.num}
                        type="button"
                        onClick={() => {
                          if (s.num < step) setStep(s.num);
                        }}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                          isActive
                            ? 'border-[#0052CC] bg-[#EBF3FF]'
                            : isDone
                            ? 'border-[#BFDBFE] bg-white'
                            : 'border-[#E2E8F0] bg-[#F8FAFC]'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold tabular-nums ${
                            isActive || isDone
                              ? 'bg-[#0052CC] text-white'
                              : 'bg-[#E2E8F0] text-[#64748B]'
                          }`}
                        >
                          {isDone ? <Check className="h-3.5 w-3.5" /> : s.num}
                        </span>
                        <span
                          className={`truncate text-[12.5px] font-bold ${
                            isActive ? 'text-[#0052CC]' : 'text-[#475569]'
                          }`}
                        >
                          {s.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMsg ? (
                <div className="mb-5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-semibold text-[#B91C1C]">
                  {errorMsg}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-5">
                {step === 1 && (
                  <div className="animate-fade-in space-y-5">
                    <div>
                      <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                        Tên cửa hàng hiển thị cho khách *
                      </label>
                      <input
                        type="text"
                        value={draft.storeName}
                        onChange={(e) => updateField('storeName', e.target.value)}
                        placeholder="VD: Cơm Tấm Sài Gòn 1998 - Nguyễn Trãi"
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] text-[#0F172A] outline-none transition focus:border-[#0052CC] focus:ring-4 focus:ring-[#0052CC]/10"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                        Mô hình kinh doanh
                      </label>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {BUSINESS_TYPES.map((bt) => {
                          const selected = draft.businessType === bt.id;
                          return (
                            <button
                              key={bt.id}
                              type="button"
                              onClick={() => updateField('businessType', bt.id)}
                              className={`rounded-xl border p-3 text-left transition ${
                                selected
                                  ? 'border-[#0052CC] bg-[#EBF3FF]'
                                  : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                              }`}
                            >
                              <Building2
                                className={`h-4 w-4 ${
                                  selected ? 'text-[#0052CC]' : 'text-[#64748B]'
                                }`}
                              />
                              <div className="mt-1.5 text-[13px] font-bold text-[#0F172A]">
                                {bt.title}
                              </div>
                              <div className="mt-0.5 text-[11.5px] leading-snug text-[#64748B]">
                                {bt.desc}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                        Danh mục ẩm thực chính *
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {CUISINE_CATEGORIES.map((cat) => {
                          const active = draft.mainCat === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => updateField('mainCat', cat)}
                              className={`rounded-lg border px-3 py-2 text-[13px] font-semibold transition ${
                                active
                                  ? 'border-[#0052CC] bg-[#0052CC] text-white'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#CBD5E1]'
                              }`}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                          Họ tên chủ quán / Người đại diện *
                        </label>
                        <input
                          type="text"
                          value={draft.owner}
                          onChange={(e) => updateField('owner', e.target.value)}
                          placeholder="VD: Nguyễn Minh Anh"
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] outline-none transition focus:border-[#0052CC] focus:ring-4 focus:ring-[#0052CC]/10"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                          Số điện thoại nhận đơn *
                        </label>
                        <input
                          type="tel"
                          value={draft.phone}
                          onChange={(e) => updateField('phone', e.target.value)}
                          placeholder="VD: 0908 111 222"
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] tabular-nums outline-none transition focus:border-[#0052CC] focus:ring-4 focus:ring-[#0052CC]/10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                        Email nhận đối soát doanh thu
                      </label>
                      <input
                        type="email"
                        value={draft.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="VD: quananh@domain.com (Không bắt buộc)"
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] outline-none transition focus:border-[#0052CC] focus:ring-4 focus:ring-[#0052CC]/10"
                      />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="animate-fade-in space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                          Quận / Khu vực TP.HCM *
                        </label>
                        <select
                          value={draft.district}
                          onChange={(e) => updateField('district', e.target.value)}
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] outline-none transition focus:border-[#0052CC] focus:ring-4 focus:ring-[#0052CC]/10"
                        >
                          {HCMC_DISTRICTS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                          Thời gian chuẩn bị món trung bình
                        </label>
                        <select
                          value={draft.prepMinutes}
                          onChange={(e) => updateField('prepMinutes', Number(e.target.value))}
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] tabular-nums outline-none transition focus:border-[#0052CC] focus:ring-4 focus:ring-[#0052CC]/10"
                        >
                          <option value={10}>10 phút (Nhanh)</option>
                          <option value={15}>15 phút (Tiêu chuẩn)</option>
                          <option value={20}>20 phút</option>
                          <option value={30}>30 phút (Món chế biến kỹ)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                        Địa chỉ chi tiết (Số nhà, tên đường) *
                      </label>
                      <input
                        type="text"
                        value={draft.address}
                        onChange={(e) => updateField('address', e.target.value)}
                        placeholder="VD: 145 Nguyễn Trãi, Phường Bến Thành"
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] outline-none transition focus:border-[#0052CC] focus:ring-4 focus:ring-[#0052CC]/10"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold text-[#334155]">
                          <Clock className="h-3.5 w-3.5 text-[#0052CC]" />
                          Giờ mở cửa
                        </label>
                        <input
                          type="time"
                          value={draft.openTime}
                          onChange={(e) => updateField('openTime', e.target.value)}
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] tabular-nums outline-none transition focus:border-[#0052CC]"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold text-[#334155]">
                          <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                          Giờ đóng cửa
                        </label>
                        <input
                          type="time"
                          value={draft.closeTime}
                          onChange={(e) => updateField('closeTime', e.target.value)}
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] tabular-nums outline-none transition focus:border-[#0052CC]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                        Nhãn ưu đãi nổi bật trên thẻ quán
                      </label>
                      <input
                        type="text"
                        value={draft.promoBadge}
                        onChange={(e) => updateField('promoBadge', e.target.value)}
                        placeholder="VD: Giảm 20% món đầu"
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] outline-none transition focus:border-[#0052CC]"
                      />
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="animate-fade-in space-y-5">
                    <div>
                      <label className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-[#334155]">
                        <ImageIcon className="h-4 w-4 text-[#0052CC]" />
                        Chọn ảnh bìa gian hàng
                      </label>
                      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                        {COVER_PRESETS.map((preset) => {
                          const active = draft.coverImg === preset.url;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => updateField('coverImg', preset.url)}
                              className={`overflow-hidden rounded-xl border-2 text-left transition ${
                                active ? 'border-[#0052CC]' : 'border-transparent hover:border-[#CBD5E1]'
                              }`}
                            >
                              <img
                                src={preset.url}
                                alt={preset.label}
                                className="h-14 w-full object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="url"
                        value={draft.coverImg}
                        onChange={(e) => updateField('coverImg', e.target.value)}
                        placeholder="Hoặc dán link ảnh bìa của quán..."
                        className="mt-2.5 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-[13px] outline-none transition focus:border-[#0052CC]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold text-[#334155]">
                          <Landmark className="h-3.5 w-3.5 text-[#0052CC]" />
                          Ngân hàng nhận tiền
                        </label>
                        <select
                          value={draft.bankName}
                          onChange={(e) => updateField('bankName', e.target.value)}
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] outline-none transition focus:border-[#0052CC]"
                        >
                          {BANK_OPTIONS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-[13px] font-bold text-[#334155]">
                          Số tài khoản ngân hàng (Tùy chọn)
                        </label>
                        <input
                          type="text"
                          value={draft.bankAccount}
                          onChange={(e) => updateField('bankAccount', e.target.value)}
                          placeholder="VD: 0071001234567"
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] tabular-nums outline-none transition focus:border-[#0052CC]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold text-[#334155]">
                        <FileText className="h-3.5 w-3.5 text-[#0052CC]" />
                        Giấy phép ĐKKD / An toàn thực phẩm (Tùy chọn)
                      </label>
                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 transition hover:border-[#0052CC]">
                        <div className="flex items-center gap-2.5 text-[13px] text-[#475569]">
                          <Upload className="h-4 w-4 text-[#0052CC]" />
                          <span>
                            {draft.docFileName
                              ? `Đã đính kèm: ${draft.docFileName}`
                              : 'Tải lên ảnh chụp giấy phép hoặc chứng nhận VSATTP'}
                          </span>
                        </div>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) updateField('docFileName', f.name);
                          }}
                        />
                        <span className="text-[12px] font-bold text-[#0052CC]">Chọn tệp</span>
                      </label>
                    </div>

                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                      <input
                        type="checkbox"
                        checked={draft.seedStarterMenu}
                        onChange={(e) => updateField('seedStarterMenu', e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#0052CC]"
                      />
                      <div>
                        <div className="text-[13.5px] font-bold text-[#0F172A]">
                          Khởi tạo sẵn 2–3 món đặc trưng theo danh mục &ldquo;{draft.mainCat}&rdquo;
                        </div>
                        <div className="text-[12px] text-[#64748B]">
                          Giúp cửa hàng hiển thị ngay trên trang khách hàng GoNow Food sau khi tạo (có thể sửa hoặc xóa bất kỳ lúc nào).
                        </div>
                      </div>
                    </label>

                    <div className="flex items-start gap-3 rounded-xl border border-[#BFDBFE] bg-[#EBF3FF] p-3.5 text-[13px] text-[#00419E]">
                      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0052CC]" />
                      <div>
                        <strong className="font-bold">Duyệt tự động GoNow Sandbox:</strong> Hồ sơ đối tác và thực đơn được kích hoạt ngay lập tức, đồng bộ trực tiếp sang ứng dụng khách hàng.
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Footer */}
                <div className="flex items-center justify-between gap-3 border-t border-[#F1F5F9] pt-5">
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={() => setStep((prev) => (prev - 1) as OnboardingStep)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-[13.5px] font-bold text-[#334155] transition hover:bg-[#F8FAFC]"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Quay lại
                    </button>
                  ) : (
                    <div />
                  )}

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0052CC] px-5 py-2.5 text-[14px] font-bold text-white transition hover:bg-[#0041A8]"
                    >
                      Tiếp tục bước {step + 1}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0052CC] px-6 py-3 text-[14.5px] font-extrabold text-white transition hover:bg-[#0041A8]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Kích hoạt & Mở cửa hàng
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          {/* Right 5 cols: Live Storefront Preview + Benefits */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-[14.5px] font-extrabold text-[#0F172A]">
                    Xem trước hiển thị trên GoNow Food
                  </h3>
                  <p className="text-[12px] text-[#64748B]">
                    Cập nhật trực tiếp theo thông tin bạn đang nhập
                  </p>
                </div>
              </div>

              <StorefrontPreview
                storeName={draft.storeName}
                district={draft.district}
                address={draft.address}
                mainCat={draft.mainCat}
                prepMinutes={draft.prepMinutes}
                openTime={draft.openTime}
                closeTime={draft.closeTime}
                coverImg={draft.coverImg}
                promoBadge={draft.promoBadge}
                isOpen
              />
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="text-[14px] font-extrabold text-[#0F172A]">
                Quyền lợi Đối tác GoNow Merchant
              </h3>
              <ul className="mt-3 space-y-2.5 text-[13px] text-[#475569]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0052CC]" />
                  <span>Tiếp nhận đơn hàng đặt món và điều phối tài xế theo thời gian thực.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0052CC]" />
                  <span>Chủ động bật/tắt trạng thái mở cửa hoặc tạm hết từng món trên thực đơn.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0052CC]" />
                  <span>Đồng bộ tức thì thực đơn và giá ưu đãi lên trang chủ GoNow.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
