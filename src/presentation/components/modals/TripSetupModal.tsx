import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Loader2, Plus, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  QUICK_PROVINCE_SHORTCUTS,
  TURKEY_PROVINCES,
} from '../../../domain/constants/turkeyProvinces';
import {
  PRESET_PACES,
  PRESET_SEASONS,
  PRESET_THEMES,
  PRESET_TRANSPORTS,
  PRESET_WEATHERS,
  type ManualTripInput,
  type OrganizeTripInput,
  type Season,
  type TransportMode,
  type TripPace,
  type TripTheme,
  type WeatherCondition,
} from '../../../domain/entities/trip';
import {
  validateSingleCustomParam,
  validateTripParameters,
} from '../../../domain/services/inputGuard';
import { PII_LABELS, scrubPii } from '../../../domain/services/piiScrubber';
import {
  computeIsoEndDate,
  formatTripDateRangeTr,
  getTodayIsoDate,
  inferSeasonFromIsoDate,
} from '../../../domain/utils/dateUtils';

interface TripSetupModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  externalError?: string | null;
  onClearExternalError?: () => void;
  onClose: () => void;
  onSubmitAi: (input: OrganizeTripInput) => Promise<void>;
  onCreateBlankManual: (input: ManualTripInput) => void;
}

export function TripSetupModal({
  isOpen,
  isSubmitting,
  externalError,
  onClearExternalError,
  onClose,
  onSubmitAi,
  onCreateBlankManual,
}: TripSetupModalProps) {
  const [mode, setMode] = useState<'constraints' | 'notes'>('notes');
  const [city, setCity] = useState('Eskişehir');
  const [startDate, setStartDate] = useState(() => getTodayIsoDate());
  const [days, setDays] = useState(3);

  const [transportMode, setTransportMode] =
    useState<TransportMode>('Araçsız / Yürüyüş');
  const [customTransport, setCustomTransport] = useState('');
  const [useCustomTransport, setUseCustomTransport] = useState(false);

  const [pace, setPace] = useState<TripPace>('Dengeli');
  const [customPace, setCustomPace] = useState('');
  const [useCustomPace, setUseCustomPace] = useState(false);

  const [themes, setThemes] = useState<TripTheme[]>([
    'Kahve & Kafe',
    'Tarih & Müze',
    'Yürüyüş',
  ]);
  const [customThemeInput, setCustomThemeInput] = useState('');

  const [season, setSeason] = useState<Season>(() =>
    inferSeasonFromIsoDate(getTodayIsoDate()),
  );
  const [seasonTouched, setSeasonTouched] = useState(false);
  const [weatherConditions, setWeatherConditions] = useState<WeatherCondition[]>([
    'Güneşli',
    'Serin/Rüzgarlı',
  ]);
  const [messyNotes, setMessyNotes] = useState('');
  const [fillGaps, setFillGaps] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const livePiiPreview = useMemo(() => scrubPii(messyNotes), [messyNotes]);

  const effectiveTransport = useCustomTransport
    ? customTransport.trim()
    : transportMode;
  const effectivePace = useCustomPace ? customPace.trim() : pace;

  const customAddedThemes = useMemo(
    () =>
      themes.filter(
        (t) => !(PRESET_THEMES as readonly string[]).includes(String(t)),
      ),
    [themes],
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const clearErrors = () => {
    setValidationError(null);
    onClearExternalError?.();
  };

  const toggleTheme = (theme: TripTheme) => {
    clearErrors();
    setThemes((prev) =>
      prev.includes(theme) ? prev.filter((t) => t !== theme) : [...prev, theme],
    );
  };

  const handleAddCustomTheme = () => {
    clearErrors();
    const cleaned = customThemeInput.trim();
    if (!cleaned) return;

    const check = validateSingleCustomParam('themes', cleaned);
    if (!check.valid) {
      const msg = check.reason || 'Geçerli bir gezi teması gir.';
      setValidationError(msg);
      toast.warning(msg);
      return;
    }

    if (themes.length >= 12) {
      const msg = 'En fazla 12 öncelikli tema seçebilirsin.';
      setValidationError(msg);
      toast.warning(msg);
      return;
    }

    if (
      themes.some(
        (t) =>
          String(t).toLocaleLowerCase('tr-TR') ===
          cleaned.toLocaleLowerCase('tr-TR'),
      )
    ) {
      toast.info(`"${cleaned}" zaten temaların arasında.`);
      setCustomThemeInput('');
      return;
    }

    setThemes((prev) => [...prev, cleaned]);
    setCustomThemeInput('');
    toast.success(`"${cleaned}" öncelikli temalara eklendi.`);
  };

  const toggleWeather = (weather: WeatherCondition) => {
    setWeatherConditions((prev) => {
      if (prev.includes(weather)) {
        return prev.length > 1 ? prev.filter((w) => w !== weather) : prev;
      }
      return [...prev, weather];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    const check = validateTripParameters({
      city,
      transportMode: effectiveTransport,
      pace: effectivePace,
      themes: themes.map(String),
      mode,
      messyNotes,
    });

    if (!check.valid) {
      const msg =
        check.reason ||
        'Lütfen rota parametrelerini gerçekçi ve anlaşılır şekilde doldur.';
      setValidationError(msg);
      toast.warning(msg);
      return;
    }

    await onSubmitAi({
      mode,
      city: city.trim(),
      startDate: startDate || getTodayIsoDate(),
      days,
      transportMode: effectiveTransport,
      pace: effectivePace,
      themes,
      season,
      weatherConditions,
      messyNotes: mode === 'notes' ? messyNotes : undefined,
      fillGaps,
    });
  };

  const handleManualStart = () => {
    clearErrors();
    const check = validateTripParameters({
      city,
      transportMode: effectiveTransport || 'Araçsız / Yürüyüş',
      pace: effectivePace || 'Dengeli',
      themes: themes.map(String),
      mode: 'constraints',
    });
    if (!check.valid) {
      const msg =
        check.reason || 'Manuel rota için geçerli il ve parametreler seç.';
      setValidationError(msg);
      toast.warning(msg);
      return;
    }
    onCreateBlankManual({
      city: city.trim(),
      startDate: startDate || getTodayIsoDate(),
      days,
      transportMode: effectiveTransport || 'Araçsız / Yürüyüş',
      pace: effectivePace || 'Dengeli',
      themes,
      season,
      weatherConditions,
    });
  };

  const activeError = validationError || externalError || null;

  return (
    <div
      className="rk-fade-in fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-[#18181B]/45 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trip-setup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="rk-dialog-in w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[90dvh] bg-white border border-[#E5E0D8] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Modal Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E5E0D8] bg-[#FAF8F5] shrink-0">
          <div className="space-y-1">
            <h2
              id="trip-setup-title"
              className="text-lg sm:text-xl font-semibold text-[#18181B] tracking-tight"
            >
              Yeni Rota Oluştur
            </h2>
            <p className="text-xs text-[#57534E]">
              Türkiye’nin 81 ilinden seçim yap; ulaşım, tempo ve temalarını dilediğin gibi belirle.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            aria-label="Pencereyi kapat"
            onClick={onClose}
            className="p-2 -mr-1 text-[#57534E] hover:text-[#18181B] rounded-lg hover:bg-[#E5E0D8]/50 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sticky Mode Switcher */}
        <div className="px-5 sm:px-6 pt-4 pb-2 shrink-0 bg-white">
          <div
            role="tablist"
            aria-label="Rota oluşturma modu"
            className="grid grid-cols-2 gap-1 p-1 bg-[#FAF8F5] border border-[#E5E0D8] rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'notes'}
              onClick={() => {
                setMode('notes');
                clearErrors();
              }}
              className={`px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'notes'
                  ? 'bg-white text-[#1E4D3B] shadow-xs'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              Dağınık Notlarımı Düzenle
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'constraints'}
              onClick={() => {
                setMode('constraints');
                clearErrors();
              }}
              className={`px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'constraints'
                  ? 'bg-white text-[#1E4D3B] shadow-xs'
                  : 'text-[#57534E] hover:text-[#18181B]'
              }`}
            >
              Kısıta Göre Planla
            </button>
          </div>
        </div>

        {/* Scrollable Body + Sticky Footer */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col flex-1 min-h-0"
        >
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-5 space-y-1.5">
                <label
                  htmlFor="setup-city"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  İl Seçimi (81 İl)
                </label>
                <select
                  id="setup-city"
                  data-testid="province-select"
                  required
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    clearErrors();
                  }}
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B] cursor-pointer"
                >
                  {TURKEY_PROVINCES.map((prov) => (
                    <option key={prov.plate} value={prov.name}>
                      {prov.plate} — {prov.name}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {QUICK_PROVINCE_SHORTCUTS.map((shortcut) => (
                    <button
                      key={shortcut.province}
                      type="button"
                      onClick={() => {
                        setCity(shortcut.province);
                        clearErrors();
                      }}
                      className={`px-2 py-0.5 text-[11px] rounded-full border transition-colors cursor-pointer ${
                        city === shortcut.province
                          ? 'bg-[#1E4D3B]/10 border-[#1E4D3B]/40 text-[#1E4D3B] font-semibold'
                          : 'bg-white border-[#E5E0D8] text-[#57534E] hover:border-[#1E4D3B]/40 hover:text-[#1E4D3B]'
                      }`}
                    >
                      {shortcut.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <label
                  htmlFor="setup-start-date"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Gezi Başlangıç Tarihi
                </label>
                <input
                  id="setup-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setStartDate(nextDate);
                    if (!seasonTouched && nextDate) {
                      setSeason(inferSeasonFromIsoDate(nextDate));
                    }
                  }}
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B] font-mono-tabular"
                />
                <p className="text-[11px] text-[#57534E] font-mono-tabular">
                  {startDate
                    ? formatTripDateRangeTr(
                        startDate,
                        computeIsoEndDate(startDate, days),
                      )
                    : 'Tarih aralığı geçmiş rotalarda saklanır.'}
                </p>
              </div>

              <div className="sm:col-span-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="setup-days"
                    className="text-xs font-semibold text-[#18181B]"
                  >
                    Gün Sayısı
                  </label>
                  <span className="text-xs font-semibold text-[#1E4D3B] font-mono-tabular">
                    {days} Gün
                  </span>
                </div>
                <input
                  id="setup-days"
                  type="range"
                  min={1}
                  max={7}
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="w-full accent-[#1E4D3B] mt-2 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#78716C] font-mono-tabular">
                  <span>1</span>
                  <span>4</span>
                  <span>7</span>
                </div>
              </div>
            </div>

            {mode === 'notes' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="setup-messy-notes"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Kaydedilen Yerler &amp; Dağınık Notların (Instagram, WhatsApp, Notlar)
                  </label>
                  {messyNotes.length > 0 && (
                    <span className="text-[11px] font-mono-tabular text-[#78716C] shrink-0">
                      {messyNotes.length}/4000
                    </span>
                  )}
                </div>
                <textarea
                  id="setup-messy-notes"
                  rows={3}
                  maxLength={4000}
                  placeholder="Örn: Odunpazarı evleri, Sazova parkı, Porsuk kenarı kahve, çibörek yemeden dönme, Balmumu müzesi, Haller gençlik merkezi..."
                  value={messyNotes}
                  onChange={(e) => {
                    setMessyNotes(e.target.value);
                    clearErrors();
                  }}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B] leading-relaxed"
                />

                {livePiiPreview.redactionCount > 0 ? (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 p-3 rounded-lg bg-[#C2593F]/8 border border-[#C2593F]/25 text-xs text-[#7C2D12]"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#C2593F]" />
                    <div>
                      <span className="font-semibold">
                        Gizlilik Koruması ({livePiiPreview.redactionCount} hassas bilgi algılandı):
                      </span>{' '}
                      {livePiiPreview.detectedTypes
                        .map((t) => PII_LABELS[t])
                        .join(', ')}{' '}
                      plan oluşturulurken otomatik olarak gizlenecek.
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#57534E]">
                    Notlarındaki mekanlar semt yakınlığına göre günlere ayrılır ve haritada işaretlenir.
                  </p>
                )}

                <label className="inline-flex items-center gap-2 text-xs text-[#18181B] pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fillGaps}
                    onChange={(e) => setFillGaps(e.target.checked)}
                    className="w-4 h-4 accent-[#1E4D3B] rounded cursor-pointer"
                  />
                  Boş kalan zaman dilimlerini aynı semtteki gerçek mekanlarla tamamla
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#18181B]">
                  Ulaşım (Hazır Seçim veya Elle Gir)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_TRANSPORTS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={!useCustomTransport && transportMode === item}
                      onClick={() => {
                        setUseCustomTransport(false);
                        setTransportMode(item);
                        clearErrors();
                      }}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        !useCustomTransport && transportMode === item
                          ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                          : 'bg-[#FAF8F5] text-[#57534E] border-[#E5E0D8] hover:text-[#18181B]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={useCustomTransport}
                    onClick={() => {
                      setUseCustomTransport(true);
                      clearErrors();
                    }}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      useCustomTransport
                        ? 'bg-[#18181B] text-white border-[#18181B]'
                        : 'bg-white text-[#1E4D3B] border-[#1E4D3B]/35 hover:border-[#1E4D3B]'
                    }`}
                  >
                    + Elle Gir
                  </button>
                </div>
                {useCustomTransport && (
                  <input
                    type="text"
                    data-testid="custom-transport-input"
                    maxLength={60}
                    placeholder="Örn: Bisiklet, Tramvay, Motosiklet, Karavan..."
                    value={customTransport}
                    onChange={(e) => {
                      setCustomTransport(e.target.value);
                      clearErrors();
                    }}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#1E4D3B]/50 rounded-lg focus:outline-none focus:border-[#1E4D3B]"
                  />
                )}
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#18181B]">
                  Gezi Temposu (Hazır Seçim veya Elle Gir)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_PACES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={!useCustomPace && pace === item}
                      onClick={() => {
                        setUseCustomPace(false);
                        setPace(item);
                        clearErrors();
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        !useCustomPace && pace === item
                          ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                          : 'bg-[#FAF8F5] text-[#57534E] border-[#E5E0D8] hover:text-[#18181B]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={useCustomPace}
                    onClick={() => {
                      setUseCustomPace(true);
                      clearErrors();
                    }}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      useCustomPace
                        ? 'bg-[#18181B] text-white border-[#18181B]'
                        : 'bg-white text-[#1E4D3B] border-[#1E4D3B]/35 hover:border-[#1E4D3B]'
                    }`}
                  >
                    + Elle Gir
                  </button>
                </div>
                {useCustomPace && (
                  <input
                    type="text"
                    data-testid="custom-pace-input"
                    maxLength={60}
                    placeholder="Örn: Çocuklu aile temposu, Geç kahvaltılı sakin..."
                    value={customPace}
                    onChange={(e) => {
                      setCustomPace(e.target.value);
                      clearErrors();
                    }}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#1E4D3B]/50 rounded-lg focus:outline-none focus:border-[#1E4D3B]"
                  />
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-semibold text-[#18181B]">
                Öncelikli Temalar (Seç veya Özel Tema Ekle)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_THEMES.map((theme) => {
                  const active = themes.includes(theme);
                  return (
                    <button
                      key={theme}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleTheme(theme)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#18181B] text-white border-[#18181B]'
                          : 'bg-[#FAF8F5] text-[#57534E] border-[#E5E0D8] hover:text-[#18181B]'
                      }`}
                    >
                      {theme}
                    </button>
                  );
                })}

                {customAddedThemes.map((customTheme) => (
                  <button
                    key={String(customTheme)}
                    type="button"
                    onClick={() => toggleTheme(customTheme)}
                    title="Özel temayı kaldır"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border bg-[#1E4D3B] text-white border-[#1E4D3B] cursor-pointer"
                  >
                    <span>{String(customTheme)}</span>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  data-testid="custom-theme-input"
                  maxLength={50}
                  placeholder="Özel tema ekle (örn: Sokak fotoğrafçılığı, Sahaf & Kitapçı...)"
                  value={customThemeInput}
                  onChange={(e) => {
                    setCustomThemeInput(e.target.value);
                    clearErrors();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomTheme();
                    }
                  }}
                  className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTheme}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#1E4D3B] bg-[#FAF8F5] hover:bg-[#EFECE6] border border-[#E5E0D8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Ekle
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F0ECE4]">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#57534E]">
                  Bavul için Mevsim
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_SEASONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={season === s}
                      onClick={() => {
                        setSeason(s);
                        setSeasonTouched(true);
                      }}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                        season === s
                          ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                          : 'bg-[#FAF8F5] text-[#57534E] border-[#E5E0D8]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#57534E]">
                  Beklenen Hava
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_WEATHERS.map((w) => {
                    const active = weatherConditions.includes(w);
                    return (
                      <button
                        key={w}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleWeather(w)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                          active
                            ? 'bg-[#C2593F] text-white border-[#C2593F]'
                            : 'bg-[#FAF8F5] text-[#57534E] border-[#E5E0D8]'
                        }`}
                      >
                        {w}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {activeError && (
              <div
                role="alert"
                data-testid="setup-validation-alert"
                className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#C2593F]/10 border border-[#C2593F]/35 text-xs font-medium text-[#9A3412] leading-relaxed"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C2593F]" />
                <span>{activeError}</span>
              </div>
            )}
          </div>

          {/* Sticky Footer Actions — always reachable on mobile */}
          <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-[#E5E0D8] bg-[#FAF8F5]/80">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleManualStart}
              className="text-xs font-medium text-[#57534E] hover:text-[#18181B] underline underline-offset-4 text-left disabled:opacity-40 cursor-pointer"
            >
              Boş rota ile manuel başla
            </button>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#57534E] hover:text-[#18181B] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {isSubmitting && (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                )}
                {isSubmitting
                  ? 'Rota Denetleniyor...'
                  : mode === 'notes'
                    ? 'Notlarımı Rotaya Dönüştür'
                    : 'Rotayı Oluştur ve Doğrula'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
