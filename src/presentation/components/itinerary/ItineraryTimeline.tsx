import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import type {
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
import { getDayColor } from '../../theme/tripPresentation';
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
  onSelectStop: (stopId: string) => void;
  onMoveStop: (
    sourceDayNumber: number,
    stopId: string,
    targetDayNumber: number,
    targetIndex: number,
  ) => void;
  onOptimizeDayRoute: (dayNumber: number) => void;
  onSwapStop: (dayNumber: number, stop: TripStop) => void;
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
  onSelectStop,
  onMoveStop,
  onOptimizeDayRoute,
  onSwapStop,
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
  const [activeLegTooltipKey, setActiveLegTooltipKey] = useState<string | null>(
    null,
  );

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

  return (
    <div className="space-y-8" aria-label="Günlük Rota Zaman Çizelgesi">
      {visibleDays.map((day) => {
        const dayColor = getDayColor(day.dayNumber);
        const dayDropKey = `day-${day.dayNumber}-end`;
        const canOptimize = day.stops.filter(hasValidCoords).length >= 2;
        const isRouteCalculated = calculatedDays.has(day.dayNumber);
        const dayLegs = isRouteCalculated
          ? computeDayRouteLegs(day.stops, transportMode)
          : [];
        const legByFromId = new Map<string, RouteLegEstimate>(
          dayLegs.map((leg) => [leg.fromStopId, leg]),
        );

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
              onOptimize={() => {
                onOptimizeDayRoute(day.dayNumber);
                setCalculatedDays((prev) => {
                  const next = new Set(prev);
                  next.add(day.dayNumber);
                  return next;
                });
              }}
              onToggleAddForm={() =>
                setAddingDayNumber((prev) =>
                  prev === day.dayNumber ? null : day.dayNumber,
                )
              }
            />

            {addingDayNumber === day.dayNumber && (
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

            <div className="space-y-2.5">
              {day.stops.map((stop, idx) => {
                const dropKey = `day-${day.dayNumber}-idx-${idx}`;
                const legAfter =
                  idx < day.stops.length - 1
                    ? (legByFromId.get(stop.id) ?? null)
                    : null;
                const legKey = `${day.dayNumber}-${idx}`;

                return (
                  <Fragment key={stop.id}>
                    <StopCard
                      city={city}
                      dayNumber={day.dayNumber}
                      days={days}
                      stop={stop}
                      stopIndex={idx}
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
                            idx,
                          );
                        }
                        setDragPayload(null);
                      }}
                      onDragEndStop={handleDragEndStop}
                    />

                    {legAfter && (
                      <RouteLegConnector
                        dayNumber={day.dayNumber}
                        stopIndex={idx}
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
              })}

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
          </section>
        );
      })}
    </div>
  );
}
