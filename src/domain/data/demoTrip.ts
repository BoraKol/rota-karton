import type { PackingConfig, TripPlan } from '../entities/trip';
import { generateDeterministicPackingList } from '../services/packingEngine';

export function createEskisehirDemoTrip(): TripPlan {
  const packingConfig: PackingConfig = {
    days: 3,
    season: 'İlkbahar',
    weatherConditions: ['Yağmurlu', 'Serin/Rüzgarlı'],
    transportMode: 'Araçsız / Yürüyüş',
    activities: ['Şehir & Kahve', 'Uzun Yürüyüş'],
  };

  const initialPacking = generateDeterministicPackingList(packingConfig).map(
    (item, idx) => ({
      ...item,
      checked: idx < 6,
    }),
  );

  return {
    version: 1,
    id: 'demo-eskisehir-3gun',
    title: '3 Gün Eskişehir — Araçsız, Yürüyüş & Kahve',
    city: 'Eskişehir',
    daysCount: 3,
    transportMode: 'Araçsız / Yürüyüş',
    pace: 'Dengeli',
    themes: ['Kahve & Kafe', 'Tarih & Müze', 'Yürüyüş', 'Yerel Lezzetler'],
    createdAt: '2026-04-12T09:00:00.000Z',
    days: [
      {
        dayNumber: 1,
        title: 'Odunpazarı & Tarih',
        stops: [
          {
            id: 'esk-1-1',
            timeBlock: 'SABAH',
            placeName: 'Odunpazarı Evleri',
            neighborhood: 'Odunpazarı',
            category: 'GEZI',
            estimatedDurationMin: 90,
            shortTip:
              'Sabah 09:30 öncesi ara sokaklar hem sakin hem de fotoğraf ışığı çok yumuşak oluyor. Arnavut kaldırımı için rahat ayakkabı şart.',
            osmSearchQuery: 'Odunpazarı Evleri, Eskişehir',
            verificationStatus: 'verified',
            lat: 39.7634,
            lng: 30.525,
            osmDisplayName: 'Odunpazarı Evleri, Odunpazarı, Eskişehir, Türkiye',
          },
          {
            id: 'esk-1-2',
            timeBlock: 'SABAH',
            placeName: 'Yılmaz Büyükerşen Balmumu Heykeller Müzesi',
            neighborhood: 'Odunpazarı',
            category: 'MUZE',
            estimatedDurationMin: 60,
            shortTip:
              'Pazartesi günleri kapalıdır; sabah erken saatte giderseniz gişe sırası beklemeden rahatça gezebilirsiniz.',
            osmSearchQuery: 'Yılmaz Büyükerşen Balmumu Heykeller Müzesi, Eskişehir',
            verificationStatus: 'verified',
            lat: 39.7642,
            lng: 30.5245,
            osmDisplayName:
              'Yılmaz Büyükerşen Balmumu Heykeller Müzesi, Odunpazarı, Eskişehir, Türkiye',
          },
          {
            id: 'esk-1-3',
            timeBlock: 'OGLE',
            placeName: 'Kurşunlu Külliyesi',
            neighborhood: 'Odunpazarı',
            category: 'MUZE',
            estimatedDurationMin: 75,
            shortTip:
              'Avludaki Lületaşı Müzesi ve cam sanatları atölyelerini gezdikten sonra yakınındaki yerel lokantalarda sıcak çibörek molası verin.',
            osmSearchQuery: 'Kurşunlu Külliyesi, Eskişehir',
            verificationStatus: 'verified',
            lat: 39.7623,
            lng: 30.5267,
            osmDisplayName: 'Kurşunlu Külliyesi, Odunpazarı, Eskişehir, Türkiye',
          },
          {
            id: 'esk-1-4',
            timeBlock: 'AKSAM',
            placeName: 'Atlıhan El Sanatları Çarşısı',
            neighborhood: 'Odunpazarı',
            category: 'ALISVERIS',
            estimatedDurationMin: 60,
            shortTip:
              'İki katlı tarihi hanın avlusunda çay molası verip yerel lületaşı ve seramik ustalarının atölyelerine göz atabilirsiniz.',
            osmSearchQuery: 'Atlıhan El Sanatları Çarşısı, Eskişehir',
            verificationStatus: 'verified',
            lat: 39.7638,
            lng: 30.5257,
            osmDisplayName: 'Atlıhan El Sanatları Çarşısı, Odunpazarı, Eskişehir, Türkiye',
          },
        ],
      },
      {
        dayNumber: 2,
        title: 'Porsuk, Kahve & Kültür',
        stops: [
          {
            id: 'esk-2-1',
            timeBlock: 'SABAH',
            placeName: 'Adalar / Porsuk Çayı',
            neighborhood: 'Tepebaşı / Adalar',
            category: 'KAHVE',
            estimatedDurationMin: 90,
            shortTip:
              'Porsuk boyunca uzanan kafe şeridinde sabah filtre kahvenizi alıp köprüler arasında keyifli bir yürüyüş yapın.',
            osmSearchQuery: 'Adalar, Porsuk Çayı, Eskişehir',
            verificationStatus: 'verified',
            lat: 39.7767,
            lng: 30.5206,
            osmDisplayName: 'Adalar / Porsuk Çayı, Tepebaşı, Eskişehir, Türkiye',
          },
          {
            id: 'esk-2-2',
            timeBlock: 'OGLE',
            placeName: 'Haller Gençlik Merkezi',
            neighborhood: 'Tepebaşı',
            category: 'KAHVE',
            estimatedDurationMin: 75,
            shortTip:
              'Restore edilmiş eski meyve-sebze halinin ahşap koridorlarında kitapçıları dolaşın; yağmurlu günlerde mükemmel sığınak.',
            osmSearchQuery: 'Haller Gençlik Merkezi, Eskişehir',
            verificationStatus: 'verified',
            lat: 39.7798,
            lng: 30.5112,
            osmDisplayName: 'Haller Gençlik Merkezi, Tepebaşı, Eskişehir, Türkiye',
          },
          {
            id: 'esk-2-3',
            timeBlock: 'AKSAM',
            placeName: 'Espark Çevresi / Bağlar Kahve Rotası',
            neighborhood: 'Bağlar',
            category: 'YEMEK',
            estimatedDurationMin: 105,
            shortTip:
              'Üniversite aksındaki üçüncü dalga kahveciler ve rahat akşam yemeği mekanları için en canlı yürüyüş bölgesi.',
            osmSearchQuery: 'Espark, Bağlar, Eskişehir',
            verificationStatus: 'verified',
            lat: 39.7824,
            lng: 30.5105,
            osmDisplayName: 'Espark / Bağlar, Tepebaşı, Eskişehir, Türkiye',
          },
        ],
      },
      {
        dayNumber: 3,
        title: 'Parklar & Dönüş',
        stops: [
          {
            id: 'esk-3-1',
            timeBlock: 'SABAH',
            placeName: 'Sazova Bilim Kültür ve Sanat Parkı',
            neighborhood: 'Sazova',
            category: 'DOGA',
            estimatedDurationMin: 150,
            shortTip:
              'Park oldukça geniş; gölet çevresi yürüyüşü, Masal Şatosu ve Sabancı Uzay Evi için en az 2,5 saat ayırın.',
            osmSearchQuery: 'Sazova Bilim Kültür ve Sanat Parkı, Eskişehir',
            verificationStatus: 'verified',
            lat: 39.7547,
            lng: 30.4748,
            osmDisplayName: 'Sazova Bilim Kültür ve Sanat Parkı, Tepebaşı, Eskişehir, Türkiye',
          },
          {
            id: 'esk-3-2',
            timeBlock: 'OGLE',
            placeName: 'Kentpark',
            neighborhood: 'Şeker / Porsuk',
            category: 'DOGA',
            estimatedDurationMin: 90,
            shortTip:
              'Dönüş yolculuğu öncesi Porsuk kıyısında sakin yürüyüş ve gölet manzarasında son kahve molası için ideal.',
            osmSearchQuery: 'Kentpark, Eskişehir',
            verificationStatus: 'verified',
            lat: 39.7725,
            lng: 30.5564,
            osmDisplayName: 'Kentpark, Odunpazarı, Eskişehir, Türkiye',
          },
        ],
      },
    ],
    packingConfig,
    packingItems: initialPacking,
  };
}
