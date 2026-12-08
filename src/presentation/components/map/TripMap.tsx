import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
} from 'lucide-react';
import type {
  StopCategory,
  TripDay,
  TripStop,
} from '../../../domain/entities/trip';
import {
  getCategoryLabel,
  getDayColor,
  TIME_BLOCK_LABELS,
} from '../../theme/tripPresentation';

const StopCategoryDonut = lazy(() =>
  import('./StopCategoryDonut').then((m) => ({ default: m.StopCategoryDonut })),
);

interface TripMapProps {
  city: string;
  days: TripDay[];
  activeDayFilter: number | 'all';
  activeCategoryFilter?: StopCategory | null;
  onChangeDayFilter: (day: number | 'all') => void;
  onToggleCategoryFilter?: (category: StopCategory) => void;
  selectedStopId: string | null;
  onSelectStop: (stopId: string) => void;
  verifyingProgress: { current: number; total: number } | null;
}

interface VerifiedPin {
  dayNumber: number;
  dayTitle: string;
  orderInDay: number;
  stop: TripStop;
  lat: number;
  lng: number;
  color: string;
}

function buildPopupElement(pin: VerifiedPin): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.style.minWidth = '190px';
  wrapper.style.maxWidth = '245px';

  const kicker = document.createElement('div');
  kicker.style.fontSize = '11px';
  kicker.style.fontWeight = '600';
  kicker.style.color = pin.color;
  kicker.style.marginBottom = '3px';
  kicker.textContent = `${pin.dayNumber}. Gün · ${TIME_BLOCK_LABELS[pin.stop.timeBlock]} · ${getCategoryLabel(pin.stop.category)}`;

  const title = document.createElement('div');
  title.style.fontSize = '14px';
  title.style.fontWeight = '700';
  title.style.color = '#18181B';
  title.style.marginBottom = '2px';
  title.textContent = pin.stop.placeName;

  const meta = document.createElement('div');
  meta.style.fontSize = '12px';
  meta.style.color = '#57534E';
  meta.style.marginBottom = '6px';
  meta.textContent = `${pin.stop.neighborhood} · ~${pin.stop.estimatedDurationMin} dk`;

  wrapper.appendChild(kicker);
  wrapper.appendChild(title);
  wrapper.appendChild(meta);

  if (pin.stop.shortTip) {
    const tip = document.createElement('p');
    tip.style.fontSize = '12px';
    tip.style.color = '#3F3F46';
    tip.style.margin = '0';
    tip.style.lineHeight = '1.45';
    tip.textContent = pin.stop.shortTip;
    wrapper.appendChild(tip);
  }

  return wrapper;
}

function flyMapToPins(map: L.Map, pins: readonly VerifiedPin[]): void {
  if (pins.length === 0) return;
  map.closePopup();

  if (pins.length === 1) {
    map.flyTo([pins[0].lat, pins[0].lng], 15, { duration: 0.6 });
    return;
  }

  const bounds = L.latLngBounds(
    pins.map((p) => [p.lat, p.lng] as [number, number]),
  );
  map.flyToBounds(bounds, {
    padding: [44, 44],
    maxZoom: 15,
    duration: 0.65,
  });
}

