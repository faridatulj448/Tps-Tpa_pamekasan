// =====================================================================
// DATASET SPASIAL: KABUPATEN PAMEKASAN, MADURA, JAWA TIMUR
// Dinas Lingkungan Hidup (DLH) Kab. Pamekasan & TPA Angsanah Palengaan
// =====================================================================

export const poolDepo = {
  id: "POOL-PMK",
  nama: "Pool Depo DLH Kabupaten Pamekasan",
  alamat: "Jl. Jokotole No. 143, Barurambat Timur, Kec. Pademawu / Pamekasan",
  lat: -7.1625,
  lng: 113.4982,
  tipe: "POOL",
  node_id: 1,
  foto: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80",
  foto_caption: "Kantor & Garasi Armada DLH Pamekasan (Jl. Jokotole)",
  keterangan: "Pusat pool keberangkatan seluruh armada pengangkut sampah DLH Kabupaten Pamekasan."
};

export const tpaAngsanah = {
  id: "TPA-PMK",
  nama: "TPA Angsanah Palengaan (TPA Utama Pamekasan)",
  alamat: "Desa Angsanah, Kec. Palengaan, Kabupaten Pamekasan",
  lat: -7.0950,
  lng: 113.4380,
  kapasitas_max_ton: 450,
  jam_operasional: "06:00 - 17:30 WIB",
  tipe: "TPA",
  node_id: 20,
  foto: "https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=600&q=80",
  foto_caption: "Tempat Pemrosesan Akhir (TPA) Angsanah Palengaan",
  keterangan: "Fasilitas pemrosesan akhir sanitary landfill seluas ±5,8 hektar di Kecamatan Palengaan."
};

export const armadaList = [
  {
    id: "TRK-01",
    plat_nomor: "M 8012 AP",
    model: "Compactor Truck Hino Dutro",
    kapasitas_ton: 6.0,
    driver: "Achmad Zaini",
    status: "Tersedia",
    shift_kerja: "Pagi (06:00 - 14:00 WIB)"
  },
  {
    id: "TRK-02",
    plat_nomor: "M 8045 BP",
    model: "Arm Roll Truck Isuzu Giga",
    kapasitas_ton: 5.0,
    driver: "Moh. Hasan Basri",
    status: "Tersedia",
    shift_kerja: "Pagi (06:00 - 14:00 WIB)"
  },
  {
    id: "TRK-03",
    plat_nomor: "M 8110 CP",
    model: "Dump Truck Mitsubishi Canter",
    kapasitas_ton: 7.5,
    driver: "Subairi",
    status: "Maintenance",
    shift_kerja: "Siang (13:00 - 21:00 WIB)"
  }
];

