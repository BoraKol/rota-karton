import { useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  PACKING_CATEGORY_ORDER,
  PACKING_TRANSPORTS,
  PRESET_ACTIVITIES,
  PRESET_SEASONS,
  PRESET_WEATHERS,
  type ActivityType,
  type PackingCategory,
  type PackingConfig,
  type PackingItem,
  type WeatherCondition,
} from '../../../domain/entities/trip';
import { getPackingProgress } from '../../../domain/services/packingEngine';

interface PackingPlannerProps {
  config: PackingConfig;
  items: PackingItem[];
  onUpdateConfig: (nextConfig: PackingConfig) => void;
  onToggleItem: (itemId: string) => void;
  onToggleCategory: (category: PackingCategory, checked: boolean) => void;
  onChangeQuantity: (itemId: string, delta: number) => void;
  onAddCustomItem: (
    name: string,
    category: PackingCategory,
    quantity: number,
  ) => void;
  onDeleteItem: (itemId: string) => void;
  onResetPacking: () => void;
}

const QUICK_CUSTOM_SUGGESTIONS: ReadonlyArray<{
  name: string;
  category: PackingCategory;
}> = [
  { name: 'Kulaklık', category: 'Teknoloji & Şarj' },
  { name: 'Su matarası', category: 'Temel Hazırlık' },
  { name: 'Kitap / E-okuyucu', category: 'Temel Hazırlık' },
  { name: 'Kişisel ilaçlar', category: 'Kişisel Bakım' },
  { name: 'Fotoğraf makinesi', category: 'Teknoloji & Şarj' },
  { name: 'Boyun yastığı', category: 'Temel Hazırlık' },
];

