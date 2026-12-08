import { memo } from 'react';
import { Car, Footprints } from 'lucide-react';
import type { RouteLegEstimate } from '../../../domain/services/routeOptimizer';

interface RouteLegConnectorProps {
  dayNumber: number;
  stopIndex: number;
  leg: RouteLegEstimate;
  isTooltipOpen: boolean;
  onOpenTooltip: () => void;
  onCloseTooltip: () => void;
  onToggleTooltip: () => void;
}

export const RouteLegConnector = memo(function RouteLegConnector({
  dayNumber,
  stopIndex,
  leg,
  isTooltipOpen,
  onOpenTooltip,
  onCloseTooltip,
  onToggleTooltip,
}: RouteLegConnectorProps) {
  const legKey = `${dayNumber}-${stopIndex}`;

  return (
    <div className="relative flex items-center pl-5 sm:pl-6 py-0.5">
      <span
        aria-hidden="true"
        className="w-px h-5 border-l border-dashed border-[#C8C0B4] mr-3 shrink-0"
      />
      <div
        className="relative inline-flex items-center max-w-full"
        onMouseEnter={onOpenTooltip}
        onMouseLeave={onCloseTooltip}
      >
        <button
          type="button"
          data-testid={`route-leg-${dayNumber}-${stopIndex}`}
          aria-describedby={
            isTooltipOpen ? `route-leg-tooltip-${legKey}` : undefined
          }
          aria-expanded={isTooltipOpen}
          onFocus={onOpenTooltip}
          onBlur={onCloseTooltip}
          onClick={onToggleTooltip}
          title={`Tahmini geçiş (${leg.distanceLabel}): Yürüyüş ~${leg.walkMinutes} dk · Araç ile ~${leg.driveMinutes} dk`}
          className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F5] border border-[#E5E0D8]/90 text-[11px] font-medium text-[#57534E] hover:bg-white hover:border-[#1E4D3B]/35 hover:text-[#1E4D3B] focus-visible:text-[#1E4D3B] transition-all duration-150 cursor-pointer"
        >
          {leg.primaryMode === 'drive' ? (
            <Car
              className="w-3.5 h-3.5 text-[#1E4D3B] shrink-0"
              aria-hidden="true"
            />
          ) : (
            <Footprints
              className="w-3.5 h-3.5 text-[#1E4D3B] shrink-0"
              aria-hidden="true"
            />
          )}
          <span className="font-mono-tabular">
            {leg.primaryMode === 'drive'
              ? `~${leg.driveMinutes} dk araç`
              : `~${leg.walkMinutes} dk yürüyüş`}
          </span>
          <span aria-hidden="true" className="text-[#A8A29E]">
            ·
          </span>
          <span className="font-mono-tabular text-[#78716C]">
            {leg.distanceLabel}
          </span>
          <span className="text-[10px] underline decoration-dotted underline-offset-2 text-[#1E4D3B]/80 ml-0.5">
            Süre detayı
          </span>
        </button>

        {isTooltipOpen && (
          <div
            id={`route-leg-tooltip-${legKey}`}
            role="tooltip"
            data-testid={`route-leg-tooltip-${dayNumber}-${stopIndex}`}
            className="absolute left-0 bottom-full mb-2 z-30 w-64 max-w-[calc(100vw-3rem)] rounded-lg bg-[#18181B] text-white px-3 py-2.5 shadow-lg text-xs pointer-events-none"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-white/15">
              <span className="font-semibold text-white truncate">
                {stopIndex + 1}. → {stopIndex + 2}. Durak
              </span>
              <span className="font-mono-tabular text-[#D6D3CD] shrink-0">
                {leg.distanceLabel}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#E5E0D8]">
                  <Footprints
                    className="w-3.5 h-3.5 text-[#86EFAC]"
                    aria-hidden="true"
                  />
                  Yürüyüş ile
                </span>
                <span className="font-mono-tabular font-semibold text-white">
                  ~{leg.walkMinutes} dk
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#E5E0D8]">
                  <Car
                    className="w-3.5 h-3.5 text-[#FDBA74]"
                    aria-hidden="true"
                  />
                  Araç ile
                </span>
                <span className="font-mono-tabular font-semibold text-white">
                  ~{leg.driveMinutes} dk
                </span>
              </div>
            </div>

            <p className="mt-2 pt-1.5 border-t border-white/10 text-[10px] text-[#A8A29E] leading-snug">
              Konumlara göre tahmini ulaşım süresi
            </p>
          </div>
        )}
      </div>
    </div>
  );
});