export const tpsList = [
  {
    id: "TPS-01",
    nama: "TPS Pasar Kolpajung",
    alamat: "Jl. Ronggosukowati, Kel. Kolpajung, Kec. Pamekasan",
    lat: -7.1532,
    lng: 113.4685,
    kapasitas_max_ton: 5.0,
    volume_ton: 3.8,
    prioritas: "Kritis",
    jenis_sampah: "Organik Pasar & Sayuran",
    node_id: 4,
    foto: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80",
    kontainer: "3 Unit Arm Roll Kontainer (6 m³)",
    jadwal_angkut: "06:00 & 13:00 WIB (2x sehari)",
    keterangan: "Sentra pasar tradisional terbesar Pamekasan dengan timbulan sampah sayur/buah tinggi dan rawan meluber ke badan jalan."
  },
  {
    id: "TPS-02",
    nama: "TPS Pasar Sore Baru",
    alamat: "Jl. Diponegoro, Kel. Gladak Anyar, Kec. Pamekasan",
    lat: -7.1585,
    lng: 113.4740,
    kapasitas_max_ton: 4.0,
    volume_ton: 2.9,
    prioritas: "Tinggi",
    jenis_sampah: "Organik & Anorganik Campur",
    node_id: 3,
    foto: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80",
    kontainer: "2 Unit Kontainer Terbuka",
    jadwal_angkut: "07:00 & 16:30 WIB",
    keterangan: "Kawasan pasar kuliner sore dan pedagang sembako, volume meningkat signifikan pada sore hingga malam hari."
  },
  {
    id: "TPS-03",
    nama: "TPS Monumen Arek Lancor (Alun-Alun)",
    alamat: "Kawasan Arek Lancor, Kel. Barurambat Kota",
    lat: -7.1610,
    lng: 113.4820,
    kapasitas_max_ton: 3.0,
    volume_ton: 1.8,
    prioritas: "Tinggi",
    jenis_sampah: "Sampah Publik & Kuliner",
    node_id: 2,
    foto: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=600&q=80",
    kontainer: "Bak Sampah Portabel & Kompak",
    jadwal_angkut: "06:00 & 18:00 WIB",
    keterangan: "Ikon pusat perkotaan Pamekasan di depan Masjid Jamik As-Syuhada, prioritas estetika kebersihan tinggi untuk wisatawan."
  },
  {
    id: "TPS-04",
    nama: "TPS Bugih (Pintu Gerbang)",
    alamat: "Jl. Dirgahayu / Pintu Gerbang, Kel. Bugih",
    lat: -7.1520,
    lng: 113.4845,
    kapasitas_max_ton: 3.5,
    volume_ton: 2.2,
    prioritas: "Normal",
    jenis_sampah: "Domestik Rumah Tangga",
    node_id: 7,
    foto: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=600&q=80",
    kontainer: "2 Unit Bak Transfer Baja",
    jadwal_angkut: "07:30 WIB",
    keterangan: "Melayani permukiman padat penduduk Kelurahan Bugih bagian barat dan perkantoran kelurahan."
  },
  {
    id: "TPS-05",
    nama: "TPS Gladak Anyar",
    alamat: "Jl. Sinhaji, Kel. Gladak Anyar, Kec. Pamekasan",
    lat: -7.1655,
    lng: 113.4735,
    kapasitas_max_ton: 3.5,
    volume_ton: 2.4,
    prioritas: "Normal",
    jenis_sampah: "Domestik Rumah Tangga",
    node_id: 5,
    foto: "https://images.unsplash.com/photo-1574958269340-fa927503f3dd?auto=format&fit=crop&w=600&q=80",
    kontainer: "1 Unit Arm Roll Besar",
    jadwal_angkut: "08:00 WIB",
    keterangan: "Terletak di dekat bantaran jembatan Gladak Anyar, penampung limbah domestik permukiman tepian sungai."
  },
  {
    id: "TPS-06",
    nama: "TPS Barurambat Kota (Pertokoan Niaga)",
    alamat: "Jl. Niaga, Kel. Barurambat Kota",
    lat: -7.1645,
    lng: 113.4860,
    kapasitas_max_ton: 4.0,
    volume_ton: 2.6,
    prioritas: "Tinggi",
    jenis_sampah: "Kardus & Limbah Komersial",
    node_id: 8,
    foto: "https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=600&q=80",
    kontainer: "2 Unit Kontainer Komersil",
    jadwal_angkut: "08:30 WIB",
    keterangan: "Pusat distrik pertokoan dan retail elektronik/busana Pamekasan, dominasi sampah kertas, kardus, dan kemasan plastik."
  },
  {
    id: "TPS-07",
    nama: "TPS Jungcangcang",
    alamat: "Jl. Pintu Gerbang No. 80, Kel. Jungcangcang",
    lat: -7.1465,
    lng: 113.4910,
    kapasitas_max_ton: 3.5,
    volume_ton: 2.0,
    prioritas: "Normal",
    jenis_sampah: "Domestik Rumah Tangga",
    node_id: 10,
    foto: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80",
    kontainer: "1 Unit Arm Roll Bin",
    jadwal_angkut: "09:00 WIB",
    keterangan: "Akses koridor utara kota Pamekasan menghubungkan perumahan guru dan area pondok pesantren."
  },
  {
    id: "TPS-08",
    nama: "TPS Parteker",
    alamat: "Jl. R. Abdul Aziz, Kel. Parteker",
    lat: -7.1595,
    lng: 113.4785,
    kapasitas_max_ton: 3.0,
    volume_ton: 1.7,
    prioritas: "Normal",
    jenis_sampah: "Domestik & Toko",
    node_id: 6,
    foto: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80",
    kontainer: "1 Unit Bak Terbuka",
    jadwal_angkut: "09:30 WIB",
    keterangan: "Wilayah permukiman santri dan pertokoan jasa percetakan/fotokopi di pusat kota."
  },
  {
    id: "TPS-09",
    nama: "TPS Kowel",
    alamat: "Jl. Trunojoyo Utara, Kel. Kowel, Kec. Pamekasan",
    lat: -7.1420,
    lng: 113.4750,
    kapasitas_max_ton: 4.0,
    volume_ton: 2.5,
    prioritas: "Normal",
    jenis_sampah: "Campur",
    node_id: 11,
    foto: "https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=600&q=80",
    kontainer: "2 Unit Bak Baja",
    jadwal_angkut: "10:00 WIB",
    keterangan: "Poros perbatasan utara menuju arah Waru dan Pegantenan, volume stabil dari pasar lingkungan kowel."
  },
  {
    id: "TPS-10",
    nama: "TPS Jalmak",
    alamat: "Jl. Raya Jalmak, Desa Jalmak, Kec. Pamekasan",
    lat: -7.1480,
    lng: 113.4610,
    kapasitas_max_ton: 3.5,
    volume_ton: 2.1,
    prioritas: "Normal",
    jenis_sampah: "Domestik",
    node_id: 12,
    foto: "https://images.unsplash.com/photo-1508873696983-2df5293cb32f?auto=format&fit=crop&w=600&q=80",
    kontainer: "1 Unit Arm Roll",
    jadwal_angkut: "10:30 WIB",
    keterangan: "Kawasan suburban barat kota Pamekasan, jalur pintas menuju arah Proppo."
  },
  {
    id: "TPS-11",
    nama: "TPS Teja (Pamekasan Selatan)",
    alamat: "Jl. Raya Teja Timur, Desa Teja, Kec. Pamekasan",
    lat: -7.1780,
    lng: 113.4795,
    kapasitas_max_ton: 4.0,
    volume_ton: 2.7,
    prioritas: "Tinggi",
    jenis_sampah: "Campur Permukiman",
    node_id: 9,
    foto: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=600&q=80",
    kontainer: "2 Unit Kontainer Terbuka",
    jadwal_angkut: "11:00 WIB",
    keterangan: "Gerbang selatan Pamekasan menuju arah Tlanakan dan pesisir Selat Madura."
  },
  {
    id: "TPS-12",
    nama: "TPS Toronan",
    alamat: "Jl. Raya Toronan, Desa Toronan, Kec. Pamekasan",
    lat: -7.1350,
    lng: 113.4650,
    kapasitas_max_ton: 4.5,
    volume_ton: 2.3,
    prioritas: "Normal",
    jenis_sampah: "Campur",
    node_id: 13,
    foto: "https://images.unsplash.com/photo-1541888946425-d0fbb186c5f9?auto=format&fit=crop&w=600&q=80",
    kontainer: "2 Unit Arm Roll Transfer",
    jadwal_angkut: "11:30 WIB",
    keterangan: "Titik kumpul strategis di utara sebelum konvoi truk pengangkut bertolak mendaki ke TPA Angsanah Palengaan."
  }
];