export function PackingPlanner({
  config,
  items,
  onUpdateConfig,
  onToggleItem,
  onToggleCategory,
  onChangeQuantity,
  onAddCustomItem,
  onDeleteItem,
  onResetPacking,
}: PackingPlannerProps) {
  const [onlyRemaining, setOnlyRemaining] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] =
    useState<PackingCategory>('Temel Hazırlık');
  const [customQty, setCustomQty] = useState(1);

  const progress = useMemo(() => getPackingProgress(items), [items]);
  const normalizedSearch = searchQuery.trim().toLocaleLowerCase('tr-TR');

  const availableSuggestions = useMemo(() => {
    const existing = new Set(
      items.map((i) => i.name.trim().toLocaleLowerCase('tr-TR')),
    );
    return QUICK_CUSTOM_SUGGESTIONS.filter(
      (s) => !existing.has(s.name.toLocaleLowerCase('tr-TR')),
    );
  }, [items]);

  const groupedItems = useMemo(() => {
    const filtered = items.filter((item) => {
      if (onlyRemaining && item.checked) return false;
      if (normalizedSearch) {
        const hay = `${item.name} ${item.note ?? ''}`.toLocaleLowerCase('tr-TR');
        if (!hay.includes(normalizedSearch)) return false;
      }
      return true;
    });
    const map = new Map<PackingCategory, PackingItem[]>();
    for (const cat of PACKING_CATEGORY_ORDER) {
      map.set(cat, []);
    }
    for (const item of filtered) {
      const bucket = map.get(item.category) ?? [];
      bucket.push(item);
      map.set(item.category, bucket);
    }
    return PACKING_CATEGORY_ORDER.map((category) => ({
      category,
      items: map.get(category) ?? [],
    })).filter((group) => group.items.length > 0);
  }, [items, onlyRemaining, normalizedSearch]);

  const toggleWeather = (weather: WeatherCondition) => {
    const exists = config.weatherConditions.includes(weather);
    const next = exists
      ? config.weatherConditions.filter((w) => w !== weather)
      : [...config.weatherConditions, weather];
    onUpdateConfig({
      ...config,
      weatherConditions: next.length > 0 ? next : [weather],
    });
  };

  const toggleActivity = (activity: ActivityType) => {
    const exists = config.activities.includes(activity);
    const next = exists
      ? config.activities.filter((a) => a !== activity)
      : [...config.activities, activity];
    onUpdateConfig({
      ...config,
      activities: next,
    });
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onAddCustomItem(
      customName.trim(),
      customCategory,
      Math.min(99, Math.max(1, Math.round(customQty) || 1)),
    );
    setCustomName('');
    setCustomQty(1);
  };

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progress.percentage / 100) * circumference;

  return (
    <div className="max-w-6xl mx-auto space-y-5 sm:space-y-6">
      <section
        aria-label="Bavul Ayarları"
        className="bg-white border border-[#E5E0D8] rounded-xl p-4 sm:p-6 space-y-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E5E0D8]">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-semibold text-[#18181B] tracking-tight">
              Dinamik Bavul Planlayıcı
            </h2>
            <p className="text-sm text-[#57534E]">
              Gün sayısı, hava durumu, ulaşım ve aktiviteye göre anında hesaplanır; işaretlediğin eşyalar korunur.
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0 bg-[#FAF8F5] border border-[#E5E0D8] rounded-xl px-4 py-3">
            <svg
              width="54"
              height="54"
              viewBox="0 0 54 54"
              className="-rotate-90 shrink-0"
              aria-hidden="true"
            >
              <circle
                cx="27"
                cy="27"
                r={radius}
                fill="none"
                stroke="#E5E0D8"
                strokeWidth="4.5"
              />
              <circle
                cx="27"
                cy="27"
                r={radius}
                fill="none"
                stroke="#1E4D3B"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-200"
              />
            </svg>
            <div className="space-y-1 min-w-[145px] sm:min-w-[160px]">
              <div className="text-xs sm:text-sm font-semibold text-[#18181B] font-mono-tabular">
                %{progress.percentage} Hazır — {progress.checkedCount} /{' '}
                {progress.totalCount} Eşya
              </div>
              <div className="w-full h-1.5 bg-[#E5E0D8] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1E4D3B] transition-all duration-200"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#57534E]">
              Seyahat Süresi (1–14 Gün)
            </span>
            <div className="inline-flex items-center border border-[#E5E0D8] rounded-lg bg-[#FAF8F5] p-1">
              <button
                type="button"
                aria-label="Gün sayısını azalt"
                disabled={config.days <= 1}
                onClick={() =>
                  onUpdateConfig({ ...config, days: Math.max(1, config.days - 1) })
                }
                className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center rounded-md text-[#18181B] hover:bg-white disabled:opacity-35 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span
                data-testid="packing-days-value"
                className="px-4 text-sm font-semibold text-[#18181B] font-mono-tabular"
              >
                {config.days} Gün
              </span>
              <button
                type="button"
                aria-label="Gün sayısını artır"
                disabled={config.days >= 14}
                onClick={() =>
                  onUpdateConfig({
                    ...config,
                    days: Math.min(14, config.days + 1),
                  })
                }
                className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center rounded-md text-[#18181B] hover:bg-white disabled:opacity-35 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#57534E]">
              Mevsim
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_SEASONS.map((season) => {
                const active = config.season === season;
                return (
                  <button
                    key={season}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateConfig({ ...config, season })}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                        : 'bg-[#FAF8F5] text-[#57534E] border-[#E5E0D8] hover:border-[#1E4D3B]/40 hover:text-[#18181B]'
                    }`}
                  >
                    {season}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 lg:col-span-2">
            <span className="block text-xs font-semibold text-[#57534E]">
              Ulaşım Biçimi
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PACKING_TRANSPORTS.map((mode) => {
                const active = config.transportMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onUpdateConfig({ ...config, transportMode: mode })
                    }
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                        : 'bg-[#FAF8F5] text-[#57534E] border-[#E5E0D8] hover:border-[#1E4D3B]/40 hover:text-[#18181B]'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 md:col-span-2">
            <span className="block text-xs font-semibold text-[#57534E]">
              Beklenen Hava Koşulları
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_WEATHERS.map((weather) => {
                const active = config.weatherConditions.includes(weather);
                return (
                  <button
                    key={weather}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleWeather(weather)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#C2593F] text-white border-[#C2593F]'
                        : 'bg-[#FAF8F5] text-[#57534E] border-[#E5E0D8] hover:border-[#C2593F]/40 hover:text-[#18181B]'
                    }`}
                  >
                    {weather}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 md:col-span-2">
            <span className="block text-xs font-semibold text-[#57534E]">
              Planlanan Aktiviteler
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_ACTIVITIES.map((activity) => {
                const active = config.activities.includes(activity);
                return (
                  <button
                    key={activity}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleActivity(activity)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#18181B] text-white border-[#18181B]'
                        : 'bg-[#FAF8F5] text-[#57534E] border-[#E5E0D8] hover:border-[#18181B]/40 hover:text-[#18181B]'
                    }`}
                  >
                    {activity}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile-Safe Toolbar: Custom Add + Filters */}
      <div className="bg-white border border-[#E5E0D8] rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(24,24,27,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form
            onSubmit={handleAddCustom}
            className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1 min-w-0"
          >
          <label htmlFor="custom-pack-item" className="sr-only">
            Özel eşya adı
          </label>
          <input
            id="custom-pack-item"
            type="text"
            maxLength={120}
            placeholder="Özel eşya ekle (örn: Fotoğraf makinesi, kitap...)"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            className="w-full sm:flex-1 sm:min-w-0 px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
          />
          <div className="flex items-center gap-2">
            <select
              aria-label="Özel eşya kategorisi"
              value={customCategory}
              onChange={(e) =>
                setCustomCategory(e.target.value as PackingCategory)
              }
              className="flex-1 sm:flex-initial px-2.5 py-2 text-xs font-medium bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg"
            >
              {PACKING_CATEGORY_ORDER.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              aria-label="Özel eşya adedi"
              type="number"
              inputMode="numeric"
              min={1}
              max={99}
              value={customQty}
              onChange={(e) =>
                setCustomQty(
                  Math.min(99, Math.max(1, Math.round(Number(e.target.value) || 1))),
                )
              }
              className="w-16 px-2.5 py-2 text-xs font-mono-tabular bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Ekle
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:flex-initial sm:w-44">
            <Search
              className="w-3.5 h-3.5 text-[#78716C] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Bavul eşyalarında ara"
              placeholder="Eşya ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-2 text-xs bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg focus:outline-none focus:border-[#1E4D3B]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Aramayı temizle"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#18181B] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            aria-pressed={onlyRemaining}
            onClick={() => setOnlyRemaining((prev) => !prev)}
            className={`flex-1 sm:flex-initial px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              onlyRemaining
                ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                : 'bg-[#FAF8F5] text-[#18181B] border-[#E5E0D8] hover:border-[#1E4D3B]/40'
            }`}
          >
            Sadece Eksikleri Göster
          </button>

          <button
            type="button"
            onClick={onResetPacking}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#18181B] bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Sıfırla
          </button>
        </div>
        </div>

        {availableSuggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F2EFE8]">
            <span className="text-[11px] font-medium text-[#78716C] mr-1">
              Hızlı ekle:
            </span>
            {availableSuggestions.map((suggestion) => (
              <button
                key={suggestion.name}
                type="button"
                onClick={() =>
                  onAddCustomItem(suggestion.name, suggestion.category, 1)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#57534E] bg-[#FAF8F5] border border-[#E5E0D8] hover:border-[#1E4D3B]/45 hover:text-[#1E4D3B] hover:bg-white rounded-full transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                {suggestion.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Categorized Checklist Grid */}
      {groupedItems.length === 0 ? (
        <div className="bg-white border border-[#E5E0D8] rounded-xl p-10 text-center space-y-2.5 shadow-[0_1px_2px_rgba(24,24,27,0.04)]">
          <div className="w-10 h-10 mx-auto rounded-full bg-[#1E4D3B]/10 text-[#1E4D3B] flex items-center justify-center">
            {normalizedSearch ? (
              <Search className="w-5 h-5" />
            ) : (
              <Check className="w-5 h-5" />
            )}
          </div>
          <p className="text-base font-semibold text-[#18181B]">
            {normalizedSearch
              ? `"${searchQuery.trim()}" ile eşleşen eşya bulunamadı`
              : onlyRemaining
                ? 'Tüm eşyalar bavulda!'
                : 'Bavul listesi boş'}
          </p>
          <p className="text-sm text-[#57534E]">
            {normalizedSearch
              ? 'Farklı bir kelime deneyebilir veya arama filtresini temizleyebilirsin.'
              : onlyRemaining
                ? 'Eksik eşya kalmadı. Tüm listeyi görmek için “Sadece Eksikleri Göster” filtresini kapatabilirsin.'
                : 'Yukarıdaki alandan özel eşya ekleyebilir veya Sıfırla ile listeyi yeniden oluşturabilirsin.'}
          </p>
          {normalizedSearch && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1E4D3B] bg-[#1E4D3B]/8 hover:bg-[#1E4D3B]/15 rounded-lg transition-colors cursor-pointer"
            >
              Aramayı Temizle
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {groupedItems.map(({ category, items: catItems }) => {
            const catChecked = catItems.filter((i) => i.checked).length;
            const catAllChecked =
              catItems.length > 0 && catChecked === catItems.length;
            const catPct =
              catItems.length > 0
                ? Math.round((catChecked / catItems.length) * 100)
                : 0;
            return (
              <section
                key={category}
                aria-label={category}
                className="bg-white border border-[#E5E0D8] rounded-xl p-4 sm:p-5 space-y-3 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
              >
                <div className="space-y-2 pb-2.5 border-b border-[#E5E0D8]">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#18181B]">
                      {category}
                    </h3>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleCategory(category, !catAllChecked)
                        }
                        title={
                          catAllChecked
                            ? `${category} işaretlerini kaldır`
                            : `${category} tümünü işaretle`
                        }
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#57534E] hover:text-[#1E4D3B] hover:bg-[#1E4D3B]/8 rounded-md transition-colors cursor-pointer"
                      >
                        <CheckCheck className="w-3 h-3" aria-hidden="true" />
                        <span>{catAllChecked ? 'Temizle' : 'Tümü'}</span>
                      </button>
                      <span
                        className={`text-xs font-mono-tabular font-semibold ${
                          catPct === 100 ? 'text-[#1E4D3B]' : 'text-[#57534E]'
                        }`}
                      >
                        {catChecked}/{catItems.length}
                      </span>
                    </div>
                  </div>
                  <div
                    aria-hidden="true"
                    className="w-full h-1 bg-[#EFECE6] rounded-full overflow-hidden"
                  >
                    <div
                      className="h-full bg-[#1E4D3B] rounded-full transition-all duration-200"
                      style={{ width: `${catPct}%` }}
                    />
                  </div>
                </div>

                <ul className="divide-y divide-[#F2EFE8]">
                  {catItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2.5 -mx-2 px-2 rounded-lg hover:bg-[#FAF8F5]/85 transition-colors first:mt-0"
                    >
                      <label className="flex items-start gap-3 flex-1 min-w-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => onToggleItem(item.id)}
                          className="mt-0.5 w-4 h-4 rounded border-[#C8C0B4] accent-[#1E4D3B] cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <span
                            className={`block text-sm leading-snug ${
                              item.checked
                                ? 'line-through text-[#A8A29E]'
                                : 'text-[#18181B] font-medium'
                            }`}
                          >
                            {item.name}
                          </span>
                          {item.note && (
                            <span className="block text-xs text-[#78716C] mt-0.5">
                              {item.note}
                            </span>
                          )}
                        </div>
                      </label>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="inline-flex items-center border border-[#E5E0D8] rounded-md bg-[#FAF8F5]">
                          <button
                            type="button"
                            aria-label={`${item.name} adedini azalt`}
                            disabled={item.quantity <= 1}
                            onClick={() => onChangeQuantity(item.id, -1)}
                            className="w-7 h-7 sm:w-6 sm:h-6 flex items-center justify-center text-[#57534E] hover:text-[#18181B] disabled:opacity-30 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-semibold text-[#18181B] font-mono-tabular min-w-[24px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`${item.name} adedini artır`}
                            disabled={item.quantity >= 99}
                            onClick={() => onChangeQuantity(item.id, 1)}
                            className="w-7 h-7 sm:w-6 sm:h-6 flex items-center justify-center text-[#57534E] hover:text-[#18181B] disabled:opacity-30 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {item.isCustom && (
                          <button
                            type="button"
                            aria-label={`${item.name} eşyasını sil`}
                            onClick={() => onDeleteItem(item.id)}
                            className="p-1.5 sm:p-1 text-[#78716C] hover:text-[#C2593F] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
