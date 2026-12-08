import { memo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  GripVertical,
  Loader2,
  MapPin,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  StopCategory,
  StopDraft,
  TripDay,
  TripStop,
} from '../../../domain/entities/trip';
import { buildGoogleMapsSearchUrl } from '../../../infrastructure/geocoding/osmGeocoderAdapter';
import {
  getCategoryLabel,
  TIME_BLOCK_LABELS,
} from '../../theme/tripPresentation';
import { StopForm } from './StopForm';

const CATEGORY_PILL_CLASSES: Readonly<Record<StopCategory, string>> = {
  KAHVE: 'bg-[#92400E]/10 text-[#92400E]',
  YEMEK: 'bg-[#C2593F]/10 text-[#9A3412]',
  GEZI: 'bg-[#1E4D3B]/10 text-[#1E4D3B]',
  MUZE: 'bg-[#5B21B6]/10 text-[#5B21B6]',
  DOGA: 'bg-[#15803D]/10 text-[#166534]',
  ALISVERIS: 'bg-[#1D4ED8]/10 text-[#1E40AF]',
};

interface StopCardProps {
  city: string;
  dayNumber: number;
  days: TripDay[];
  stop: TripStop;
  stopIndex: number;
  stopsCountInDay: number;
  dayColor: string;
  isSelected: boolean;
  isSwapping: boolean;
  isEditing: boolean;
  isDropTarget: boolean;
  isDraggingThis: boolean;
  registerRef: (stopId: string, el: HTMLElement | null) => void;
  onSelectStop: (stopId: string) => void;
  onStartEdit: (stopId: string) => void;
  onCancelEdit: () => void;
  onCommitEdit: (dayNumber: number, stopId: string, draft: StopDraft) => void;
  onSwapStop: (dayNumber: number, stop: TripStop) => void;
  onRetryStopLocation: (dayNumber: number, stop: TripStop) => void;
  onDeleteStop: (dayNumber: number, stopId: string) => void;
  onMoveStop: (
    sourceDayNumber: number,
    stopId: string,
    targetDayNumber: number,
    targetIndex: number,
  ) => void;
  onDragStartStop: (dayNumber: number, stopId: string) => void;
  onDragOverCard: () => void;
  onDragLeaveCard: () => void;
  onDropOnCard: () => void;
  onDragEndStop: () => void;
}

