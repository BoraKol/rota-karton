import {
  PACKING_CATEGORY_ORDER,
  type ActivityType,
  type PackingCategory,
  type PackingConfig,
  type PackingItem,
  type WeatherCondition,
} from '../entities/trip';

export { PACKING_CATEGORY_ORDER };

interface RuleItemSpec {
  readonly ruleKey: string;
  readonly name: string;
  readonly category: PackingCategory;
  readonly quantity: number;
  readonly note?: string;
}

interface PackingRuleContext {
  readonly days: number;
  readonly config: PackingConfig;
  readonly isRainy: boolean;
  readonly isWindyCool: boolean;
  readonly isColdSnow: boolean;
  readonly isSunnyWarm: boolean;
  readonly isWalkingHeavy: boolean;
  readonly isFlight: boolean;
  readonly isTrainBus: boolean;
  readonly isPrivateCar: boolean;
  readonly hasActivity: (activity: ActivityType) => boolean;
}

/**
 * Open/Closed Strategy interface for modular, testable packing rules.
 */
type PackingRuleStrategy = (ctx: PackingRuleContext) => readonly RuleItemSpec[];

function buildRuleContext(config: PackingConfig): PackingRuleContext {
  const days = Math.min(14, Math.max(1, Math.round(config.days || 1)));
  const weatherSet = new Set<WeatherCondition>(config.weatherConditions);
  const activitySet = new Set<ActivityType>(config.activities);
  const hasActivity = (activity: ActivityType) => activitySet.has(activity);

  const isRainy = weatherSet.has('Yağmurlu');
  const isWindyCool = weatherSet.has('Serin/Rüzgarlı');
  const isColdSnow = weatherSet.has('Soğuk/Karlı') || config.season === 'Kış';
  const isSunnyWarm = weatherSet.has('Güneşli') || config.season === 'Yaz';
  const isWalkingHeavy =
    config.transportMode === 'Araçsız / Yürüyüş' ||
    hasActivity('Uzun Yürüyüş') ||
    hasActivity('Doğa / Trekking');

  return {
    days,
    config,
    isRainy,
    isWindyCool,
    isColdSnow,
    isSunnyWarm,
    isWalkingHeavy,
    isFlight: config.transportMode === 'Uçak',
    isTrainBus: config.transportMode === 'Tren / Otobüs',
    isPrivateCar: config.transportMode === 'Özel Araç',
    hasActivity,
  };
}

const clothingRuleStrategy: PackingRuleStrategy = (ctx) => {
  const items: RuleItemSpec[] = [
    {
      ruleKey: 'giyim_ic_camasiri',
      name: 'İç çamaşırı',
      category: 'Giyim',
      quantity: ctx.days + 1,
      note: 'Gün sayısı + 1 yedek',
    },
    {
      ruleKey: 'giyim_corap',
      name: 'Çorap (çift)',
      category: 'Giyim',
      quantity: ctx.isRainy || ctx.isWalkingHeavy ? ctx.days + 2 : ctx.days + 1,
      note: ctx.isRainy ? 'Yağışlı hava için ekstra yedek' : 'Gün sayısı + 1 yedek',
    },
    {
      ruleKey: 'giyim_ust',
      name: ctx.config.season === 'Kış' ? 'Uzun kollu üst / kazak' : 'Tişört / üst kıyafet',
      category: 'Giyim',
      quantity: Math.ceil(ctx.days) + 1,
      note: 'Günlük kombin + 1 yedek',
    },
    {
      ruleKey: 'giyim_alt',
      name:
        ctx.config.season === 'Yaz'
          ? 'Şort / hafif pantolon'
          : 'Pantolon / rahat alt giyim',
      category: 'Giyim',
      quantity: Math.max(2, Math.ceil(ctx.days / 2)),
    },
    {
      ruleKey: 'giyim_uyku',
      name: 'Pijama / uyku kıyafeti',
      category: 'Giyim',
      quantity: ctx.days > 6 ? 2 : 1,
    },
  ];

  if (
    ctx.config.season === 'İlkbahar' ||
    ctx.config.season === 'Sonbahar' ||
    ctx.isWindyCool
  ) {
    items.push({
      ruleKey: 'giyim_katman',
      name: 'Hırka / sweatshirt (katmanlı giyim)',
      category: 'Giyim',
      quantity: ctx.days >= 5 ? 2 : 1,
      note: 'Akşam serinliği için',
    });
  }

  if (ctx.hasActivity('Şık Akşam')) {
    items.push({
      ruleKey: 'giyim_sik_aksam',
      name: 'Şık akşam kombini & ayakkabı',
      category: 'Giyim',
      quantity: 1,
      note: 'Restoran / akşam planı için',
    });
  }

  if (ctx.hasActivity('Deniz / Plaj')) {
    items.push(
      {
        ruleKey: 'giyim_mayo',
        name: 'Mayo / bikini',
        category: 'Giyim',
        quantity: ctx.days >= 4 ? 2 : 1,
      },
      {
        ruleKey: 'giyim_terlik',
        name: 'Plaj terliği & hızlı kuruyan havlu',
        category: 'Giyim',
        quantity: 1,
      },
    );
  }

  return items;
};

