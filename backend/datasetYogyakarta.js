// Dataset Spasial Representatif: Kota Yogyakarta
// Titik Depo DLH, TPA Piyungan, TPS Perkotaan, dan Topologi Jaringan Jalan

export const poolDepo = {
  id: "POOL-1",
  nama: "Pool Depo DLH Kota Yogyakarta",
  alamat: "Jl. Kenari No. 56, Umbulharjo, Kota Yogyakarta",
  lat: -7.7985,
  lng: 110.3882,
  tipe: "POOL",
  node_id: 1
};

export const tpaPiyungan = {
  id: "TPA-1",
  nama: "TPA / TPST Piyungan Transisi",
  alamat: "Ngablak, Sitimulyo, Piyungan, Bantul",
  lat: -7.8635,
  lng: 110.4350,
  kapasitas_max_ton: 600,
  tipe: "TPA",
  node_id: 20
};

export const armadaList = [
  {
    id: "TRK-01",
    plat_nomor: "AB 8012 AA",
    model: "Compactor Truck Hino Dutro",
    kapasitas_ton: 6.0,
    driver: "Bambang Sudiro",
    status: "Tersedia"
  },
  {
    id: "TRK-02",
    plat_nomor: "AB 8045 BA",
    model: "Arm Roll Truck Isuzu Elf",
    kapasitas_ton: 4.5,
    driver: "Suryanto",
    status: "Tersedia"
  },
  {
    id: "TRK-03",
    plat_nomor: "AB 8110 DA",
    model: "Dump Truck Mitsubishi Fuso",
    kapasitas_ton: 8.0,
    driver: "Agus Prasetyo",
    status: "Maintenance"
  }
];

export const tpsList = [
  {
    id: "TPS-01",
    nama: "TPS Pasar Beringharjo",
    alamat: "Jl. Margo Mulyo, Ngupasan, Gondomanan",
    lat: -7.7992,
    lng: 110.3661,
    kapasitas_max_ton: 4.0,
    volume_ton: 2.8,
    prioritas: "Tinggi",
    node_id: 4
  },
  {
    id: "TPS-02",
    nama: "TPS Malioboro Utara (Stasiun Tugu)",
    alamat: "Jl. Pasar Kembang, Sosromenduran",
    lat: -7.7895,
    lng: 110.3642,
    kapasitas_max_ton: 3.5,
    volume_ton: 2.1,
    prioritas: "Tinggi",
    node_id: 2
  },
  {
    id: "TPS-03",
    nama: "TPS Kotabaru (Kridosono)",
    alamat: "Jl. Wardhani, Kotabaru, Gondokusuman",
    lat: -7.7882,
    lng: 110.3752,
    kapasitas_max_ton: 3.0,
    volume_ton: 1.6,
    prioritas: "Normal",
    node_id: 6
  },
  {
    id: "TPS-04",
    nama: "TPS Lempuyangan",
    alamat: "Jl. Hayam Wuruk, Bausasran, Danurejan",
    lat: -7.7941,
    lng: 110.3779,
    kapasitas_max_ton: 4.0,
    volume_ton: 3.1,
    prioritas: "Kritis",
    node_id: 7
  },
  {
    id: "TPS-05",
    nama: "TPS Terban (C. Simanjuntak)",
    alamat: "Jl. C. Simanjuntak, Terban, Gondokusuman",
    lat: -7.7788,
    lng: 110.3725,
    kapasitas_max_ton: 3.5,
    volume_ton: 2.4,
    prioritas: "Normal",
    node_id: 5
  },
  {
    id: "TPS-06",
    nama: "TPS Pingit (Bumijo)",
    alamat: "Jl. Kyai Mojo, Bumijo, Jetis",
    lat: -7.7825,
    lng: 110.3582,
    kapasitas_max_ton: 3.0,
    volume_ton: 1.8,
    prioritas: "Normal",
    node_id: 3
  },
  {
    id: "TPS-07",
    nama: "TPS Wirobrajan",
    alamat: "Jl. Kapten Piere Tendean, Wirobrajan",
    lat: -7.8015,
    lng: 110.3521,
    kapasitas_max_ton: 4.5,
    volume_ton: 2.9,
    prioritas: "Tinggi",
    node_id: 9
  },
  {
    id: "TPS-08",
    nama: "TPS Ngabean",
    alamat: "Jl. KH. Wahid Hasyim, Notoprajan, Ngampilan",
    lat: -7.8068,
    lng: 110.3585,
    kapasitas_max_ton: 3.5,
    volume_ton: 1.9,
    prioritas: "Normal",
    node_id: 10
  },
  {
    id: "TPS-09",
    nama: "TPS Alun-Alun Kidul (Patehan)",
    alamat: "Jl. Patehan Kidul, Kraton",
    lat: -7.8122,
    lng: 110.3638,
    kapasitas_max_ton: 3.0,
    volume_ton: 2.2,
    prioritas: "Normal",
    node_id: 11
  },
  {
    id: "TPS-10",
    nama: "TPS Pakualaman (Pura)",
    alamat: "Jl. Sultan Agung, Gunungketur, Pakualaman",
    lat: -7.8021,
    lng: 110.3768,
    kapasitas_max_ton: 3.5,
    volume_ton: 2.0,
    prioritas: "Normal",
    node_id: 8
  },
  {
    id: "TPS-11",
    nama: "TPS Giwangan",
    alamat: "Jl. Imogiri Timur, Giwangan, Umbulharjo",
    lat: -7.8345,
    lng: 110.3912,
    kapasitas_max_ton: 5.0,
    volume_ton: 3.7,
    prioritas: "Kritis",
    node_id: 14
  },
  {
    id: "TPS-12",
    nama: "TPS Gedongkuning (Banguntapan)",
    alamat: "Jl. Gedongkuning No. 12, Kotagede",
    lat: -7.8062,
    lng: 110.4015,
    kapasitas_max_ton: 4.0,
    volume_ton: 2.5,
    prioritas: "Normal",
    node_id: 13
  }
];

