import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Cloud,
  FolderOpen,
  Loader2,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { SavedTripRecord } from '../../../domain/entities/trip';
import {
  formatTripDateRangeTr,
  formatUpdatedTimestampTr,
} from '../../../domain/utils/dateUtils';

interface SavedTripsDrawerProps {
  isOpen: boolean;
  isLoading: boolean;
  isSavingCurrent: boolean;
  emailVerified: boolean;
  currentTripId: string;
  records: SavedTripRecord[];
  onClose: () => void;
  onSaveCurrentTrip: () => Promise<void>;
  onSelectTrip: (record: SavedTripRecord) => void;
  onDeleteTrip: (record: SavedTripRecord) => Promise<void>;
  onCreateNewTrip: () => void;
}

export function SavedTripsDrawer({
  isOpen,
  isLoading,
  isSavingCurrent,
  emailVerified,
  currentTripId,
  records,
  onClose,
  onSaveCurrentTrip,
  onSelectTrip,
  onDeleteTrip,
  onCreateNewTrip,
}: SavedTripsDrawerProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    if (!q) return records;
    return records.filter((rec) =>
      `${rec.trip.title} ${rec.trip.city}`.toLocaleLowerCase('tr-TR').includes(q),
    );
  }, [records, searchQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleConfirmDelete = async (record: SavedTripRecord) => {
    setDeletingId(record.id);
    try {
      await onDeleteTrip(record);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div
      className="rk-fade-in fixed inset-0 z-[1050] flex justify-end bg-[#18181B]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-trips-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rk-drawer-in w-full max-w-md bg-white h-[100dvh] border-l border-[#E5E0D8] shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[#E5E0D8] bg-[#FAF8F5] flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1">
            <h2
              id="saved-trips-title"
              className="text-lg font-semibold text-[#18181B] flex items-center gap-2"
            >
              <FolderOpen className="w-4 h-4 text-[#1E4D3B]" aria-hidden="true" />
              Kayıtlı Rotalarım
            </h2>
            <p className="text-xs text-[#57534E] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1E4D3B] shrink-0" />
              Yalnızca senin hesabına özel gizli rota ve tarih arşivi
            </p>
          </div>
          <button
            type="button"
            aria-label="Kayıtlı rotalar panelini kapat"
            onClick={onClose}
            className="p-2 -mr-1 text-[#57534E] hover:text-[#18181B] rounded-lg hover:bg-[#E5E0D8]/50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3.5 border-b border-[#EFECE6] flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!emailVerified || isSavingCurrent}
            onClick={() => void onSaveCurrentTrip()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isSavingCurrent ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Cloud className="w-3.5 h-3.5" />
            )}
            Mevcut Rotayı Kaydet
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onCreateNewTrip();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 sm:py-2 text-xs font-semibold text-[#18181B] bg-[#FAF8F5] hover:bg-[#F3EFE8] border border-[#E5E0D8] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni Rota
          </button>
        </div>

        {emailVerified && !isLoading && records.length >= 3 && (
          <div className="px-5 py-2.5 border-b border-[#EFECE6] bg-[#FAF8F5]/60 shrink-0">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Kayıtlı rotalarda ara"
                placeholder="Şehir veya rota adına göre ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-8 py-2 text-xs bg-white border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Aramayı temizle"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#18181B] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {!emailVerified ? (
            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8] text-xs text-[#57534E] leading-relaxed">
              Bulutta kayıtlı rotalarını görmek ve yeni rotaları kaydetmek için önce e-posta adresine gönderilen doğrulama bağlantısını onaylaman gerekiyor.
            </div>
          ) : isLoading ? (
            <div className="space-y-3" aria-label="Kayıtlı rotalar yükleniyor">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E5E0D8] bg-white p-4 space-y-2.5 animate-pulse"
                >
                  <div className="h-4 w-3/4 rounded bg-[#EFECE6]" />
                  <div className="h-3 w-1/2 rounded bg-[#F5F2EC]" />
                  <div className="h-3 w-2/5 rounded bg-[#F5F2EC]" />
                </div>
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2 border border-dashed border-[#D6D0C4] rounded-xl bg-[#FAF8F5]">
              <p className="text-sm font-semibold text-[#18181B]">
                Henüz kayıtlı rotan yok
              </p>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Yukarıdaki &quot;Mevcut Rotayı Kaydet&quot; butonuna basarak aktif planını gezi tarihleriyle birlikte arşivine ekleyebilirsin.
              </p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-8 px-4 text-center space-y-2 border border-dashed border-[#D6D0C4] rounded-xl bg-[#FAF8F5]">
              <p className="text-sm font-semibold text-[#18181B]">
                Eşleşen rota bulunamadı
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-semibold text-[#1E4D3B] hover:underline cursor-pointer"
              >
                Aramayı temizle
              </button>
            </div>
          ) : (
            filteredRecords.map((record) => {
              const isCurrent = record.id === currentTripId;
              const stopCount = record.trip.days.reduce(
                (sum, d) => sum + d.stops.length,
                0,
              );
              return (
                <article
                  key={record.id}
                  className={`rounded-xl border p-4 transition-all duration-150 ${
                    isCurrent
                      ? 'bg-[#1E4D3B]/5 border-[#1E4D3B]/40 shadow-xs'
                      : 'bg-white border-[#E5E0D8] hover:border-[#C9C2B6] hover:shadow-[0_6px_16px_-10px_rgba(24,24,27,0.16)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-sm font-semibold text-[#18181B] truncate">
                        {record.trip.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#57534E]">
                        <span className="inline-flex items-center gap-1 font-medium text-[#18181B]">
                          <MapPin className="w-3 h-3 text-[#1E4D3B]" />
                          {record.trip.city}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {record.trip.daysCount} Gün · {stopCount} Durak
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#57534E]">
                        <Calendar className="w-3 h-3 text-[#78716C] shrink-0" />
                        <span className="font-mono-tabular">
                          {formatTripDateRangeTr(
                            record.trip.startDate,
                            record.trip.endDate,
                            'Tarih belirtilmedi',
                          )}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#78716C] font-mono-tabular">
                        Son güncelleme: {formatUpdatedTimestampTr(record.updatedAtIso)}
                      </p>
                    </div>

                    {isCurrent && (
                      <span className="text-[11px] font-semibold text-[#1E4D3B] shrink-0">
                        Açık
                      </span>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-[#F0ECE4] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTrip(record);
                        onClose();
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-[#1E4D3B] bg-[#1E4D3B]/10 hover:bg-[#1E4D3B]/15 rounded-lg transition-colors cursor-pointer"
                    >
                      {isCurrent ? 'Çalışma Masasında Açık' : 'Rotayı Aç'}
                    </button>

                    {confirmDeleteId === record.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === record.id}
                          onClick={() => void handleConfirmDelete(record)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#C2593F] hover:bg-[#A64831] rounded-md cursor-pointer"
                        >
                          {deletingId === record.id ? 'Siliniyor...' : 'Evet, Sil'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-[#57534E] hover:text-[#18181B] cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`${record.trip.title} rotasını sil`}
                        onClick={() => setConfirmDeleteId(record.id)}
                        className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-[#78716C] hover:text-[#C2593F] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Sil
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