function createPinIcon(pin: VerifiedPin, isSelected: boolean): L.DivIcon {
  const safeOrder = Math.max(1, Math.trunc(pin.orderInDay));
  return L.divIcon({
    className: 'rotakarton-pin-wrapper',
    html: `<div class="rotakarton-pin ${isSelected ? 'is-selected' : ''}" style="background-color:${pin.color}">${safeOrder}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
}

export function TripMap({
  city,
  days,
  activeDayFilter,
  activeCategoryFilter = null,
  onChangeDayFilter,
  onToggleCategoryFilter,
  selectedStopId,
  onSelectStop,
  verifyingProgress,
}: TripMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByStopIdRef = useRef<Map<string, { marker: L.Marker; pin: VerifiedPin }>>(
    new Map(),
  );
  const prevSelectedIdRef = useRef<string | null>(null);
  const [isExpandedHeight, setIsExpandedHeight] = useState(false);
  const onSelectStopRef = useRef(onSelectStop);
  useEffect(() => {
    onSelectStopRef.current = onSelectStop;
  }, [onSelectStop]);

  const allVerifiedPins = useMemo<VerifiedPin[]>(() => {
    const pins: VerifiedPin[] = [];
    for (const day of days) {
      const color = getDayColor(day.dayNumber);
      let order = 0;
      for (const stop of day.stops) {
        order += 1;
        if (
          stop.verificationStatus === 'verified' &&
          typeof stop.lat === 'number' &&
          typeof stop.lng === 'number'
        ) {
          pins.push({
            dayNumber: day.dayNumber,
            dayTitle: day.title,
            orderInDay: order,
            stop,
            lat: stop.lat,
            lng: stop.lng,
            color,
          });
        }
      }
    }
    return pins;
  }, [days]);

  const visiblePins = useMemo(() => {
    return allVerifiedPins.filter((pin) => {
      if (activeDayFilter !== 'all' && pin.dayNumber !== activeDayFilter) {
        return false;
      }
      if (
        activeCategoryFilter !== null &&
        pin.stop.category !== activeCategoryFilter
      ) {
        return false;
      }
      return true;
    });
  }, [allVerifiedPins, activeDayFilter, activeCategoryFilter]);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [39.77, 30.52],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const osmLayer = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap katkıda bulunanlar',
        maxZoom: 19,
      },
    );

    const satelliteLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Uydu &copy; Esri, Maxar, Earthstar Geographics',
        maxZoom: 19,
      },
    );

    const topoLayer = L.tileLayer(
      'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      {
        attribution:
          '&copy; OpenStreetMap katkıda bulunanlar, SRTM | &copy; OpenTopoMap (CC-BY-SA)',
        maxZoom: 17,
      },
    );

    osmLayer.addTo(map);

    L.control
      .layers(
        {
          Standart: osmLayer,
          Uydu: satelliteLayer,
          Topoğrafik: topoLayer,
        },
        undefined,
        {
          position: 'topright',
          collapsed: window.innerWidth < 640,
        },
      )
      .addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(container);

    const markersMap = markersByStopIdRef.current;

    return () => {
      resizeObserver.disconnect();
      group.clearLayers();
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
      markersMap.clear();
    };
  }, []);

  // Rebuild markers & polylines ONLY when visiblePins change (never on selection click!)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markersByStopIdRef.current.clear();

    const byDay = new Map<number, VerifiedPin[]>();
    for (const pin of visiblePins) {
      const list = byDay.get(pin.dayNumber) ?? [];
      list.push(pin);
      byDay.set(pin.dayNumber, list);
    }

    for (const [dayNumber, dayPins] of byDay.entries()) {
      if (dayPins.length >= 2) {
        const latLngs = dayPins.map((p) => [p.lat, p.lng] as [number, number]);
        L.polyline(latLngs, {
          color: getDayColor(dayNumber),
          weight: 2.5,
          opacity: 0.72,
          dashArray: '6, 8',
          lineCap: 'round',
        }).addTo(group);
      }
    }

    const currentSelected = prevSelectedIdRef.current;
    for (const pin of visiblePins) {
      const isSelected = pin.stop.id === currentSelected;
      const marker = L.marker([pin.lat, pin.lng], {
        icon: createPinIcon(pin, isSelected),
        zIndexOffset: isSelected ? 500 : 0,
        title: `${pin.dayNumber}. Gün #${pin.orderInDay}: ${pin.stop.placeName}`,
      });

      marker.bindTooltip(
        `${pin.dayNumber}. Gün #${pin.orderInDay} · ${pin.stop.placeName}`,
        { direction: 'top', offset: [0, -14], opacity: 0.95 },
      );

      marker.bindPopup(buildPopupElement(pin), {
        closeButton: true,
        maxWidth: 260,
      });

      marker.on('click', () => {
        onSelectStopRef.current(pin.stop.id);
      });

      marker.addTo(group);
      markersByStopIdRef.current.set(pin.stop.id, { marker, pin });
    }
  }, [visiblePins]);

  // Lightweight O(1) marker selection toggle + flyTo (zero layer teardown!)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const prevId = prevSelectedIdRef.current;

    if (prevId && prevId !== selectedStopId) {
      const prevEntry = markersByStopIdRef.current.get(prevId);
      if (prevEntry) {
        prevEntry.marker.setIcon(createPinIcon(prevEntry.pin, false));
        prevEntry.marker.setZIndexOffset(0);
        prevEntry.marker.closePopup();
      }
    }

    prevSelectedIdRef.current = selectedStopId;

    if (!map || !selectedStopId) return;
    const nextEntry = markersByStopIdRef.current.get(selectedStopId);
    if (!nextEntry) return;

    map.invalidateSize({ animate: false });
    nextEntry.marker.setIcon(createPinIcon(nextEntry.pin, true));
    nextEntry.marker.setZIndexOffset(500);
    map.flyTo(nextEntry.marker.getLatLng(), Math.max(map.getZoom(), 15), {
      duration: 0.55,
    });
    nextEntry.marker.openPopup();
  }, [selectedStopId]);

  // Fit bounds when trip / day filter / pin coordinates change
  const filterSignature = useMemo(
    () =>
      `${city}:${activeDayFilter}:${visiblePins.map((p) => `${p.stop.id}:${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|')}`,
    [city, activeDayFilter, visiblePins],
  );

  const visiblePinsRef = useRef(visiblePins);
  useEffect(() => {
    visiblePinsRef.current = visiblePins;
  }, [visiblePins]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    flyMapToPins(map, visiblePinsRef.current);
  }, [filterSignature]);

  const dayNumbers = useMemo(() => days.map((d) => d.dayNumber), [days]);
  const activeDayIndex =
    activeDayFilter === 'all' ? -1 : dayNumbers.indexOf(activeDayFilter);

  const prevTargetDay =
    dayNumbers.length === 0
      ? null
      : activeDayFilter === 'all'
        ? dayNumbers[dayNumbers.length - 1]
        : activeDayIndex > 0
          ? dayNumbers[activeDayIndex - 1]
          : null;

  const nextTargetDay =
    dayNumbers.length === 0
      ? null
      : activeDayFilter === 'all'
        ? dayNumbers[0]
        : activeDayIndex >= 0 && activeDayIndex < dayNumbers.length - 1
          ? dayNumbers[activeDayIndex + 1]
          : null;

  const focusDayPins = useCallback(
    (targetDayNumber: number) => {
      const map = mapInstanceRef.current;
      if (!map) return;
      const targetPins = allVerifiedPins.filter(
        (pin) => pin.dayNumber === targetDayNumber,
      );
      flyMapToPins(map, targetPins);
    },
    [allVerifiedPins],
  );

  const handlePrevDay = () => {
    if (prevTargetDay === null) return;
    onChangeDayFilter(prevTargetDay);
    focusDayPins(prevTargetDay);
  };

  const handleNextDay = () => {
    if (nextTargetDay === null) return;
    onChangeDayFilter(nextTargetDay);
    focusDayPins(nextTargetDay);
  };

  const googleDirectionsUrl = useMemo(() => {
    if (visiblePins.length < 2) return null;
    const waypoints = visiblePins
      .slice(0, 10)
      .map((p) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`)
      .join('/');
    return `https://www.google.com/maps/dir/${waypoints}`;
  }, [visiblePins]);

  const handleFitAll = () => {
    if (activeDayFilter !== 'all') {
      onChangeDayFilter('all');
      return;
    }
    const map = mapInstanceRef.current;
    if (map) {
      flyMapToPins(map, visiblePins);
    }
  };

  return (
    <section
      aria-label="Rota Haritası"
      className="flex flex-col bg-white border border-[#E5E0D8] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
    >
      {/* Responsive Map Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 px-3 sm:px-4 py-3 border-b border-[#E5E0D8] bg-[#FAF8F5]/70">
        <div
          role="tablist"
          aria-label="Haritada gün filtresi"
          className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0 sm:flex-wrap"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeDayFilter === 'all'}
            onClick={() => onChangeDayFilter('all')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDayFilter === 'all'
                ? 'bg-[#1E4D3B] text-white'
                : 'text-[#57534E] hover:text-[#18181B] hover:bg-[#E5E0D8]/50'
            }`}
          >
            Tüm Günler
          </button>

          {days.map((day) => {
            const isActive = activeDayFilter === day.dayNumber;
            const color = getDayColor(day.dayNumber);
            return (
              <button
                key={day.dayNumber}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeDayFilter(day.dayNumber)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#18181B] ring-1 ring-[#18181B]/20 shadow-xs'
                    : 'text-[#57534E] hover:text-[#18181B] hover:bg-[#E5E0D8]/50'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: color }}
                />
                {day.dayNumber}. Gün
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
          {verifyingProgress && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E4D3B] font-mono-tabular whitespace-nowrap"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              Doğrulanıyor: {verifyingProgress.current}/{verifyingProgress.total}
            </span>
          )}

          <div
            data-testid="map-day-nav-bar"
            className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0"
          >
            <div
              role="group"
              aria-label="Önceki ve sonraki gün navigasyonu"
              className="inline-flex items-center h-8 bg-white border border-[#E5E0D8] rounded-md overflow-hidden shrink-0"
            >
              <button
                type="button"
                data-testid="map-prev-day-btn"
                onClick={handlePrevDay}
                disabled={prevTargetDay === null}
                title={
                  prevTargetDay !== null
                    ? `${prevTargetDay}. güne odaklan`
                    : 'Önceki gün yok'
                }
                aria-label="Önceki Gün"
                className="inline-flex items-center gap-1 h-full px-2 sm:px-2.5 text-xs font-medium text-[#18181B] hover:text-[#1E4D3B] hover:bg-[#FAF8F5] disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Önceki Gün</span>
              </button>
              <span aria-hidden="true" className="w-px h-4 bg-[#E5E0D8] shrink-0" />
              <button
                type="button"
                data-testid="map-next-day-btn"
                onClick={handleNextDay}
                disabled={nextTargetDay === null}
                title={
                  nextTargetDay !== null
                    ? `${nextTargetDay}. güne odaklan`
                    : 'Sonraki gün yok'
                }
                aria-label="Sonraki Gün"
                className="inline-flex items-center gap-1 h-full px-2 sm:px-2.5 text-xs font-medium text-[#18181B] hover:text-[#1E4D3B] hover:bg-[#FAF8F5] disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
              >
                <span className="hidden sm:inline">Sonraki Gün</span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>

            {googleDirectionsUrl && (
              <a
                href={googleDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={
                  activeDayFilter === 'all'
                    ? 'Görünür durakları Google Haritalar yol tarifi olarak aç'
                    : `${activeDayFilter}. gün duraklarını Google Haritalar yol tarifi olarak aç`
                }
                className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-[#1E4D3B] bg-[#1E4D3B]/8 hover:bg-[#1E4D3B]/15 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Yol Tarifi</span>
              </a>
            )}

            <button
              type="button"
              data-testid="map-fit-all-btn"
              onClick={handleFitAll}
              disabled={allVerifiedPins.length === 0}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-[#18181B] bg-white border border-[#E5E0D8] rounded-md hover:border-[#1E4D3B]/50 hover:text-[#1E4D3B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tümünü Gör</span>
            </button>

            <button
              type="button"
              aria-pressed={isExpandedHeight}
              aria-label={isExpandedHeight ? 'Haritayı küçült' : 'Haritayı büyüt'}
              title={isExpandedHeight ? 'Haritayı küçült' : 'Haritayı büyüt'}
              onClick={() => setIsExpandedHeight((prev) => !prev)}
              className="inline-flex items-center justify-center w-8 h-8 text-[#57534E] bg-white border border-[#E5E0D8] rounded-md hover:border-[#1E4D3B]/50 hover:text-[#1E4D3B] transition-colors shrink-0 cursor-pointer"
            >
              {isExpandedHeight ? (
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Expand className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Live Leaflet Canvas */}
      <div
        className={`relative w-full transition-[height] duration-200 ${
          isExpandedHeight
            ? 'h-[460px] sm:h-[540px] lg:h-[calc(100vh-200px)] lg:min-h-[540px]'
            : 'h-[300px] sm:h-[380px] lg:h-[calc(100vh-345px)] lg:min-h-[420px]'
        }`}
      >
        <div
          ref={mapContainerRef}
          data-testid="rotakarton-leaflet-map"
          className="w-full h-full z-0"
        />

        {visiblePins.length === 0 && (
          <div className="absolute inset-0 z-[400] flex items-center justify-center bg-[#FAF8F5]/85 backdrop-blur-[1px] p-6 text-center pointer-events-none">
            <div className="max-w-xs space-y-2">
              <MapPin
                className="w-6 h-6 mx-auto text-[#57534E]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#18181B]">
                Bu görünümde işaretli konum yok
              </p>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Durak kartlarından mekan adını düzenleyebilir veya Google Haritalar üzerinden açabilirsiniz.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Lazy-Loaded Stop Category Donut Chart */}
      <Suspense
        fallback={
          <div className="h-[108px] px-4 py-3 border-t border-[#E5E0D8] bg-[#FAF8F5]/70 animate-pulse" />
        }
      >
        <StopCategoryDonut
          days={days}
          activeDayFilter={activeDayFilter}
          activeCategoryFilter={activeCategoryFilter}
          onToggleCategoryFilter={onToggleCategoryFilter}
        />
      </Suspense>
    </section>
  );
}
