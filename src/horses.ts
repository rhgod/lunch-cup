export interface Horse {
  id: string
  /** Saddle number, also the lane. */
  number: number
  /** Named after something on the university's own menu. */
  name: string
  university: string
  menuUrl: string
  coat: string
  silk: string
}

// id, horse, university, menu page
const stable: [string, string, string, string][] = [
  ['adu', 'Kordon Blö', 'Aydın Adnan Menderes', 'https://www.adu.edu.tr/tr/yemek-listesi'],
  ['aksaray', 'Haydari', 'Aksaray', 'https://sks.aksaray.edu.tr/yemek-listesi'],
  ['alanya', 'Yoğurtlu Mantı', 'Alanya Alaaddin Keykubat', 'https://sksdb.alanya.edu.tr/hizmetlerimiz/beslenme-hizmetleri/alku-yemek-menusu/'],
  ['aybu', 'Tiramisu', 'Ankara Yıldırım Beyazıt', 'https://aybu.edu.tr/sks/tr/sayfa/6265'],
  ['beu', 'Hasanpaşa', 'Bitlis Eren', 'https://www.beu.edu.tr/YemekListesi'],
  ['cu', 'Türlü Turşu', 'Çukurova', 'https://yemekhane.cu.edu.tr/'],
  ['duzce', 'Lebeniye', 'Düzce', 'https://www.duzce.edu.tr/sayfa/1B29/yemek-menusu'],
  ['erciyes', 'Kış Çorbası', 'Erciyes', 'https://www.erciyes.edu.tr/tr/2/ogrenci-yemek-listesi'],
  ['gazi', 'Aşure', 'Gazi', 'https://mediko.gazi.edu.tr/view/page/20412/yemek-listesi'],
  ['gaziantep', 'Tantuni', 'Gaziantep', 'https://www.gaziantep.edu.tr/yemek/'],
  ['gibtu', 'Mozaik Pasta', 'Gaziantep İslam Bilim', 'https://www.gibtu.edu.tr/yemeklistesi'],
  ['gsu', 'Standart Menü', 'Galatasaray', 'https://sks.gsu.edu.tr/tr/hizmetlerimiz/yemek-menusu'],
  ['hitit', 'Leblebi', 'Hitit', 'https://hitit.edu.tr/tr/hitit/yemek-listesi'],
  ['isparta', 'Piliç Şinitzel', 'Isparta Uygulamalı Bilimler', 'https://yemek.isparta.edu.tr/menu'],
  ['iuc', 'Sade Gazoz', 'İstanbul Cerrahpaşa', 'https://sks.iuc.edu.tr/tr/yemeklistesi'],
  ['kilis', 'Tulumba', 'Kilis 7 Aralık', 'https://sks.kilis.edu.tr/tr/page/5088'],
  ['ksu', 'Sahan Köfte', 'Kahramanmaraş Sütçü İmam', 'https://yemeklistesi.ksu.edu.tr/'],
  ['ktu', 'Eksi Beşbin', 'KTÜ', 'https://sks.ktu.edu.tr/yemeklistesi'],
  ['marmara', 'Kabak Kalye', 'Marmara', 'https://sks.marmara.edu.tr/yemek'],
  ['mehmetakif', 'Yeşilova', 'Burdur Mehmet Akif Ersoy', 'https://mehmetakif.edu.tr/tr/content/10606/haftalik-yemek-listesi'],
  ['munzur', 'Salı Döneri', 'Munzur', 'https://sks.munzur.edu.tr/yemek-listesi'],
  ['ohu', 'Et Haşlama', 'Niğde Ömer Halisdemir', 'https://www.ohu.edu.tr/yemekmenu'],
  ['osmaniye', 'Kayseri Köfte', 'Osmaniye Korkut Ata', 'https://www.osmaniye.edu.tr/yemekmenu'],
  ['rumeli', 'Ali Nazik', 'İstanbul Rumeli', 'https://rumeli.edu.tr/tr/saglik-kultur-ve-spor-daire-baskanligi/haftalik-yemek-menusu'],
  ['sdu', 'Dana Rosto', 'Süleyman Demirel', 'https://w3.sdu.edu.tr/aylik-yemek-listesi'],
  ['sinop', 'Balık Şenliği', 'Sinop', 'https://sksdb.sinop.edu.tr/yemek-listesi/'],
  ['trakya', 'Hayrabolu', 'Trakya', 'https://www.trakya.edu.tr/yemeklistesi'],
  ['uludag', 'Kruvasan', 'Bursa Uludağ', 'https://uludag.edu.tr/yemek'],
  ['usak', 'Şinitzel', 'Uşak', 'https://yemek.usak.edu.tr/yemekhane'],
  ['yyu', 'Keledoş', 'Van Yüzüncü Yıl', 'https://www.yyu.edu.tr/yemek-listesi'],
]

const coats = ['#8a4b2a', '#d9d4c7', '#c98a3c', '#3b2f2f', '#6b3a24', '#9aa0a6', '#a5603a', '#1f1b1b']
const silks = ['#e03131', '#1c7ed6', '#ffffff', '#38d9f5', '#ffd43b', '#7048e8', '#ff922b', '#f783ac', '#37b24d']

export const horses: Horse[] = stable.map(([id, name, university, menuUrl], index) => ({
  id, name, university, menuUrl,
  number: index + 1,
  coat: coats[index % coats.length],
  silk: silks[index % silks.length],
}))

export const horseById = Object.fromEntries(horses.map(horse => [horse.id, horse]))
