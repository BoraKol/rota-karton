import { memo, useMemo, useState } from 'react';
import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import type { StopCategory, TripDay } from '../../../domain/entities/trip';
import {
  computeCategoryDistribution,
  type CategoryDistributionItem,
} from '../../../domain/services/categoryDistribution';

interface StopCategoryDonutProps {
  days: TripDay[];
  activeDayFilter: number | 'all';
  activeCategoryFilter?: StopCategory | null;
  onToggleCategoryFilter?: (category: StopCategory) => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: CategoryDistributionItem }>;
}

function DonutTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="bg-[#18181B] text-white text-xs rounded-md px-2.5 py-1.5 shadow-md pointer-events-none whitespace-nowrap">
      <div className="font-medium">{item.label}</div>
      <div className="text-[#E5E0D8] font-mono-tabular">
        {item.count} durak · %{item.percentage}
      </div>
    </div>
  );
}

export const StopCategoryDonut = memo(function StopCategoryDonut({
  days,
  activeDayFilter,
  activeCategoryFilter = null,
  onToggleCategoryFilter,
}: StopCategoryDonutProps) {
  const [hoveredCategory, setHoveredCategory] = useState<StopCategory | null>(
    null,
  );

  const distribution = useMemo(
    () => computeCategoryDistribution(days, activeDayFilter),
    [days, activeDayFilter],
  );

  const focusedCategory = hoveredCategory ?? activeCategoryFilter;

  return (
    <div
      data-testid="map-category-donut"
      aria-label={`Durak kategori dağılımı — ${distribution.scopeLabel}`}
      className="flex flex-col sm:flex-row sm:items-center gap-4 px-4 py-3 border-t border-[#E5E0D8] bg-[#FAF8F5]/70"
    >
      {distribution.totalStops === 0 ? (
        <div className="flex items-center justify-between w-full py-1">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-[#18181B]">
              Kategori Dağılımı
            </span>
            <span aria-hidden="true" className="text-[#A8A29E]">
              ·
            </span>
            <span className="text-[#57534E]">{distribution.scopeLabel}</span>
          </div>
          <span className="text-xs text-[#57534E]">
            Bu görünümde henüz durak yok.
          </span>
        </div>
      ) : (
        <>
          <div className="relative w-[84px] h-[84px] shrink-0 mx-auto sm:mx-0">
            <PieChart width={84} height={84}>
              <Pie
                data={distribution.items}
                dataKey="count"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius={26}
                outerRadius={38}
                paddingAngle={distribution.items.length > 1 ? 2 : 0}
                stroke="none"
                isAnimationActive={false}
                onMouseEnter={(_, index) => {
                  const target = distribution.items[index];
                  if (target) setHoveredCategory(target.category);
                }}
                onMouseLeave={() => setHoveredCategory(null)}
                onClick={(_, index) => {
                  const target = distribution.items[index];
                  if (target && onToggleCategoryFilter) {
                    onToggleCategoryFilter(target.category);
                  }
                }}
              >
                {distribution.items.map((entry) => {
                  const isDimmed =
                    focusedCategory !== null &&
                    focusedCategory !== entry.category;
                  return (
                    <Cell
                      key={entry.category}
                      fill={entry.color}
                      fillOpacity={isDimmed ? 0.35 : 1}
                      style={{
                        transition: 'fill-opacity 160ms ease',
                        outline: 'none',
                        cursor: onToggleCategoryFilter ? 'pointer' : 'default',
                      }}
                    />
                  );
                })}
              </Pie>
              <Tooltip
                content={<DonutTooltip />}
                wrapperStyle={{ zIndex: 500, pointerEvents: 'none' }}
              />
            </PieChart>

            <div
              aria-hidden="true"
              className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
            >
              <span
                data-testid="map-category-total"
                className="text-sm font-bold leading-none text-[#18181B] font-mono-tabular"
              >
                {distribution.totalStops}
              </span>
              <span className="text-[10px] leading-tight text-[#57534E] mt-0.5">
                durak
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 text-xs">
                <h3 className="font-semibold text-[#18181B]">
                  Kategori Dağılımı
                </h3>
                <span aria-hidden="true" className="text-[#A8A29E]">
                  ·
                </span>
                <span
                  data-testid="map-category-scope"
                  className="text-[#57534E]"
                >
                  {distribution.scopeLabel}
                </span>
              </div>
              <span className="text-[11px] text-[#57534E] font-mono-tabular">
                {distribution.items.length} kategori · {distribution.totalStops} durak
              </span>
            </div>

            <ul
              data-testid="map-category-legend"
              className="grid grid-cols-2 sm:grid-cols-3 gap-x-2 gap-y-1"
            >
              {distribution.items.map((item) => {
                const isSelected = activeCategoryFilter === item.category;
                const isHighlighted = focusedCategory === item.category;
                const isDimmed =
                  focusedCategory !== null && focusedCategory !== item.category;
                return (
                  <li key={item.category}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onMouseEnter={() => setHoveredCategory(item.category)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      onClick={() => onToggleCategoryFilter?.(item.category)}
                      title={`${item.label} duraklarını filtrele`}
                      className={`w-full flex items-center justify-between gap-2 px-1.5 py-1 rounded-md text-xs transition-all duration-150 ${
                        onToggleCategoryFilter ? 'cursor-pointer' : 'cursor-default'
                      } ${
                        isSelected
                          ? 'bg-white ring-1 ring-[#1E4D3B]/40 shadow-2xs'
                          : 'hover:bg-white/80'
                      } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span
                          className={`truncate ${
                            isHighlighted
                              ? 'font-semibold text-[#18181B]'
                              : 'text-[#18181B]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </span>
                      <span className="text-[11px] text-[#57534E] font-mono-tabular whitespace-nowrap shrink-0">
                        {item.count} · %{item.percentage}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
});
