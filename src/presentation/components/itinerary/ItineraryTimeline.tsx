import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Filter,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type {
  StopCategory,
  StopDraft,
  TransportMode,
  TripDay,
  TripStop,
} from '../../../domain/entities/trip';
import {
  computeDayRouteLegs,
  hasValidCoords,
  type RouteLegEstimate,
} from '../../../domain/services/routeOptimizer';
import { getCategoryLabel, getDayColor } from '../../theme/tripPresentation';
import { DaySectionHeader } from './DaySectionHeader';
import { RouteLegConnector } from './RouteLegConnector';
import { StopCard } from './StopCard';
import { StopForm } from './StopForm';

interface ItineraryTimelineProps {
  city: string;
  days: TripDay[];
  transportMode: TransportMode;
  selectedStopId: string | null;
  swappingStopId: string | null;
  activeDayFilter: number | 'all';
  activeCategoryFilter: StopCategory | null;
  onClearDayFilter: () => void;
  onClearCategoryFilter: () => void;
  onUpdateDayTitle: (dayNumber: number, nextTitle: string) => void;
  onAddDay: () => void;
  onRemoveDay: (dayNumber: number) => void;
  onSelectStop: (stopId: string) => void;
  onMoveStop: (
    sourceDayNumber: number,
    stopId: string,
    targetDayNumber: number,
    targetIndex: number,
  ) => void;
  onOptimizeDayRoute: (dayNumber: number) => void;
  onSwapStop: (dayNumber: number, stop: TripStop) => void;
  onRetryStopLocation: (dayNumber: number, stop: TripStop) => void;
  onUpdateStop: (
    dayNumber: number,
    stopId: string,
    updates: Partial<StopDraft>,
  ) => void;
  onDeleteStop: (dayNumber: number, stopId: string) => void;
  onAddManualStop: (dayNumber: number, newStop: StopDraft) => void;
}

interface DragPayload {
  sourceDayNumber: number;
  stopId: string;
}

const EMPTY_STOP_DRAFT: StopDraft = {
  placeName: '',
  neighborhood: '',
  timeBlock: 'OGLE',
  category: 'GEZI',
  estimatedDurationMin: 60,
  shortTip: '',
};