// Simpul Jaringan Jalan (Nodes dengan Lat/Lng) di Kabupaten Pamekasan
export const roadNodes = {
  1: { id: 1, nama: "Simpang Kantor DLH (Jl. Jokotole)", lat: -7.1625, lng: 113.4982 },
  2: { id: 2, nama: "Simpang Arek Lancor (Pusat Kota)", lat: -7.1610, lng: 113.4820 },
  3: { id: 3, nama: "Simpang Diponegoro / Pasar Sore", lat: -7.1585, lng: 113.4740 },
  4: { id: 4, nama: "Simpang Ronggosukowati / Pasar Kolpajung", lat: -7.1532, lng: 113.4685 },
  5: { id: 5, nama: "Simpang Gladak Anyar / Sinhaji", lat: -7.1655, lng: 113.4735 },
  6: { id: 6, nama: "Simpang R. Abdul Aziz (Parteker)", lat: -7.1595, lng: 113.4785 },
  7: { id: 7, nama: "Simpang Dirgahayu / Bugih", lat: -7.1520, lng: 113.4845 },
  8: { id: 8, nama: "Simpang Niaga / Barurambat", lat: -7.1645, lng: 113.4860 },
  9: { id: 9, nama: "Simpang Trunojoyo Selatan (Arah Teja)", lat: -7.1780, lng: 113.4795 },
  10: { id: 10, nama: "Simpang Pintu Gerbang / Jungcangcang", lat: -7.1465, lng: 113.4910 },
  11: { id: 11, nama: "Simpang Kowel / Poros Utara", lat: -7.1420, lng: 113.4750 },
  12: { id: 12, nama: "Simpang Jalmak Barat", lat: -7.1480, lng: 113.4610 },
  13: { id: 13, nama: "Simpang Toronan (Jalur Palengaan)", lat: -7.1350, lng: 113.4650 },
  14: { id: 14, nama: "Simpang Bonorogo / Sentol", lat: -7.1540, lng: 113.4970 },
  15: { id: 15, nama: "Simpang Samatan (Akses Proppo)", lat: -7.1300, lng: 113.4480 },
  16: { id: 16, nama: "Simpang Palengaan Pasar", lat: -7.1120, lng: 113.4420 },
  17: { id: 17, nama: "Simpang Rombasan / Palengaan Dajah", lat: -7.1020, lng: 113.4390 },
  18: { id: 18, nama: "Simpang Akses Angsanah", lat: -7.0980, lng: 113.4385 },
  19: { id: 19, nama: "Jalur Masuk TPA Angsanah", lat: -7.0965, lng: 113.4382 },
  20: { id: 20, nama: "Gerbang TPA Angsanah Palengaan", lat: -7.0950, lng: 113.4380 }
};

