import { useState } from 'react';
import { Calendar, Check, Pencil, Trash2, X } from 'lucide-react';
import type { TripPlan } from '../../../domain/entities/trip';
import {
  formatTripDateRangeTr,
  getTodayIsoDate,
} from '../../../domain/utils/dateUtils';

interface TripSummaryBarProps {
  trip: TripPlan;
  totalStops: number;
  onUpdateMeta: (updates: { title?: string; startDate?: string }) => void;
  onLoadDemo: () => void;
  onWipeBrowserData: () => void;
}

export function TripSummaryBar({
  trip,
  totalStops,
  onUpdateMeta,
  onLoadDemo,
  onWipeBrowserData,
}: TripSummaryBarProps) {
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(trip.title);
  const [editingDate, setEditingDate] = useState(false);
  const [dateDraft, setDateDraft] = useState(trip.startDate ?? getTodayIsoDate());
  const formattedTripDates = formatTripDateRangeTr(trip.startDate, trip.endDate);

  const commitTitle = () => {
    const cleaned = titleDraft.trim();
    setEditingTitle(false);
    if (cleaned && cleaned !== trip.title) {
      onUpdateMeta({ title: cleaned });
    }
  };

  const commitDate = (nextDate: string) => {
    setEditingDate(false);
    if (nextDate && nextDate !== trip.startDate) {
      onUpdateMeta({ startDate: nextDate });
    }
  };

  return (
    <div className="no-print border-b border-[#E5E0D8] bg-white/70">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-1.5 flex-1">
          {editingTitle ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitTitle();
              }}
              className="flex items-center gap-1.5 max-w-xl"
            >
              <input
                type="text"
                autoFocus
                maxLength={160}
                aria-label="Rota başlığını düzenle"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setEditingTitle(false);
                  }
                }}
                className="flex-1 min-w-0 px-2.5 py-1 text-base sm:text-xl font-editorial font-semibold text-[#18181B] bg-[#FAF8F5] border border-[#1E4D3B] rounded-lg focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Rota başlığını kaydet"
                className="p-1.5 text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg cursor-pointer shrink-0"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Başlık düzenlemeyi iptal et"
                onClick={() => setEditingTitle(false)}
                className="p-1.5 text-[#57534E] hover:text-[#18181B] bg-white border border-[#E5E0D8] rounded-lg cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <div className="group/title flex items-center gap-1.5 min-w-0">
              <h1 className="text-lg sm:text-2xl font-semibold text-[#18181B] tracking-tight truncate">
                {trip.title}
              </h1>
              <button
                type="button"
                aria-label="Rota başlığını düzenle"
                title="Rota başlığını düzenle"
                onClick={() => {
                  setTitleDraft(trip.title);
                  setEditingTitle(true);
                }}
                className="p-1 text-[#A8A29E] hover:text-[#1E4D3B] hover:bg-[#1E4D3B]/8 rounded-md transition-colors shrink-0 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#57534E]">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#1E4D3B]/10 font-semibold text-[#1E4D3B]">
              {trip.city}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#EFECE6] font-mono-tabular text-[#18181B]">
              {trip.days.length} Gün · {totalStops} Durak
            </span>
            {editingDate ? (
              <div className="inline-flex items-center gap-1">
                <input
                  type="date"
                  autoFocus
                  aria-label="Gezi başlangıç tarihini seç"
                  value={dateDraft}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setDateDraft(nextVal);
                    if (nextVal) commitDate(nextVal);
                  }}
                  onBlur={() => setEditingDate(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setEditingDate(false);
                  }}
                  className="px-2 py-0.5 text-xs font-mono-tabular text-[#18181B] bg-white border border-[#1E4D3B] rounded-md focus:outline-none"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDateDraft(trip.startDate ?? getTodayIsoDate());
                  setEditingDate(true);
                }}
                title="Gezi başlangıç tarihini değiştir"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#EFECE6] hover:border-[#1E4D3B]/40 hover:text-[#1E4D3B] font-mono-tabular text-[#18181B] transition-colors cursor-pointer"
              >
                <Calendar
                  className="w-3 h-3 text-[#1E4D3B]"
                  aria-hidden="true"
                />
                {formattedTripDates ?? 'Tarih Ekle'}
              </button>
            )}
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#EFECE6]">
              {trip.transportMode}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#EFECE6]">
              Tempo: {trip.pace}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setConfirmWipe(false);
              onLoadDemo();
            }}
            className="px-2.5 py-1.5 text-xs font-medium text-[#1E4D3B] bg-[#1E4D3B]/8 hover:bg-[#1E4D3B]/14 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Örnek Eskişehir Rotası
          </button>

          {confirmWipe ? (
            <div className="inline-flex items-center gap-2 text-xs bg-[#C2593F]/10 border border-[#C2593F]/30 rounded-lg px-3 py-1.5">
              <span className="font-medium text-[#9A3412]">
                Mevcut plan sıfırlansın mı?
              </span>
              <button
                type="button"
                onClick={() => {
                  setConfirmWipe(false);
                  onWipeBrowserData();
                }}
                className="font-semibold text-[#C2593F] hover:underline cursor-pointer"
              >
                Evet, Sıfırla
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="text-[#57534E] hover:text-[#18181B] cursor-pointer"
              >
                Vazgeç
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#C2593F] bg-white border border-[#E5E0D8] hover:border-[#C2593F]/35 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Planı Sıfırla
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