// Simpul Jaringan Jalan (Nodes dengan Lat/Lng)
export const roadNodes = {
  1: { id: 1, nama: "Simpang Kenari / DLH", lat: -7.7985, lng: 110.3882 },
  2: { id: 2, nama: "Simpang Kleringan / Malioboro Utara", lat: -7.7895, lng: 110.3642 },
  3: { id: 3, nama: "Simpang Pingit (Kyai Mojo)", lat: -7.7825, lng: 110.3582 },
  4: { id: 4, nama: "Simpang Titik Nol Km / Beringharjo", lat: -7.7992, lng: 110.3661 },
  5: { id: 5, nama: "Simpang Terban (Sudirman)", lat: -7.7788, lng: 110.3725 },
  6: { id: 6, nama: "Simpang Kridosono / Kotabaru", lat: -7.7882, lng: 110.3752 },
  7: { id: 7, nama: "Simpang Stasiun Lempuyangan", lat: -7.7941, lng: 110.3779 },
  8: { id: 8, nama: "Simpang Pakualaman / Sultan Agung", lat: -7.8021, lng: 110.3768 },
  9: { id: 9, nama: "Simpang Wirobrajan", lat: -7.8015, lng: 110.3521 },
  10: { id: 10, nama: "Simpang Ngabean", lat: -7.8068, lng: 110.3585 },
  11: { id: 11, nama: "Simpang Alun-Alun Selatan", lat: -7.8122, lng: 110.3638 },
  12: { id: 12, nama: "Simpang Tungkak (Kusumanegara)", lat: -7.8155, lng: 110.3824 },
  13: { id: 13, nama: "Simpang Gedongkuning", lat: -7.8062, lng: 110.4015 },
  14: { id: 14, nama: "Simpang Terminal Giwangan", lat: -7.8345, lng: 110.3912 },
  15: { id: 15, nama: "Simpang Tugu Jogja", lat: -7.7831, lng: 110.3670 },
  16: { id: 16, nama: "Simpang Gading (Plengkung)", lat: -7.8164, lng: 110.3645 },
  17: { id: 17, nama: "Simpang Ringroad Selatan Imogiri", lat: -7.8421, lng: 110.3920 },
  18: { id: 18, nama: "Simpang Pleret Bantul", lat: -7.8540, lng: 110.4105 },
  19: { id: 19, nama: "Simpang Akses Piyungan", lat: -7.8601, lng: 110.4280 },
  20: { id: 20, nama: "Gerbang TPA Piyungan", lat: -7.8635, lng: 110.4350 }
};