export function ItineraryTimeline({
  city,
  days,
  transportMode,
  selectedStopId,
  swappingStopId,
  activeDayFilter,
  activeCategoryFilter,
  onClearDayFilter,
  onClearCategoryFilter,
  onUpdateDayTitle,
  onAddDay,
  onRemoveDay,
  onSelectStop,
  onMoveStop,
  onOptimizeDayRoute,
  onSwapStop,
  onRetryStopLocation,
  onUpdateStop,
  onDeleteStop,
  onAddManualStop,
}: ItineraryTimelineProps) {
  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);
  const [editingStopId, setEditingStopId] = useState<string | null>(null);
  const [addingDayNumber, setAddingDayNumber] = useState<number | null>(null);
  const [calculatedDays, setCalculatedDays] = useState<Set<number>>(
    () => new Set(),
  );
  const [collapsedDays, setCollapsedDays] = useState<Set<number>>(
    () => new Set(),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLegTooltipKey, setActiveLegTooltipKey] = useState<string | null>(
    null,
  );

  const normalizedSearch = searchQuery.trim().toLocaleLowerCase('tr-TR');
  const totalStopsCount = useMemo(
    () => days.reduce((sum, d) => sum + d.stops.length, 0),
    [days],
  );

  const toggleDayCollapsed = useCallback((dayNumber: number) => {
    setCollapsedDays((prev) => {
      const next = new Set(prev);
      if (next.has(dayNumber)) next.delete(dayNumber);
      else next.add(dayNumber);
      return next;
    });
  }, []);

  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());

  const registerCardRef = useCallback(
    (stopId: string, el: HTMLElement | null) => {
      if (el) cardRefs.current.set(stopId, el);
      else cardRefs.current.delete(stopId);
    },
    [],
  );

  useEffect(() => {
    if (!selectedStopId) return;
    const el = cardRefs.current.get(selectedStopId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedStopId]);

  const handleCommitEdit = useCallback(
    (dayNumber: number, stopId: string, draft: StopDraft) => {
      onUpdateStop(dayNumber, stopId, draft);
      setEditingStopId(null);
    },
    [onUpdateStop],
  );

  const handleDragStartStop = useCallback(
    (sourceDayNumber: number, stopId: string) => {
      setDragPayload({ sourceDayNumber, stopId });
    },
    [],
  );

  const handleDragEndStop = useCallback(() => {
    setDragPayload(null);
    setDropTargetKey(null);
  }, []);

  const visibleDays =
    activeDayFilter === 'all'
      ? days
      : days.filter((d) => d.dayNumber === activeDayFilter);

  const hasActiveFilters =
    (activeDayFilter !== 'all' && days.length > 1) ||
    activeCategoryFilter !== null;
  const allVisibleCollapsed =
    visibleDays.length > 1 &&
    visibleDays.every((d) => collapsedDays.has(d.dayNumber));
  const showTimelineToolbar = totalStopsCount >= 5 || visibleDays.length >= 2;

  return (
    <div className="space-y-5 sm:space-y-6" aria-label="Günlük Rota Zaman Çizelgesi">
      {showTimelineToolbar && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {totalStopsCount >= 5 ? (
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Durak veya semt ara"
                placeholder="Durak, semt veya not ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-8 py-1.5 text-xs bg-white border border-[#E5E0D8] rounded-lg shadow-[0_1px_2px_rgba(24,24,27,0.03)] focus:outline-none focus:border-[#1E4D3B]"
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
          ) : (
            <div />
          )}

          {visibleDays.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                if (allVisibleCollapsed) {
                  setCollapsedDays(new Set());
                } else {
                  setCollapsedDays(
                    new Set(visibleDays.map((d) => d.dayNumber)),
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#18181B] bg-white border border-[#E5E0D8] hover:border-[#C8C0B4] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {allVisibleCollapsed ? (
                <>
                  <ChevronsUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tümünü Aç</span>
                </>
              ) : (
                <>
                  <ChevronsDownUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tümünü Daralt</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#1E4D3B]/8 border border-[#1E4D3B]/20 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-medium text-[#1E4D3B]">
            <Filter className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {activeDayFilter !== 'all' && days.length > 1 && (
              <span>
                Yalnızca <strong>{activeDayFilter}. Gün</strong>
              </span>
            )}
            {activeDayFilter !== 'all' &&
              days.length > 1 &&
              activeCategoryFilter !== null && (
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
              )}
            {activeCategoryFilter !== null && (
              <span>
                Kategori: <strong>{getCategoryLabel(activeCategoryFilter)}</strong>
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {activeCategoryFilter !== null && (
              <button
                type="button"
                onClick={onClearCategoryFilter}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1E4D3B] bg-white border border-[#1E4D3B]/25 hover:border-[#1E4D3B]/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-3 h-3" aria-hidden="true" />
                Kategoriyi Temizle
              </button>
            )}
            {activeDayFilter !== 'all' && days.length > 1 && (
              <button
                type="button"
                onClick={onClearDayFilter}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1E4D3B] bg-white border border-[#1E4D3B]/25 hover:border-[#1E4D3B]/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-3 h-3" aria-hidden="true" />
                Tüm Günleri Göster
              </button>
            )}
          </div>
        </div>
      )}

      {visibleDays.map((day) => {
        const dayColor = getDayColor(day.dayNumber);
        const dayDropKey = `day-${day.dayNumber}-end`;
        const canOptimize = day.stops.filter(hasValidCoords).length >= 2;
        const isCollapsed = collapsedDays.has(day.dayNumber);
        const isRouteCalculated =
          calculatedDays.has(day.dayNumber) &&
          activeCategoryFilter === null &&
          !normalizedSearch;
        const dayLegs = isRouteCalculated
          ? computeDayRouteLegs(day.stops, transportMode)
          : [];
        const legByFromId = new Map<string, RouteLegEstimate>(
          dayLegs.map((leg) => [leg.fromStopId, leg]),
        );

        const indexedStops = day.stops
          .map((stop, idx) => ({ stop, originalIndex: idx }))
          .filter(({ stop }) => {
            if (
              activeCategoryFilter !== null &&
              stop.category !== activeCategoryFilter
            ) {
              return false;
            }
            if (normalizedSearch) {
              const hay =
                `${stop.placeName} ${stop.neighborhood} ${stop.shortTip}`.toLocaleLowerCase(
                  'tr-TR',
                );
              if (!hay.includes(normalizedSearch)) return false;
            }
            return true;
          });

        return (
          <section
            key={day.dayNumber}
            aria-label={`${day.dayNumber}. Gün: ${day.title}`}
            className="space-y-3"
          >
            <DaySectionHeader
              day={day}
              dayColor={dayColor}
              canOptimize={canOptimize}
              canRemoveDay={days.length > 1}
              isCollapsed={isCollapsed}
              onToggleCollapse={() => toggleDayCollapsed(day.dayNumber)}
              onUpdateDayTitle={onUpdateDayTitle}
              onRemoveDay={onRemoveDay}
              onOptimize={() => {
                onOptimizeDayRoute(day.dayNumber);
                setCalculatedDays((prev) => {
                  const next = new Set(prev);
                  next.add(day.dayNumber);
                  return next;
                });
              }}
              onToggleAddForm={() => {
                if (isCollapsed) toggleDayCollapsed(day.dayNumber);
                setAddingDayNumber((prev) =>
                  prev === day.dayNumber ? null : day.dayNumber,
                );
              }}
            />

            {!isCollapsed && addingDayNumber === day.dayNumber && (
              <StopForm
                mode="add"
                city={city}
                dayNumber={day.dayNumber}
                idPrefix={`add-${day.dayNumber}`}
                initialDraft={EMPTY_STOP_DRAFT}
                onSubmit={(draft) => {
                  onAddManualStop(day.dayNumber, draft);
                  setAddingDayNumber(null);
                }}
                onCancel={() => setAddingDayNumber(null)}
              />
            )}

            {!isCollapsed && (
              <div className="space-y-2.5">
                {indexedStops.length === 0 &&
                (activeCategoryFilter !== null || Boolean(normalizedSearch)) &&
                day.stops.length > 0 ? (
                  <p className="py-4 px-3 rounded-lg border border-dashed border-[#E5E0D8] text-center text-xs text-[#78716C] bg-[#FAF8F5]/60">
                    {normalizedSearch
                      ? `Bu günde "${searchQuery.trim()}" ile eşleşen durak yok.`
                      : `Bu günde "${activeCategoryFilter ? getCategoryLabel(activeCategoryFilter) : ''}" kategorisinde durak yok.`}
                  </p>
                ) : (
                  indexedStops.map(({ stop, originalIndex }, visibleIdx) => {
                    const dropKey = `day-${day.dayNumber}-idx-${originalIndex}`;
                    const legAfter =
                      visibleIdx < indexedStops.length - 1
                        ? (legByFromId.get(stop.id) ?? null)
                        : null;
                    const legKey = `${day.dayNumber}-${originalIndex}`;

                    return (
                      <Fragment key={stop.id}>
                        <StopCard
                          city={city}
                          dayNumber={day.dayNumber}
                          days={days}
                          stop={stop}
                          stopIndex={originalIndex}
                          stopsCountInDay={day.stops.length}
                          dayColor={dayColor}
                          isSelected={selectedStopId === stop.id}
                          isSwapping={swappingStopId === stop.id}
                          isEditing={editingStopId === stop.id}
                          isDropTarget={dropTargetKey === dropKey}
                          isDraggingThis={dragPayload?.stopId === stop.id}
                          registerRef={registerCardRef}
                          onSelectStop={onSelectStop}
                          onStartEdit={setEditingStopId}
                          onCancelEdit={() => setEditingStopId(null)}
                          onCommitEdit={handleCommitEdit}
                          onSwapStop={onSwapStop}
                          onRetryStopLocation={onRetryStopLocation}
                          onDeleteStop={onDeleteStop}
                          onMoveStop={onMoveStop}
                          onDragStartStop={handleDragStartStop}
                          onDragOverCard={() => {
                            if (dropTargetKey !== dropKey) {
                              setDropTargetKey(dropKey);
                            }
                          }}
                          onDragLeaveCard={() => {
                            if (dropTargetKey === dropKey) {
                              setDropTargetKey(null);
                            }
                          }}
                          onDropOnCard={() => {
                            setDropTargetKey(null);
                            if (dragPayload && dragPayload.stopId !== stop.id) {
                              onMoveStop(
                                dragPayload.sourceDayNumber,
                                dragPayload.stopId,
                                day.dayNumber,
                                originalIndex,
                              );
                            }
                            setDragPayload(null);
                          }}
                          onDragEndStop={handleDragEndStop}
                        />

                        {legAfter && (
                          <RouteLegConnector
                            dayNumber={day.dayNumber}
                            stopIndex={originalIndex}
                            leg={legAfter}
                            isTooltipOpen={activeLegTooltipKey === legKey}
                            onOpenTooltip={() => setActiveLegTooltipKey(legKey)}
                            onCloseTooltip={() =>
                              setActiveLegTooltipKey((prev) =>
                                prev === legKey ? null : prev,
                              )
                            }
                            onToggleTooltip={() =>
                              setActiveLegTooltipKey((prev) =>
                                prev === legKey ? null : legKey,
                              )
                            }
                          />
                        )}
                      </Fragment>
                    );
                  })
                )}

                {/* End-of-day drop zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dropTargetKey !== dayDropKey) {
                      setDropTargetKey(dayDropKey);
                    }
                  }}
                  onDragLeave={() => {
                    if (dropTargetKey === dayDropKey) {
                      setDropTargetKey(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropTargetKey(null);
                    if (dragPayload) {
                      onMoveStop(
                        dragPayload.sourceDayNumber,
                        dragPayload.stopId,
                        day.dayNumber,
                        day.stops.length,
                      );
                    }
                    setDragPayload(null);
                  }}
                  className={`rounded-lg border border-dashed transition-colors text-center text-xs ${
                    day.stops.length === 0
                      ? 'py-6 px-3 border-[#D6CFC4] text-[#57534E] bg-[#FAF8F5]/60'
                      : dragPayload
                        ? 'py-3 border-[#1E4D3B]/45 text-[#1E4D3B] bg-[#1E4D3B]/[0.03]'
                        : 'h-1 border-transparent'
                  } ${
                    dropTargetKey === dayDropKey
                      ? 'border-[#1E4D3B] bg-[#1E4D3B]/10 text-[#1E4D3B] py-3'
                      : ''
                  }`}
                >
                  {day.stops.length === 0
                    ? 'Bu günde henüz durak yok. Başka günden sürükleyebilir veya "+ Durak Ekle" ile ekleyebilirsin.'
                    : dragPayload
                      ? `${day.dayNumber}. gün sonuna bırak`
                      : ''}
                </div>
              </div>
            )}
          </section>
        );
      })}

      {activeDayFilter === 'all' && days.length < 14 && (
        <button
          type="button"
          onClick={onAddDay}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-dashed border-[#D6CFC4] bg-white/60 hover:bg-white hover:border-[#1E4D3B]/50 text-xs font-semibold text-[#57534E] hover:text-[#1E4D3B] transition-all duration-150 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{days.length + 1}. Günü Ekle</span>
        </button>
      )}
    </div>
  );
}
