import { useMemo, useState } from 'react';
import { Check, Copy, Printer, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  PACKING_CATEGORY_ORDER,
  type TripPlan,
} from '../../../domain/entities/trip';
import {
  computeTripBudgetSummary,
  DEFAULT_DAILY_BUDGET_TRY,
  formatTry,
} from '../../../domain/services/budgetEngine';
import { getPackingProgress } from '../../../domain/services/packingEngine';
import {
  formatDateLongTr,
  formatTripDateRangeTr,
} from '../../../domain/utils/dateUtils';
import {
  getCategoryLabel,
  getDayColor,
  TIME_BLOCK_LABELS,
} from '../../theme/tripPresentation';

interface PrintableTripCardProps {
  trip: TripPlan;
  onCopyShareLink: () => void;
}

export function PrintableTripCard({
  trip,
  onCopyShareLink,
}: PrintableTripCardProps) {
  const [copiedText, setCopiedText] = useState(false);

  const progress = useMemo(
    () => getPackingProgress(trip.packingItems),
    [trip.packingItems],
  );

  const budgetSummary = useMemo(
    () =>
      computeTripBudgetSummary(
        trip.days,
        trip.dailyBudgetTry ?? DEFAULT_DAILY_BUDGET_TRY,
        'all',
      ),
    [trip.days, trip.dailyBudgetTry],
  );

  const stats = useMemo(() => {
    let totalStops = 0;
    let verifiedStops = 0;
    for (const day of trip.days) {
      totalStops += day.stops.length;
      for (const stop of day.stops) {
        if (stop.verificationStatus === 'verified') verifiedStops += 1;
      }
    }
    return { totalStops, verifiedStops };
  }, [trip.days]);

  const packingByCategory = useMemo(
    () =>
      PACKING_CATEGORY_ORDER.map((category) => ({
        category,
        items: trip.packingItems.filter((i) => i.category === category),
      })).filter((g) => g.items.length > 0),
    [trip.packingItems],
  );

  const formattedDate = useMemo(
    () =>
      formatTripDateRangeTr(trip.startDate, trip.endDate) ??
      formatDateLongTr(trip.createdAt),
    [trip.startDate, trip.endDate, trip.createdAt],
  );

  const handleCopyPlainText = async () => {
    const lines: string[] = [
      trip.title,
      `${trip.city} · ${trip.days.length} Gün · ${formattedDate}`,
      `Ulaşım: ${trip.transportMode} · Tempo: ${trip.pace}`,
      `Tahmini Bütçe: ${formatTry(budgetSummary.estimatedTotalTry)} (Hedef: ${formatTry(budgetSummary.targetTotalTry)})`,
      '',
    ];
    for (const day of trip.days) {
      lines.push(`${day.dayNumber}. Gün — ${day.title}`);
      if (day.stops.length === 0) {
        lines.push('  (Planlanmış durak yok)');
      } else {
        for (const stop of day.stops) {
          lines.push(
            `  • [${TIME_BLOCK_LABELS[stop.timeBlock]}] ${stop.placeName} (${stop.neighborhood}, ~${stop.estimatedDurationMin} dk)${stop.shortTip ? ` — ${stop.shortTip}` : ''}`,
          );
        }
      }
      lines.push('');
    }
    const remainingPacking = trip.packingItems.filter((i) => !i.checked);
    if (remainingPacking.length > 0) {
      lines.push(`Bavul Eksikleri (${remainingPacking.length}):`);
      for (const item of remainingPacking) {
        lines.push(`  - ${item.name} ×${item.quantity}`);
      }
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedText(true);
      toast.success('Rota özeti düz metin olarak kopyalandı.');
      window.setTimeout(() => setCopiedText(false), 2000);
    } catch {
      toast.error('Metin panoya kopyalanamadı.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#E5E0D8] rounded-xl px-4 sm:px-5 py-4">
        <div className="min-w-0 space-y-0.5">
          <h2 className="text-base font-semibold text-[#18181B]">
            Yazdırılabilir A4 Gezi Kartı
          </h2>
          <p className="text-xs text-[#57534E]">
            Çevrimdışı kullanım için PDF indir veya tek bağlantıyla paylaş.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyPlainText()}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#18181B] bg-[#FAF8F5] border border-[#E5E0D8] hover:border-[#1E4D3B]/50 hover:text-[#1E4D3B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedText ? (
              <Check className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {copiedText ? 'Kopyalandı' : 'Metin Kopyala'}
          </button>

          <button
            type="button"
            onClick={onCopyShareLink}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#18181B] bg-[#FAF8F5] border border-[#E5E0D8] hover:border-[#1E4D3B]/50 hover:text-[#1E4D3B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            Paylaşım Linkini Kopyala
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Yazdır / PDF İndir
          </button>
        </div>
      </div>

      <article
        aria-label="A4 Gezi Kartı Önizlemesi"
        className="print-only-sheet bg-white border border-[#E5E0D8] rounded-xl p-5 sm:p-10 shadow-xs space-y-7"
      >
        <header className="pb-5 border-b-2 border-[#18181B] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold tracking-wide text-[#1E4D3B]">
              RotaKarton · Kişisel Gezi Kartı
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#18181B] tracking-tight leading-tight">
              {trip.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#57534E]">
              <span>{trip.city}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{trip.days.length} Gün</span>
              <span aria-hidden="true">·</span>
              <span>{trip.transportMode}</span>
              <span aria-hidden="true">·</span>
              <span>Tempo: {trip.pace}</span>
            </div>
          </div>

          <div className="text-left sm:text-right text-xs text-[#57534E] space-y-0.5 shrink-0 font-mono-tabular">
            <div>Tarih: {formattedDate}</div>
            <div>
              {stats.verifiedStops}/{stats.totalStops} Haritada Doğrulanmış Durak
            </div>
            <div>
              Tahmini Bütçe: {formatTry(budgetSummary.estimatedTotalTry)} / Hedef{' '}
              {formatTry(budgetSummary.targetTotalTry)}
            </div>
          </div>
        </header>

        <section className="space-y-5">
          <h2 className="text-base font-semibold text-[#18181B] tracking-tight">
            Günlük Rota Programı
          </h2>

          <div className="space-y-5">
            {trip.days.map((day) => (
              <div key={day.dayNumber} className="print-break-avoid space-y-2">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-semibold text-white font-mono-tabular"
                    style={{ backgroundColor: getDayColor(day.dayNumber) }}
                  >
                    {day.dayNumber}
                  </span>
                  <h3 className="text-sm font-semibold text-[#18181B]">
                    {day.dayNumber}. Gün — {day.title}
                  </h3>
                </div>

                {day.stops.length === 0 ? (
                  <p className="text-xs text-[#78716C] italic pl-7">
                    Bu gün için planlanmış durak yok.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs min-w-[460px]">
                      <thead>
                        <tr className="border-b border-[#D6CFC4] text-[#57534E]">
                          <th className="py-1.5 pr-3 font-semibold w-16">Zaman</th>
                          <th className="py-1.5 pr-3 font-semibold w-52">
                            Durak &amp; Semt
                          </th>
                          <th className="py-1.5 pr-3 font-semibold w-16 text-right">
                            Süre
                          </th>
                          <th className="py-1.5 font-semibold">Kısa İpucu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFECE6]">
                        {day.stops.map((stop) => (
                          <tr key={stop.id} className="align-top">
                            <td className="py-2 pr-3 font-medium text-[#18181B] whitespace-nowrap">
                              {TIME_BLOCK_LABELS[stop.timeBlock]}
                            </td>
                            <td className="py-2 pr-3">
                              <div className="font-semibold text-[#18181B]">
                                {stop.placeName}
                              </div>
                              <div className="text-[11px] text-[#57534E]">
                                {stop.neighborhood} ·{' '}
                                {getCategoryLabel(stop.category)}
                                {stop.verificationStatus === 'verified'
                                  ? ' · Haritada ✓'
                                  : stop.verificationStatus === 'pending'
                                    ? ' · Konum aranıyor'
                                    : ' · Konum bulunamadı'}
                              </div>
                            </td>
                            <td className="py-2 pr-3 text-right font-mono-tabular text-[#57534E] whitespace-nowrap">
                              {stop.estimatedDurationMin} dk
                            </td>
                            <td className="py-2 text-[#3F3F46] leading-relaxed">
                              {stop.shortTip || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="print-break-avoid pt-5 border-t border-[#E5E0D8] space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-[#18181B] tracking-tight">
              Bavul Kontrol Özeti
            </h2>
            <div className="text-xs text-[#57534E] font-mono-tabular">
              {trip.packingConfig.days} Gün · {trip.packingConfig.season} ·{' '}
              {trip.packingConfig.weatherConditions.join(', ')} (
              {progress.checkedCount}/{progress.totalCount} hazır)
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            {packingByCategory.map(({ category, items }) => (
              <div key={category} className="space-y-1.5">
                <h3 className="text-xs font-semibold text-[#1E4D3B] pb-1 border-b border-[#EFECE6]">
                  {category}
                </h3>
                <ul className="space-y-1">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs text-[#18181B]"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`inline-flex items-center justify-center w-3.5 h-3.5 border rounded-[3px] text-[10px] shrink-0 ${
                            item.checked
                              ? 'border-[#1E4D3B] bg-[#1E4D3B] text-white'
                              : 'border-[#A8A29E] bg-white'
                          }`}
                        >
                          {item.checked ? '✓' : ''}
                        </span>
                        <span
                          className={
                            item.checked ? 'line-through text-[#78716C]' : ''
                          }
                        >
                          {item.name}
                        </span>
                      </span>
                      <span className="font-mono-tabular text-[#57534E] shrink-0">
                        ×{item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <footer className="pt-4 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#78716C]">
          <span>RotaKarton · Kişisel Gezi Kartı</span>
          <span>Türkiye’nin 81 İli · Seyahat Planlayıcı</span>
        </footer>
      </article>
    </div>
  );
}