// Ruas Jaringan Jalan (Edges dengan panjang km, faktor macet, geometri intermediate)
export const roadEdges = [
  // Malioboro Area & Pusat Kota
  { id: 101, u: 15, v: 2, nama: "Jl. Margo Utomo (P. Mangkubumi)", panjang_km: 0.85, faktor_macet: 1.8, tipe: "Arteri Primer" },
  { id: 102, u: 2, v: 4, nama: "Jl. Malioboro (Satu Arah)", panjang_km: 1.25, faktor_macet: 2.8, tipe: "Arteri Sekunder" }, // Sering macet parah
  { id: 103, u: 15, v: 5, nama: "Jl. Jend. Sudirman", panjang_km: 0.95, faktor_macet: 1.5, tipe: "Arteri Primer" },
  { id: 104, u: 5, v: 6, nama: "Jl. C. Simanjuntak - Wardhani", panjang_km: 1.10, faktor_macet: 1.2, tipe: "Kolektor" },
  { id: 105, u: 6, v: 7, nama: "Jl. Kridosono - Hayam Wuruk", panjang_km: 0.80, faktor_macet: 1.3, tipe: "Kolektor" },
  { id: 106, u: 7, v: 8, nama: "Jl. Bausasran - Sultan Agung", panjang_km: 1.05, faktor_macet: 1.2, tipe: "Kolektor" },
  { id: 107, u: 4, v: 8, nama: "Jl. Panembahan Senopati", panjang_km: 1.15, faktor_macet: 2.0, tipe: "Arteri Sekunder" },
  { id: 108, u: 8, v: 1, nama: "Jl. Kusumanegara Barat", panjang_km: 1.35, faktor_macet: 1.3, tipe: "Arteri Primer" },
  { id: 109, u: 1, v: 13, nama: "Jl. Kusumanegara Timur", panjang_km: 1.50, faktor_macet: 1.4, tipe: "Arteri Primer" },

  // Barat (Pingit, Wirobrajan, Ngabean)
  { id: 110, u: 15, v: 3, nama: "Jl. Diponegoro - Kyai Mojo", panjang_km: 1.10, faktor_macet: 1.6, tipe: "Kolektor" },
  { id: 111, u: 3, v: 9, nama: "Jl. Hos Cokroaminoto", panjang_km: 2.10, faktor_macet: 1.3, tipe: "Arteri Primer" },
  { id: 112, u: 9, v: 10, nama: "Jl. Kapt. P. Tendean", panjang_km: 0.90, faktor_macet: 1.4, tipe: "Kolektor" },
  { id: 113, u: 10, v: 4, nama: "Jl. KH. Ahmad Dahlan", panjang_km: 1.00, faktor_macet: 2.2, tipe: "Arteri Primer" },
  { id: 114, u: 10, v: 11, nama: "Jl. Agus Salim - Patehan", panjang_km: 0.85, faktor_macet: 1.1, tipe: "Lokal" },
  { id: 115, u: 11, v: 16, nama: "Jl. Mayjen Sutoyo (Plengkung Gading)", panjang_km: 0.65, faktor_macet: 1.2, tipe: "Kolektor" },
  { id: 116, u: 16, v: 12, nama: "Jl. Kol. Sugiyono", panjang_km: 1.95, faktor_macet: 1.4, tipe: "Arteri Primer" },
  { id: 117, u: 8, v: 12, nama: "Jl. Brigjen Katamso - Tungkak", panjang_km: 1.60, faktor_macet: 1.7, tipe: "Arteri Sekunder" },

  // Jalur Selatan & Evakuasi Sampah ke TPA Piyungan
  { id: 118, u: 12, v: 14, nama: "Jl. Lowanu - Giwangan", panjang_km: 2.30, faktor_macet: 1.3, tipe: "Kolektor" },
  { id: 119, u: 13, v: 14, nama: "Jl. Veteran - Giwangan", panjang_km: 2.80, faktor_macet: 1.2, tipe: "Arteri Sekunder" },
  { id: 120, u: 1, v: 12, nama: "Jl. Gambiran - Umbulharjo", panjang_km: 1.85, faktor_macet: 1.1, tipe: "Kolektor" },
  { id: 121, u: 14, v: 17, nama: "Jl. Imogiri Timur (Ringroad)", panjang_km: 1.20, faktor_macet: 1.2, tipe: "Arteri Primer" },
  { id: 122, u: 17, v: 18, nama: "Jl. Raya Imogiri Timur - Pleret", panjang_km: 2.45, faktor_macet: 1.1, tipe: "Provinsi" },
  { id: 123, u: 18, v: 19, nama: "Jl. Pleret - Piyungan", panjang_km: 2.20, faktor_macet: 1.0, tipe: "Kolektor" },
  { id: 124, u: 19, v: 20, nama: "Jl. Akses TPA Piyungan", panjang_km: 0.95, faktor_macet: 1.1, tipe: "Lokal Khusus" },

  // Jalur Alternatif Melingkar (By-pass menghindari Malioboro)
  { id: 125, u: 2, v: 6, nama: "Jl. Kompol Bambang Suprapto (By-pass Tugu-Kridosono)", panjang_km: 1.30, faktor_macet: 1.1, tipe: "Kolektor" },
  { id: 126, u: 3, v: 2, nama: "Jl. Tentara Rakyat Mataram", panjang_km: 0.95, faktor_macet: 1.3, tipe: "Kolektor" },
  { id: 127, u: 13, v: 19, nama: "Jl. Gedongkuning - Wonosari By-pass Piyungan", panjang_km: 6.80, faktor_macet: 1.2, tipe: "Arteri Nasional" }
];
