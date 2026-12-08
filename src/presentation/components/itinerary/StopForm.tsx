import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type {
  StopCategory,
  StopDraft,
  TimeBlock,
} from '../../../domain/entities/trip';
import { CATEGORY_LABELS } from '../../theme/tripPresentation';

interface StopFormProps {
  mode: 'add' | 'edit';
  city: string;
  dayNumber: number;
  idPrefix: string;
  initialDraft: StopDraft;
  onSubmit: (draft: StopDraft) => void;
  onCancel: () => void;
}

/**
 * DRY shared stop editor used for both inline Add Stop and inline Edit Stop workflows.
 */
export function StopForm({
  mode,
  city,
  dayNumber,
  idPrefix,
  initialDraft,
  onSubmit,
  onCancel,
}: StopFormProps) {
  const [draft, setDraft] = useState<StopDraft>(initialDraft);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draft.placeName.trim();
    if (!cleanName) return;

    onSubmit({
      placeName: cleanName,
      neighborhood: draft.neighborhood.trim() || city,
      timeBlock: draft.timeBlock,
      category: draft.category,
      estimatedDurationMin: Math.min(
        360,
        Math.max(15, Math.round(draft.estimatedDurationMin) || 60),
      ),
      shortTip: draft.shortTip.trim(),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={
        mode === 'add'
          ? 'p-4 bg-white border border-[#1E4D3B]/35 rounded-xl space-y-3'
          : 'p-4 space-y-3'
      }
    >
      {mode === 'add' && (
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[#18181B]">
            {dayNumber}. Güne Manuel Durak Ekle
          </span>
          <button
            type="button"
            aria-label="Durak ekleme formunu kapat"
            onClick={onCancel}
            className="p-1.5 text-[#57534E] hover:text-[#18181B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
        <div>
          <label
            htmlFor={`${idPrefix}-place`}
            className="block text-xs font-medium text-[#57534E] mb-1"
          >
            Mekan Adı{mode === 'add' ? ' *' : ''}
          </label>
          <input
            id={`${idPrefix}-place`}
            type="text"
            required
            maxLength={120}
            placeholder={`Örn: ${city} Arkeoloji Müzesi`}
            value={draft.placeName}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, placeName: e.target.value }))
            }
            className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-neighborhood`}
            className="block text-xs font-medium text-[#57534E] mb-1"
          >
            Semt / Bölge
          </label>
          <input
            id={`${idPrefix}-neighborhood`}
            type="text"
            maxLength={80}
            placeholder="Örn: Odunpazarı"
            value={draft.neighborhood}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, neighborhood: e.target.value }))
            }
            className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
          />
        </div>
      </div>

      {/* Responsive 1-col on narrow mobile, 3-col on sm+ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label
            htmlFor={`${idPrefix}-time`}
            className="block text-xs font-medium text-[#57534E] mb-1"
          >
            Zaman
          </label>
          <select
            id={`${idPrefix}-time`}
            value={draft.timeBlock}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                timeBlock: e.target.value as TimeBlock,
              }))
            }
            className="w-full px-2.5 py-2 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
          >
            <option value="SABAH">Sabah</option>
            <option value="OGLE">Öğle</option>
            <option value="AKSAM">Akşam</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-cat`}
            className="block text-xs font-medium text-[#57534E] mb-1"
          >
            Kategori
          </label>
          <select
            id={`${idPrefix}-cat`}
            value={draft.category}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                category: e.target.value as StopCategory,
              }))
            }
            className="w-full px-2.5 py-2 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
          >
            {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-dur`}
            className="block text-xs font-medium text-[#57534E] mb-1"
          >
            Süre (dk)
          </label>
          <input
            id={`${idPrefix}-dur`}
            type="number"
            inputMode="numeric"
            min={15}
            max={360}
            step={15}
            value={draft.estimatedDurationMin}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                estimatedDurationMin: Number(e.target.value) || 60,
              }))
            }
            className="w-full px-2.5 py-2 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg font-mono-tabular focus:outline-none focus:border-[#1E4D3B]"
          />
          <div className="flex items-center gap-1 mt-1.5">
            {[30, 60, 90, 120].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, estimatedDurationMin: mins }))
                }
                className={`flex-1 py-0.5 text-[10px] font-mono-tabular font-medium rounded border transition-colors cursor-pointer ${
                  draft.estimatedDurationMin === mins
                    ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                    : 'bg-white text-[#57534E] border-[#E5E0D8] hover:border-[#1E4D3B]/45 hover:text-[#1E4D3B]'
                }`}
              >
                {mins}dk
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-tip`}
          className="block text-xs font-medium text-[#57534E] mb-1"
        >
          Kısa Not (İsteğe Bağlı)
        </label>
        <textarea
          id={`${idPrefix}-tip`}
          rows={2}
          maxLength={240}
          placeholder="Örn: Giriş saatlerini kontrol et, bahçede kahve molası."
          value={draft.shortTip}
          onChange={(e) =>
            setDraft((prev) => ({ ...prev, shortTip: e.target.value }))
          }
          className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-2 sm:py-1.5 text-xs font-medium text-[#57534E] hover:text-[#18181B] cursor-pointer"
        >
          {mode === 'add' ? 'Vazgeç' : 'İptal'}
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg transition-colors cursor-pointer"
        >
          {mode === 'edit' && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
          {mode === 'add' ? 'Ekle ve Haritada Bul' : 'Kaydet'}
        </button>
      </div>
    </form>
  );
}