// Ruas Jaringan Jalan (Edges dengan panjang km, faktor macet awal, nama jalan riil Pamekasan)
export const roadEdges = [
  // Poros Pusat Kota Pamekasan & Arek Lancor
  { id: 101, u: 1, v: 2, nama: "Jl. Jokotole (Poros DLH - Arek Lancor)", panjang_km: 1.85, faktor_macet: 1.4, tipe: "Arteri Primer" },
  { id: 102, u: 2, v: 6, nama: "Jl. Kabupaten (Pendopo Ronggosukowati)", panjang_km: 0.50, faktor_macet: 1.2, tipe: "Kolektor Primer" },
  { id: 103, u: 6, v: 3, nama: "Jl. R. Abdul Aziz - Gladak Anyar", panjang_km: 0.65, faktor_macet: 1.5, tipe: "Kolektor" },
  { id: 104, u: 3, v: 4, nama: "Jl. Diponegoro - Pasar Kolpajung", panjang_km: 0.95, faktor_macet: 2.8, tipe: "Arteri Sekunder" }, // Sering padat pedagang
  { id: 105, u: 2, v: 8, nama: "Jl. Trunojoyo - Niaga", panjang_km: 0.70, faktor_macet: 2.0, tipe: "Kolektor Sekunder" },
  { id: 106, u: 8, v: 9, nama: "Jl. Trunojoyo Selatan (Arah Sampang)", panjang_km: 1.65, faktor_macet: 1.3, tipe: "Arteri Primer" },
  { id: 107, u: 3, v: 5, nama: "Jl. Sinhaji - Gladak Anyar", panjang_km: 0.85, faktor_macet: 1.2, tipe: "Lokal" },
  { id: 108, u: 5, v: 9, nama: "Jl. Segara - Teja", panjang_km: 1.60, faktor_macet: 1.2, tipe: "Kolektor" },

  // Poros Utara & Lingkar Timur Pamekasan
  { id: 109, u: 2, v: 7, nama: "Jl. Jokotole Barat - Dirgahayu", panjang_km: 1.15, faktor_macet: 1.6, tipe: "Kolektor" },
  { id: 110, u: 7, v: 10, nama: "Jl. Pintu Gerbang (Jungcangcang)", panjang_km: 0.95, faktor_macet: 1.3, tipe: "Kolektor" },
  { id: 111, u: 1, v: 14, nama: "Jl. Bonorogo (Kecamatan Pademawu)", panjang_km: 1.05, faktor_macet: 1.2, tipe: "Kolektor" },
  { id: 112, u: 14, v: 10, nama: "Jl. Sentol - Pintu Gerbang", panjang_km: 1.20, faktor_macet: 1.1, tipe: "Lokal" },
  { id: 113, u: 7, v: 11, nama: "Jl. Kemuning - Kowel", panjang_km: 1.50, faktor_macet: 1.3, tipe: "Kolektor" },

  // Akses Barat: Pasar Kolpajung - Jalmak - Toronan
  { id: 114, u: 4, v: 12, nama: "Jl. Ronggosukowati Barat (Jalmak)", panjang_km: 1.10, faktor_macet: 1.4, tipe: "Kolektor" },
  { id: 115, u: 12, v: 13, nama: "Jl. Raya Jalmak - Toronan", panjang_km: 1.55, faktor_macet: 1.2, tipe: "Kolektor" },
  { id: 116, u: 11, v: 13, nama: "Jl. Kowel - Toronan By-pass", panjang_km: 1.35, faktor_macet: 1.1, tipe: "Lokal" },

  // Koridor Angkutan Sampah: Pamekasan Kota ➔ TPA Angsanah Palengaan (±12-14 km)
  { id: 117, u: 13, v: 15, nama: "Jl. Raya Toronan - Samatan Proppo", panjang_km: 2.10, faktor_macet: 1.1, tipe: "Provinsi" },
  { id: 118, u: 4, v: 15, nama: "Jl. Raya Proppo - Palengaan Poros Barat", panjang_km: 3.40, faktor_macet: 1.2, tipe: "Provinsi" },
  { id: 119, u: 15, v: 16, nama: "Jl. Raya Palengaan (Pasar Palengaan)", panjang_km: 2.30, faktor_macet: 1.4, tipe: "Provinsi" },
  { id: 120, u: 16, v: 17, nama: "Jl. Raya Palengaan Dajah", panjang_km: 1.25, faktor_macet: 1.1, tipe: "Kolektor" },
  { id: 121, u: 17, v: 18, nama: "Jl. Desa Angsanah", panjang_km: 0.65, faktor_macet: 1.1, tipe: "Lokal" },
  { id: 122, u: 18, v: 19, nama: "Jl. Khusus Truk Sampah Angsanah", panjang_km: 0.25, faktor_macet: 1.0, tipe: "Lokal Khusus" },
  { id: 123, u: 19, v: 20, nama: "Gerbang Timbangan TPA Angsanah", panjang_km: 0.20, faktor_macet: 1.0, tipe: "Lokal Khusus" },

  // Jalur By-pass Lingkar Kota Pamekasan (Menghindari Macet Pasar Kolpajung & Pasar Sore)
  { id: 124, u: 1, v: 8, nama: "Jl. Veteran - Jokotole By-pass", panjang_km: 1.50, faktor_macet: 1.2, tipe: "Arteri Sekunder" },
  { id: 125, u: 6, v: 4, nama: "Jl. Amin Jakfar (Akses Kolpajung Timur)", panjang_km: 1.20, faktor_macet: 2.2, tipe: "Kolektor" }
];