const weatherAndGearRuleStrategy: PackingRuleStrategy = (ctx) => {
  const items: RuleItemSpec[] = [];

  if (ctx.isWalkingHeavy) {
    items.push({
      ruleKey: 'ekipman_yuruyus_ayakkabi',
      name: 'Rahat yürüyüş ayakkabısı',
      category: 'Hava Durumu & Ekipman',
      quantity: 1,
      note: 'Uzun şehir / doğa yürüyüşü için denenmiş çift',
    });
  }

  if (ctx.isRainy) {
    items.push(
      {
        ruleKey: 'ekipman_semsiye',
        name: 'Katlanır şemsiye',
        category: 'Hava Durumu & Ekipman',
        quantity: 1,
      },
      {
        ruleKey: 'ekipman_yagmurluk',
        name: 'Su geçirmez ince yağmurluk / trençkot',
        category: 'Hava Durumu & Ekipman',
        quantity: 1,
      },
    );
  }

  if (ctx.isWindyCool && !ctx.isRainy && !ctx.isColdSnow) {
    items.push({
      ruleKey: 'ekipman_ruzgarlik',
      name: 'Rüzgarlık / ince ceket',
      category: 'Hava Durumu & Ekipman',
      quantity: 1,
    });
  }

  if (ctx.isColdSnow) {
    items.push(
      {
        ruleKey: 'ekipman_mont',
        name: 'Kalın kaban / su geçirmez kışlık mont',
        category: 'Hava Durumu & Ekipman',
        quantity: 1,
      },
      {
        ruleKey: 'ekipman_atkibere',
        name: 'Atkı, bere ve eldiven takımı',
        category: 'Hava Durumu & Ekipman',
        quantity: 1,
      },
      {
        ruleKey: 'ekipman_termal',
        name: 'Termal içlik',
        category: 'Hava Durumu & Ekipman',
        quantity: Math.min(3, Math.max(1, Math.ceil(ctx.days / 3))),
      },
    );
  }

  if (ctx.isSunnyWarm) {
    items.push(
      {
        ruleKey: 'ekipman_gunes_gozlugu',
        name: 'Güneş gözlüğü',
        category: 'Hava Durumu & Ekipman',
        quantity: 1,
      },
      {
        ruleKey: 'ekipman_sapka',
        name: 'Şapka / kep',
        category: 'Hava Durumu & Ekipman',
        quantity: 1,
      },
    );
  }

  if (ctx.hasActivity('Doğa / Trekking')) {
    items.push(
      {
        ruleKey: 'ekipman_gunluk_canta',
        name: 'Hafif sırt çantası (15-20L)',
        category: 'Hava Durumu & Ekipman',
        quantity: 1,
      },
      {
        ruleKey: 'ekipman_matara',
        name: 'Yeniden doldurulabilir su matarası',
        category: 'Hava Durumu & Ekipman',
        quantity: 1,
      },
    );
  } else if (ctx.hasActivity('Şehir & Kahve') || ctx.isWalkingHeavy) {
    items.push({
      ruleKey: 'ekipman_sehir_cantasi',
      name: 'Hafif günlük omuz / bez çanta',
      category: 'Hava Durumu & Ekipman',
      quantity: 1,
    });
  }

  return items;
};

const technologyRuleStrategy: PackingRuleStrategy = (ctx) => {
  const items: RuleItemSpec[] = [
    {
      ruleKey: 'tek_sarj',
      name: 'Telefon şarj adaptörü & kablosu',
      category: 'Teknoloji & Şarj',
      quantity: 1,
    },
    {
      ruleKey: 'tek_kulaklik',
      name: 'Kulaklık',
      category: 'Teknoloji & Şarj',
      quantity: 1,
    },
  ];

  if (ctx.isWalkingHeavy || ctx.isTrainBus || ctx.days >= 2) {
    items.push({
      ruleKey: 'tek_powerbank',
      name: 'Powerbank (en az 10.000 mAh) & kısa kablo',
      category: 'Teknoloji & Şarj',
      quantity: 1,
      note: ctx.isWalkingHeavy ? 'Gün boyu harita kullanımı için kritik' : 'Yolculuk için',
    });
  }

  if (ctx.isPrivateCar) {
    items.push({
      ruleKey: 'tek_arac_sarj',
      name: 'Araç içi telefon tutucu & çakmaklık şarjı',
      category: 'Teknoloji & Şarj',
      quantity: 1,
    });
  }

  return items;
};

