export interface TurkeyProvince {
  readonly plate: string;
  readonly name: string;
}

/**
 * All 81 provinces of Türkiye with license plate codes, sorted alphabetically in Turkish.
 */
export const TURKEY_PROVINCES: readonly TurkeyProvince[] = [
  { plate: '01', name: 'Adana' },
  { plate: '02', name: 'Adıyaman' },
  { plate: '03', name: 'Afyonkarahisar' },
  { plate: '04', name: 'Ağrı' },
  { plate: '68', name: 'Aksaray' },
  { plate: '05', name: 'Amasya' },
  { plate: '06', name: 'Ankara' },
  { plate: '07', name: 'Antalya' },
  { plate: '75', name: 'Ardahan' },
  { plate: '08', name: 'Artvin' },
  { plate: '09', name: 'Aydın' },
  { plate: '10', name: 'Balıkesir' },
  { plate: '74', name: 'Bartın' },
  { plate: '72', name: 'Batman' },
  { plate: '69', name: 'Bayburt' },
  { plate: '11', name: 'Bilecik' },
  { plate: '12', name: 'Bingöl' },
  { plate: '13', name: 'Bitlis' },
  { plate: '14', name: 'Bolu' },
  { plate: '15', name: 'Burdur' },
  { plate: '16', name: 'Bursa' },
  { plate: '17', name: 'Çanakkale' },
  { plate: '18', name: 'Çankırı' },
  { plate: '19', name: 'Çorum' },
  { plate: '20', name: 'Denizli' },
  { plate: '21', name: 'Diyarbakır' },
  { plate: '81', name: 'Düzce' },
  { plate: '22', name: 'Edirne' },
  { plate: '23', name: 'Elazığ' },
  { plate: '24', name: 'Erzincan' },
  { plate: '25', name: 'Erzurum' },
  { plate: '26', name: 'Eskişehir' },
  { plate: '27', name: 'Gaziantep' },
  { plate: '28', name: 'Giresun' },
  { plate: '29', name: 'Gümüşhane' },
  { plate: '30', name: 'Hakkâri' },
  { plate: '31', name: 'Hatay' },
  { plate: '76', name: 'Iğdır' },
  { plate: '32', name: 'Isparta' },
  { plate: '34', name: 'İstanbul' },
  { plate: '35', name: 'İzmir' },
  { plate: '46', name: 'Kahramanmaraş' },
  { plate: '78', name: 'Karabük' },
  { plate: '70', name: 'Karaman' },
  { plate: '36', name: 'Kars' },
  { plate: '37', name: 'Kastamonu' },
  { plate: '38', name: 'Kayseri' },
  { plate: '71', name: 'Kırıkkale' },
  { plate: '39', name: 'Kırklareli' },
  { plate: '40', name: 'Kırşehir' },
  { plate: '79', name: 'Kilis' },
  { plate: '41', name: 'Kocaeli' },
  { plate: '42', name: 'Konya' },
  { plate: '43', name: 'Kütahya' },
  { plate: '44', name: 'Malatya' },
  { plate: '45', name: 'Manisa' },
  { plate: '47', name: 'Mardin' },
  { plate: '33', name: 'Mersin' },
  { plate: '48', name: 'Muğla' },
  { plate: '49', name: 'Muş' },
  { plate: '50', name: 'Nevşehir' },
  { plate: '51', name: 'Niğde' },
  { plate: '52', name: 'Ordu' },
  { plate: '80', name: 'Osmaniye' },
  { plate: '53', name: 'Rize' },
  { plate: '54', name: 'Sakarya' },
  { plate: '55', name: 'Samsun' },
  { plate: '56', name: 'Siirt' },
  { plate: '57', name: 'Sinop' },
  { plate: '58', name: 'Sivas' },
  { plate: '63', name: 'Şanlıurfa' },
  { plate: '73', name: 'Şırnak' },
  { plate: '59', name: 'Tekirdağ' },
  { plate: '60', name: 'Tokat' },
  { plate: '61', name: 'Trabzon' },
  { plate: '62', name: 'Tunceli' },
  { plate: '64', name: 'Uşak' },
  { plate: '65', name: 'Van' },
  { plate: '77', name: 'Yalova' },
  { plate: '66', name: 'Yozgat' },
  { plate: '67', name: 'Zonguldak' },
] as const;

export const TURKEY_PROVINCE_NAMES: readonly string[] = TURKEY_PROVINCES.map(
  (p) => p.name,
);

const NORMALIZED_PROVINCE_SET: ReadonlySet<string> = new Set(
  TURKEY_PROVINCE_NAMES.map((name) => name.toLocaleLowerCase('tr-TR')),
);

export const QUICK_PROVINCE_SHORTCUTS: readonly {
  readonly province: string;
  readonly label: string;
}[] = [
  { province: 'Eskişehir', label: 'Eskişehir' },
  { province: 'İzmir', label: 'İzmir' },
  { province: 'Nevşehir', label: 'Nevşehir (Kapadokya)' },
  { province: 'Gaziantep', label: 'Gaziantep' },
  { province: 'Muğla', label: 'Muğla' },
  { province: 'İstanbul', label: 'İstanbul' },
] as const;

export function isValidTurkeyProvince(city: string): boolean {
  return NORMALIZED_PROVINCE_SET.has(city.trim().toLocaleLowerCase('tr-TR'));
}