export const StopCard = memo(function StopCard({
  city,
  dayNumber,
  days,
  stop,
  stopIndex,
  stopsCountInDay,
  dayColor,
  isSelected,
  isSwapping,
  isEditing,
  isDropTarget,
  isDraggingThis,
  registerRef,
  onSelectStop,
  onStartEdit,
  onCancelEdit,
  onCommitEdit,
  onSwapStop,
  onRetryStopLocation,
  onDeleteStop,
  onMoveStop,
  onDragStartStop,
  onDragOverCard,
  onDragLeaveCard,
  onDropOnCard,
  onDragEndStop,
}: StopCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const googleMapsUrl = buildGoogleMapsSearchUrl(stop.placeName, city);
  const categoryPillClass =
    CATEGORY_PILL_CLASSES[stop.category] ?? 'bg-[#FAF8F5] text-[#57534E]';

  return (
    <article
      ref={(el) => registerRef(stop.id, el)}
      draggable={!isEditing}
      onDragStart={(e) => {
        onDragStartStop(dayNumber, stop.id);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', stop.id);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        onDragOverCard();
      }}
      onDragLeave={onDragLeaveCard}
      onDrop={(e) => {
        e.preventDefault();
        onDropOnCard();
      }}
      onDragEnd={onDragEndStop}
      style={isSelected ? { borderLeftColor: dayColor } : undefined}
      className={`group rounded-xl border transition-all duration-200 ease-out ${
        isDropTarget
          ? 'border-[#1E4D3B] ring-2 ring-[#1E4D3B]/25 bg-[#1E4D3B]/[0.03]'
          : isSelected
            ? 'bg-white border-[#1E4D3B]/60 border-l-[3px] ring-1 ring-[#1E4D3B]/20 shadow-[0_8px_22px_-12px_rgba(30,77,59,0.28)]'
            : 'bg-white border-[#E5E0D8] shadow-[0_1px_2px_rgba(24,24,27,0.03)] hover:border-[#C8C0B4] hover:shadow-[0_8px_20px_-14px_rgba(24,24,27,0.18)]'
      } ${isDraggingThis ? 'opacity-50 scale-[0.99]' : 'opacity-100'}`}
    >
      {isEditing ? (
        <StopForm
          mode="edit"
          city={city}
          dayNumber={dayNumber}
          idPrefix={`edit-${stop.id}`}
          initialDraft={{
            placeName: stop.placeName,
            neighborhood: stop.neighborhood,
            timeBlock: stop.timeBlock,
            category: stop.category,
            estimatedDurationMin: stop.estimatedDurationMin,
            shortTip: stop.shortTip,
          }}
          onSubmit={(draft) => onCommitEdit(dayNumber, stop.id, draft)}
          onCancel={onCancelEdit}
        />
      ) : (
        <div className="p-3.5 sm:p-4">
          <div className="flex items-start gap-2.5 sm:gap-3">
            {/* Drag Handle & Order Index */}
            <div className="flex flex-col items-center gap-1 pt-0.5 shrink-0">
              <span
                className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold text-white font-mono-tabular"
                style={{ backgroundColor: dayColor }}
                title="Sürükleyerek sırayı veya günü değiştir"
              >
                {stopIndex + 1}
              </span>
              <GripVertical
                className="hidden sm:block w-3.5 h-3.5 text-[#A8A29E] cursor-grab active:cursor-grabbing"
                aria-hidden="true"
              />
            </div>

            {/* Card Body */}
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#EFECE6] text-[11px] font-semibold text-[#18181B]">
                    {TIME_BLOCK_LABELS[stop.timeBlock]}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${categoryPillClass}`}
                  >
                    {getCategoryLabel(stop.category)}
                  </span>
                  <span className="text-[#57534E]">{stop.neighborhood}</span>
                  <span aria-hidden="true" className="text-[#C8C0B4]">·</span>
                  <span className="font-mono-tabular text-[#57534E]">
                    {stop.estimatedDurationMin} dk
                  </span>
                </div>

                {stop.verificationStatus === 'verified' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1E4D3B]/8 text-[11px] font-medium text-[#1E4D3B] whitespace-nowrap">
                    <Check className="w-3 h-3" aria-hidden="true" />
                    Haritada Doğrulandı
                  </span>
                ) : stop.verificationStatus === 'pending' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E5E0D8] text-[11px] font-medium text-[#57534E] whitespace-nowrap">
                    <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                    Konum Aranıyor
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FAF8F5] text-[11px] font-medium text-[#78716C] whitespace-nowrap">
                    Haritada bulunamadı
                  </span>
                )}
              </div>

              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectStop(stop.id)}
                  className="text-left text-[15px] font-semibold text-[#18181B] hover:text-[#1E4D3B] transition-colors leading-snug cursor-pointer"
                >
                  {stop.placeName}
                </button>
              </div>

              {stop.shortTip && (
                <p className="text-[13px] text-[#57534E] leading-relaxed">
                  {stop.shortTip}
                </p>
              )}

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0ECE4]">
                <div className="flex flex-wrap items-center gap-1">
                  {stop.verificationStatus === 'verified' ? (
                    <button
                      type="button"
                      onClick={() => onSelectStop(stop.id)}
                      aria-label={`${stop.placeName} konumunu haritada göster`}
                      className="inline-flex items-center gap-1 px-2 py-1.5 sm:py-1 text-xs font-medium text-[#1E4D3B] hover:bg-[#1E4D3B]/8 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      Haritada Göster
                    </button>
                  ) : (
                    <>
                      {stop.verificationStatus === 'unverified' && (
                        <button
                          type="button"
                          onClick={() => onRetryStopLocation(dayNumber, stop)}
                          aria-label={`${stop.placeName} konumunu haritada tekrar ara`}
                          className="inline-flex items-center gap-1 px-2 py-1.5 sm:py-1 text-xs font-medium text-[#1E4D3B] hover:bg-[#1E4D3B]/8 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                          Tekrar Ara
                        </button>
                      )}
                      <a
                        href={googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1.5 sm:py-1 text-xs font-medium text-[#C2593F] hover:bg-[#C2593F]/8 rounded-md transition-colors whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Google Haritalar&apos;da Ara
                      </a>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={isSwapping}
                    onClick={() => onSwapStop(dayNumber, stop)}
                    aria-label={`${stop.placeName} durağını alternatifle değiştir`}
                    className="inline-flex items-center gap-1 px-2 py-1.5 sm:py-1 text-xs font-medium text-[#57534E] hover:text-[#18181B] hover:bg-[#FAF8F5] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isSwapping ? 'animate-spin text-[#1E4D3B]' : ''}`}
                      aria-hidden="true"
                    />
                    {isSwapping ? 'Değiştiriliyor...' : 'Alternatif'}
                  </button>

                  {stop.verificationStatus === 'verified' && (
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${stop.placeName} için Google Haritalar`}
                      className="inline-flex items-center gap-1 px-2 py-1.5 sm:py-1 text-xs font-medium text-[#57534E] hover:text-[#18181B] hover:bg-[#FAF8F5] rounded-md transition-colors whitespace-nowrap"
                    >
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      Google Haritalar
                    </a>
                  )}
                </div>

                {/* Touch-Friendly Reorder, Move-Day, Edit, Delete Controls */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={stopIndex === 0}
                    aria-label={`${stop.placeName} durağını yukarı taşı`}
                    onClick={() =>
                      onMoveStop(dayNumber, stop.id, dayNumber, stopIndex - 1)
                    }
                    className="p-2 sm:p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#FAF8F5] rounded-md disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={stopIndex === stopsCountInDay - 1}
                    aria-label={`${stop.placeName} durağını aşağı taşı`}
                    onClick={() =>
                      onMoveStop(dayNumber, stop.id, dayNumber, stopIndex + 1)
                    }
                    className="p-2 sm:p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#FAF8F5] rounded-md disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  {days.length > 1 && (
                    <select
                      aria-label={`${stop.placeName} durağını başka güne taşı`}
                      value={dayNumber}
                      onChange={(e) => {
                        const targetDay = Number(e.target.value);
                        if (targetDay !== dayNumber) {
                          const targetDayObj = days.find(
                            (d) => d.dayNumber === targetDay,
                          );
                          onMoveStop(
                            dayNumber,
                            stop.id,
                            targetDay,
                            targetDayObj ? targetDayObj.stops.length : 0,
                          );
                        }
                      }}
                      className="px-2 py-1.5 sm:px-1.5 sm:py-1 text-[11px] font-medium text-[#57534E] bg-[#FAF8F5] border border-[#E5E0D8] rounded-md hover:border-[#1E4D3B]/40 cursor-pointer"
                    >
                      {days.map((d) => (
                        <option key={d.dayNumber} value={d.dayNumber}>
                          {d.dayNumber}. Gün
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    aria-label={`${stop.placeName} durağını düzenle`}
                    onClick={() => {
                      setConfirmDelete(false);
                      onStartEdit(stop.id);
                    }}
                    className="p-2 sm:p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#FAF8F5] rounded-md transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  {confirmDelete ? (
                    <div className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md bg-[#C2593F]/10 border border-[#C2593F]/30 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDelete(false);
                          onDeleteStop(dayNumber, stop.id);
                        }}
                        className="font-semibold text-[#C2593F] hover:underline px-1 py-0.5 cursor-pointer"
                      >
                        Sil
                      </button>
                      <span aria-hidden="true" className="text-[#C2593F]/40">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="text-[#57534E] hover:text-[#18181B] px-1 py-0.5 cursor-pointer"
                      >
                        Vazgeç
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`${stop.placeName} durağını sil`}
                      onClick={() => setConfirmDelete(true)}
                      className="p-2 sm:p-1.5 text-[#57534E] hover:text-[#C2593F] hover:bg-[#C2593F]/8 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
});