const personalCareRuleStrategy: PackingRuleStrategy = (ctx) => {
  const items: RuleItemSpec[] = [
    {
      ruleKey: 'bakim_dis',
      name: 'Diş fırçası & seyahat boy diş macunu',
      category: 'Kişisel Bakım',
      quantity: 1,
    },
    {
      ruleKey: 'bakim_deodorant',
      name: 'Deodorant & temel nemlendirici',
      category: 'Kişisel Bakım',
      quantity: 1,
    },
    {
      ruleKey: 'bakim_mendil',
      name: 'Cep mendili & ıslak mendil',
      category: 'Kişisel Bakım',
      quantity: Math.max(1, Math.ceil(ctx.days / 3)),
    },
  ];

  if (ctx.isWalkingHeavy) {
    items.push({
      ruleKey: 'bakim_yara_bandi',
      name: 'Ayak vurma / su toplama yara bandı',
      category: 'Kişisel Bakım',
      quantity: 1,
      note: 'Uzun yürüyüş günleri için kurtarıcı',
    });
  }

  if (ctx.isSunnyWarm || ctx.hasActivity('Deniz / Plaj')) {
    items.push({
      ruleKey: 'bakim_gunes_kremi',
      name: 'Güneş kremi (SPF 30+)',
      category: 'Kişisel Bakım',
      quantity: 1,
    });
  }

  if (ctx.isColdSnow || ctx.isWindyCool) {
    items.push({
      ruleKey: 'bakim_dudak',
      name: 'Dudak nemlendiricisi & el kremi',
      category: 'Kişisel Bakım',
      quantity: 1,
    });
  }

  return items;
};

const essentialsRuleStrategy: PackingRuleStrategy = (ctx) => {
  const items: RuleItemSpec[] = [
    {
      ruleKey: 'hazirlik_kimlik_kart',
      name: 'Kimlik, banka kartı & küçük nakit',
      category: 'Temel Hazırlık',
      quantity: 1,
      note: 'Belgeleri uygulamaya kaydetmeden yanında taşı',
    },
    {
      ruleKey: 'hazirlik_kirli_torba',
      name: 'Kirli çamaşır kesesi',
      category: 'Temel Hazırlık',
      quantity: 1,
    },
  ];

  if (ctx.isFlight) {
    items.push(
      {
        ruleKey: 'hazirlik_kabin_sivi',
        name: 'Kabin boy 100ml şeffaf sıvı poşeti',
        category: 'Temel Hazırlık',
        quantity: 1,
        note: 'Uçak el bagajı güvenlik kontrolü için',
      },
      {
        ruleKey: 'hazirlik_bagaj_kilo',
        name: 'El bagajı boyut & kilo kontrolü',
        category: 'Temel Hazırlık',
        quantity: 1,
      },
    );
  }

  if (ctx.isTrainBus) {
    items.push({
      ruleKey: 'hazirlik_boyun_yastigi',
      name: 'Seyahat boyun yastığı / atıştırmalık',
      category: 'Temel Hazırlık',
      quantity: 1,
    });
  }

  if (ctx.isPrivateCar) {
    items.push({
      ruleKey: 'hazirlik_arac_ruhsat',
      name: 'Ehliyet, araç ruhsatı & otoyol geçiş kontrolü',
      category: 'Temel Hazırlık',
      quantity: 1,
    });
  }

  return items;
};

const PACKING_RULE_STRATEGIES: readonly PackingRuleStrategy[] = [
  clothingRuleStrategy,
  weatherAndGearRuleStrategy,
  technologyRuleStrategy,
  personalCareRuleStrategy,
  essentialsRuleStrategy,
];

/**
 * 100% deterministic rule-based packing generator (ZERO AI calls).
 * Recomputes exact quantities and conditional gear while preserving
 * existing checked states and custom user-added items.
 */
export function generateDeterministicPackingList(
  config: PackingConfig,
  previousItems: readonly PackingItem[] = [],
): PackingItem[] {
  const ctx = buildRuleContext(config);
  const specs: RuleItemSpec[] = [];

  for (const strategy of PACKING_RULE_STRATEGIES) {
    specs.push(...strategy(ctx));
  }

  const prevByRuleKey = new Map<string, PackingItem>();
  for (const item of previousItems) {
    if (item.ruleKey) {
      prevByRuleKey.set(item.ruleKey, item);
    }
  }

  const nextDeterministic: PackingItem[] = specs.map((spec) => {
    const existing = prevByRuleKey.get(spec.ruleKey);
    return {
      id: existing ? existing.id : `rule-${spec.ruleKey}`,
      ruleKey: spec.ruleKey,
      name: spec.name,
      category: spec.category,
      quantity: spec.quantity,
      checked: existing ? existing.checked : false,
      note: spec.note,
    };
  });

  const customItems = previousItems.filter((item) => item.isCustom);
  return [...nextDeterministic, ...customItems];
}

export function getPackingProgress(items: readonly PackingItem[]): {
  checkedCount: number;
  totalCount: number;
  percentage: number;
} {
  const totalCount = items.length;
  if (totalCount === 0) {
    return { checkedCount: 0, totalCount: 0, percentage: 0 };
  }
  let checkedCount = 0;
  for (const item of items) {
    if (item.checked) checkedCount += 1;
  }
  return {
    checkedCount,
    totalCount,
    percentage: Math.round((checkedCount / totalCount) * 100),
  };
}
