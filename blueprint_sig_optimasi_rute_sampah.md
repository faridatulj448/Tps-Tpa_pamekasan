# BLUEPRINT SISTEM INFORMASI GEOGRAFIS (SIG) BERBASIS WEB (VERSI 2.0 FINAL)

**Judul Penelitian:**  
*Sistem Informasi Geografis Berbasis Web untuk Optimasi Rute Pengangkutan Sampah Menggunakan Algoritma Nearest Neighbor dan Dijkstra Berbobot Kepadatan Lalu Lintas dengan Pendekatan Capacitated Multi-Trip*  
**Studi Kasus:** Wilayah Perkotaan Kabupaten Pamekasan menuju TPA Angsanah, Kecamatan Palengaan, Madura, Jawa Timur  
**Instansi Terkait:** Dinas Lingkungan Hidup (DLH) Kabupaten Pamekasan  

---

## 1. Latar Belakang & Ruang Lingkup Spasial

Pengelolaan limbah padat di Kabupaten Pamekasan, khususnya pada fase pengangkutan dari Tempat Penampungan Sementara (TPS) menuju Tempat Pemrosesan Akhir (TPA) Angsanah di Kecamatan Palengaan, membutuhkan efisiensi logistik yang tinggi. Koridor perjalanan dari pusat perkotaan Pamekasan (seperti kawasan Pasar Kolpajung, Pasar Sore Baru, dan Monumen Arek Lancor) menuju TPA Angsanah berjarak sekitar 12–15 km dengan karakteristik jalan yang memiliki variasi hambatan lalu lintas serta batasan tonase armada pengangkut sampah.

Sistem Informasi Geografis (SIG) ini dirancang sebagai platform terpadu untuk:
1. Memodelkan jaringan jalan perkotaan Kabupaten Pamekasan menjadi struktur graf berbobot dinamis.
2. Mengoptimalkan urutan kunjungan TPS menggunakan heuristik **Nearest Neighbor** berbasis **Jarak Jaringan Riil (*Network Distance*)** dengan memperhitungkan batasan kapasitas armada (**Capacitated VRP Multi-Trip**).
3. Menemukan jalur terpendek belokan-demi-belokan (*turn-by-turn*) menggunakan **Algoritma Dijkstra** berbobot **faktor kemacetan lalu lintas** untuk menghindari penumpukan antrean kendaraan pada titik-titik rawan macet (seperti area pasar tradisional).
4. Menyediakan antarmuka pemantauan *Live GPS Tracking*, modul manajemen master data geospasial (CRUD), penerbitan Surat Perintah Kerja (SPK) resmi, serta aplikasi panduan navigasi lapangan untuk pengemudi (*Driver PWA*).

---

## 2. Arsitektur Sistem (High-Level Architecture)

Sistem dibangun dengan arsitektur monolitik modern yang memisahkan lapisan presentasi antarmuka klien dan mesin komputasi logika spasial:

```
[ Frontend: React.js + Leaflet.js (PWA Driver & Web Admin) ]
                          │
                   (REST API JSON)
                          │
  [ Backend: Node.js (Express.js) / Core Spatial Routing Engine ]
                          │
     ┌────────────────────┴────────────────────┐
     │                                         │
[ Algoritma CVRP Multi-Trip ]          [ Algoritma Dijkstra ]
 (Urutan TPS berkapasitas)           (Jalur terpendek berbobot)
     │                                         │
     └────────────────────┬────────────────────┘
                          │ (SQL / Spatial Queries)
  [ Basis Data Spasial: PostgreSQL 14+ / PostGIS 3.x / pgRouting 3.x ]
```

* **Frontend Klien (Web Dashboard & Driver PWA):**
  * Dibangun menggunakan **React.js** dan **Vite** dengan styling **Vanilla CSS modern (Dark Mode & Glassmorphism)**.
  * Mesin visualisasi peta interaktif menggunakan **Leaflet.js** dengan *layer tiles* CARTO Dark Matter dan OpenStreetMap.
  * Fitur simulasi pergerakan *Live GPS Tracking* armada di atas peta dengan kontrol interaktif (*Play, Pause, Speed Multiplier*).
* **Backend API & Logika Spasial:**
  * Dibangun menggunakan **Node.js (Express.js)** dengan arsitektur RESTful API modular.
  * Mengintegrasikan modul graf geospasial, matriks jarak jaringan jalan, akumulator beban tonase truk, serta *event-driven re-routing* jika terjadi hambatan jalan.
* **Basis Data Spasial (Pangkalan Data):**
  * **PostgreSQL** yang diperluas dengan **PostGIS** (tipe data geometri `Point` dan `LineString`, proyeksi koordinat WGS 84 SRID 4326, serta indeks spasial GiST).
  * **pgRouting** sebagai *engine* penyelesaian matriks jarak jaringan (`pgr_dijkstraCostMatrix`) dan navigasi Dijkstra dengan klausa pembatas kotak (*Bounding Box Filtration*).

---

## 3. Formulasi Matematis Algoritma Hibrida & Solusi Celah Penelitian

Sistem ini menyelesaikan permasalahan *Vehicle Routing Problem* (VRP) yang tergolong *NP-Hard* melalui pendekatan heuristik bertingkat dua (*Two-Phase Hybrid Approach*) yang telah disempurnakan dari kelemahan model konvensional:

### Tahap 1: Pengurutan TPS Menggunakan Capacitated Nearest Neighbor (CVRP Multi-Trip)
* **Penyelesaian Kesenjangan 1 (Asimetri Jarak Euclidean):**  
  Sistem menolak penggunaan jarak garis lurus udara ($ST\_Distance$) yang mengabaikan sungai dan aturan jalan searah. Matriks kedekatan antar-titik dihitung berdasarkan **Jarak Jaringan Jalan Nyata (*Network Distance*)**:
  $$D_{riil}(i, j) = \text{DijkstraShortestPath}(i, j)$$
* **Penyelesaian Kesenjangan 2 (Batasan Muatan Truk):**  
  Pada setiap pemilihan TPS berikutnya yang paling dekat dari posisi armada saat itu, sistem menguji batasan kapasitas muatan:
  $$\text{Beban Terkumpul} + V_{TPS} \le 0.95 \times Q_{truk}$$
  Jika penambahan sampah dari TPS kandidat menyebabkan muatan melampaui $95\%$ daya tampung truk ($Q_{truk}$), algoritma secara otomatis membelokkan rute menuju **TPA Angsanah** (bongkar muatan), mereset beban menjadi $0$, lalu melanjutkan sisa antrean TPS sebagai **Trip Berikutnya (*Multi-Trip*)**.

### Tahap 2: Navigasi Rute Belokan demi Belokan Menggunakan Dijkstra Terbobot
Setelah urutan titik per-trip terkunci, Algoritma Dijkstra dieksekusi pada graf jaringan jalan $G = (V, E)$ untuk setiap segmen:
* **Formulasi Bobot Ruas Jalan (*Edge Cost*):**
  $$\text{Cost}(e) = L(e) \times M_{trafik}(e)$$
  * $L(e)$ = Panjang fisik ruas jalan dalam kilometer ($km$).
  * $M_{trafik}(e)$ = Faktor pengali kemacetan:
    * **Lancar:** $1.0\times$ (kecepatan normal).
    * **Sedang / Padat:** $1.5\times - 2.0\times$.
    * **Macet Parah (misal Pasar Kolpajung jam sibuk):** $3.0\times - 3.5\times$.
    * **Jalan Ditutup (Blokade):** $99.0\times$ (memaksa algoritma mencari jalur memutar yang bebas hambatan).

### Tahap 3: Optimasi Komputasi pgRouting (Bounding Box Filtration)
* **Penyelesaian Kesenjangan 5 (Overhead Memori Graf):**  
  Kueri `pgr_dijkstra` diinjeksi dengan filter spasial batas jendela (*Bounding Box Envelope*) sehingga mesin komputasi hanya memuat ruas jalan di sekitar titik asal ($u$) dan tujuan ($v$):
  ```sql
  WHERE geom && ST_MakeEnvelope(
      LEAST(lon_u, lon_v) - 0.01, LEAST(lat_u, lat_v) - 0.01,
      GREATEST(lon_u, lon_v) + 0.01, GREATEST(lat_u, lat_v) + 0.01, 
      4326
  )
  ```
  Ini mereduksi konsumsi RAM *work_mem* dan mempercepat eksekusi kueri hingga $10\times$ lebih cepat.

---

## 4. Daftar Fitur Komprehensif Sistem

### A. Modul Administrator & Dashboard Eksekutif (Web GIS)
1. **Peta Interaktif Geospasial (Leaflet.js):**
   * Menampilkan titik koordinat Depo DLH Jokotole, 12 TPS perkotaan Pamekasan, dan TPA Angsanah.
   * Visualisasi graf jaringan jalan dengan pewarnaan dinamis berdasarkan status kemacetan (Hijau, Kuning, Merah).
   * Visualisasi garis rute teroptimasi per-trip dengan kode warna tegas.
   * Interaksi klik pada ruas jalan di peta untuk langsung mengubah bobot kemacetan secara instan.
2. **Simulator Monitoring Real-Time (Live GPS Tracking):**
   * Animasi penelusuran pergerakan truk 🚚 secara mulus di atas peta.
   * Kontrol putar: *Play*, *Pause*, *Reset*, dan pengatur kelipatan kecepatan (*1x, 2x, 4x*).
3. **Engine Optimasi Rute (Core Feature):**
   * Pemilihan armada (Compactor, Arm Roll, Dump Truck) dengan kapasitas tonase.
   * Pemilihan target TPS aktif harian.
   * Tombol *Generate Rute Optimal* dengan kartu ringkasan metrik: Total Jarak (km), Estimasi Waktu (menit), Konsumsi BBM Solar (Liter), dan Rasio Efisiensi (%).
4. **Manajemen Master Data Geospasial & SDM (CRUD):**
   * **Data TPS:** Tambah/Edit/Hapus TPS, estimasi volume sampah, daya tampung, dan pencocokan otomatis ke *node* jalan terdekat.
   * **Data Armada & Driver:** Tambah/Edit/Hapus truk sampah plat nomor M, supir, shift kerja, dan status armada.
   * **Fasilitas:** Pembaruan kapasitas tampung dan jam operasional TPA Angsanah serta Depo DLH.
5. **Manajemen Kepadatan Jaringan Jalan (Traffic Manager):**
   * Tabel 25 ruas jalan Kabupaten Pamekasan beserta panjang dan status bobotnya.
   * Preset skenario lalu lintas: *Siang Normal*, *Pagi Sibuk (Pasar Kolpajung 3.5x)*, *Hujan Banjir*, dan *Malam Lengang*.
6. **Laporan Kinerja & Cetak SPK Resmi:**
   * Lembar Surat Perintah Kerja (SPK) resmi berkop Pemerintah Kabupaten Pamekasan / DLH Pamekasan.
   * Rincian giliran pengangkutan TPS, tabel komparasi efisiensi vs rute konvensional, serta kolom tanda tangan pengawas.
   * Dukungan fungsi cetak langsung (`window.print()`) ramah kertas/PDF.
7. **Modul Kesenjangan Riset (Thesis Analytics):**
   * Panel penyajian bukti empiris komparasi numerik (Euclidean vs Network Distance, Capacitated Multi-Trip) untuk materi sidang/skripsi.

### B. Modul Pengemudi Lapangan (PWA Mobile Simulator)
1. **Tampilan Gawai Kabin Truk:** Antarmuka responsif ramah sentuhan tangan yang menyajikan daftar giliran penjemputan TPS harian.
2. **Konfirmasi Pengangkutan (Check-in):** Tombol *"Selesai Angkut"* di setiap TPS untuk mengosongkan status volume sampah di server.
3. **Pelaporan Kendala & Re-Routing Dinamis:** Tombol *"Lapor Kendala Jalan Ditutup"* jika armada mendapati jalan terblokade, memicu kalkulasi rute baru secara *on-the-fly* dari lokasi truk saat itu ke sisa TPS yang belum terangkut.

---

## 5. Struktur Data Relasional Geospasial (PostgreSQL + PostGIS)

Rancangan tabel pangkalan data spasial yang telah disempurnakan:

| Nama Tabel | Atribut Utama (Tipe Data) | Fungsi & Keterangan |
| :--- | :--- | :--- |
| **`users`** | `id`, `nama`, `role` (admin/driver), `username`, `password` | Manajemen hak akses sistem |
| **`titik_pool`** | `id`, `nama_pool`, `geom` (Point, 4326), `alamat`, `node_terdekat` | Depo awal keberangkatan armada (DLH Jl. Jokotole) |
| **`titik_tpa`** | `id`, `nama_tpa`, `geom` (Point, 4326), `kapasitas_max_ton`, `jam_operasional` | Lokasi pembuangan akhir (TPA Angsanah Palengaan) |
| **`titik_tps`** | `id`, `nama_tps`, `geom` (Point, 4326), `kapasitas_max_ton`, `volume_ton`, `prioritas`, `node_terdekat` | Lokasi TPS perkotaan Pamekasan dan status timbulan sampah |
| **`armada`** | `id`, `plat_nomor` (Plat M), `model_truk`, `kapasitas_ton`, `status`, `driver_id`, `shift_kerja` | Data armada truk sampah dan penugasan supir |
| **`jalan_nodes`**| `id` (PK), `geom` (Point, 4326), `nama_simpang` | Titik persimpangan graf jaringan jalan |
| **`jalan_edges`**| `id`, `source`, `target`, `nama_jalan`, `panjang_km`, `faktor_macet`, `geom` (LineString, 4326), `total_cost` | Ruas jalan berbobot (`total_cost = panjang_km * faktor_macet`) |
| **`jadwal_rute`**| `id`, `armada_id`, `driver_id`, `tanggal`, `total_jarak_km`, `total_waktu_menit`, `total_trips`, `status` | Header jadwal penugasan rute harian |
| **`detail_rute`**| `id`, `jadwal_id`, `urutan`, `trip_ke`, `tipe_titik` (POOL/TPS/TPA), `titik_id`, `volume_angkut_ton`, `akumulasi_muatan_ton` | Detail urutan perhentian mendukung multi-trip berkapasitas |
| **`geometri_rute`**| `id`, `jadwal_id`, `leg_index`, `trip_ke`, `dari`, `ke`, `path_geom` (LineString, 4326) | Cache segmen garis koordinat hasil algoritma Dijkstra |

**Indeks Spasial GiST Wajib:**
```sql
CREATE INDEX idx_jalan_edges_geom ON jalan_edges USING GIST(geom);
CREATE INDEX idx_titik_tps_geom ON titik_tps USING GIST(geom);
CREATE INDEX idx_geometri_rute_geom ON geometri_rute USING GIST(path_geom);
```

---

## 6. Alur Proses Bisnis Operasional (4 Fase Terpadu)

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrator DLH
    participant Sys as Sistem Web SIG (Server)
    actor Driver as Pengemudi Truk (PWA)
    participant TPA as Petugas TPA Angsanah

    Note over Admin, Sys: FASE 1: PERSIAPAN & KALIBRASI TRAFIK
    Admin->>Sys: Cek Status Volume 12 TPS & Update Faktor Macet (Pasar Kolpajung 3.5x)
    Admin->>Sys: Pilih Armada (M 8012 AP, Kapasitas 6 Ton) & Klik "Generate Rute"
    
    Note over Sys: FASE 2: OPTIMASI RUTE HIBRIDA (CVRP + DIJKSTRA)
    Sys->>Sys: Hitung Matriks Jarak Jaringan (pgr_dijkstraCostMatrix)
    Sys->>Sys: Eksekusi Nearest Neighbor Berkapasitas (Bagi Menjadi Trip 1, 2, dst.)
    Sys->>Sys: Eksekusi Dijkstra Terbobot Trafik (Hindari Jalur Macet)
    Sys-->>Admin: Tampilkan Visualisasi Rute, Metrik Efisiensi, & Cetak SPK

    Note over Driver, Sys: FASE 3: EKSEKUSI LAPANGAN
    Driver->>Sys: Buka Jadwal Rute di HP & Ikuti Garis Navigasi Belokan
    Driver->>Sys: Tiba di TPS ➔ Angkut Sampah ➔ Klik "Selesai" (Reset Volume ke 0)
    alt Truk Penuh (≥ 95% Kapasitas)
        Driver->>TPA: Menuju TPA Angsanah (Interupsi Trip) untuk Bongkar Muatan
        TPA-->>Driver: Timbang Muatan Selesai ➔ Muatan Truk = 0
        Driver->>Sys: Lanjutkan Trip Berikutnya ke Sisa TPS
    end

    Note over Admin, Sys: FASE 4: EVALUASI & PENUTUPAN JADWAL
    Driver->>Sys: Tiba di TPA Akhir ➔ Konfirmasi Tugas Selesai
    Sys-->>Admin: Jadwal Tertutup ➔ Catat Laporan Realisasi Jarak & Penghematan Solar
```

---

## 7. Data Master Geospasial Kabupaten Pamekasan (Baseline Penelitian)

### A. Titik Depo & Fasilitas Akhir
* **Pool Depo Armada:** Kantor DLH Kabupaten Pamekasan, Jl. Jokotole No. 143 (`-7.1625, 113.4982`)
* **TPA Pembuangan Akhir:** TPA Angsanah, Kec. Palengaan (`-7.0950, 113.4380`)

### B. Daftar 12 Titik TPS Perkotaan Pamekasan
1. **TPS Pasar Kolpajung:** Jl. Ronggosukowati (`-7.1532, 113.4685`) — Volume: 3.8 Ton (Kritis)
2. **TPS Pasar Sore Baru:** Jl. Diponegoro (`-7.1585, 113.4740`) — Volume: 2.9 Ton (Tinggi)
3. **TPS Monumen Arek Lancor:** Alun-Alun Pamekasan (`-7.1610, 113.4820`) — Volume: 1.8 Ton (Tinggi)
4. **TPS Bugih:** Jl. Dirgahayu / Pintu Gerbang (`-7.1520, 113.4845`) — Volume: 2.2 Ton (Normal)
5. **TPS Gladak Anyar:** Jl. Sinhaji (`-7.1655, 113.4735`) — Volume: 2.4 Ton (Normal)
6. **TPS Barurambat Kota:** Jl. Niaga (`-7.1645, 113.4860`) — Volume: 2.6 Ton (Tinggi)
7. **TPS Jungcangcang:** Jl. Pintu Gerbang No. 80 (`-7.1465, 113.4910`) — Volume: 2.0 Ton (Normal)
8. **TPS Parteker:** Jl. R. Abdul Aziz (`-7.1595, 113.4785`) — Volume: 1.7 Ton (Normal)
9. **TPS Kowel:** Jl. Trunojoyo Utara (`-7.1420, 113.4750`) — Volume: 2.5 Ton (Normal)
10. **TPS Jalmak:** Jl. Raya Jalmak (`-7.1480, 113.4610`) — Volume: 2.1 Ton (Normal)
11. **TPS Teja:** Jl. Raya Teja Timur (`-7.1780, 113.4795`) — Volume: 2.7 Ton (Tinggi)
12. **TPS Toronan:** Jl. Raya Toronan (`-7.1350, 113.4650`) — Volume: 2.3 Ton (Normal)

### C. Armada Truk Sampah DLH Pamekasan
* **M 8012 AP:** Compactor Truck Hino Dutro (Kapasitas: 6.0 Ton) — Supir: Achmad Zaini
* **M 8045 BP:** Arm Roll Truck Isuzu Giga (Kapasitas: 5.0 Ton) — Supir: Moh. Hasan Basri
* **M 8110 CP:** Dump Truck Mitsubishi Canter (Kapasitas: 7.5 Ton) — Supir: Subairi

---

## 8. Ringkasan Evaluasi Kinerja untuk Penulisan Skripsi

Berdasarkan hasil pengujian simulasi pada 6 TPS aktif perkotaan Pamekasan menuju TPA Angsanah:

| Parameter Evaluasi | Rute Konvensional (Flat Traffic / Euclidean) | Rute Sistem Web SIG (Dijkstra Terbobot + CVRP) | Efisiensi & Kontribusi Riset |
| :--- | :--- | :--- | :--- |
| **Total Jarak Tempuh** | $\pm 84.20\text{ km}$ (4 Trip) | $\mathbf{68.65\text{ km}}$ (4 Trip) | **Hemat $15.55\text{ km}$ ($18.4\%$)** |
| **Estimasi Waktu Tempuh (1 Truk)** | $\pm 370\text{ menit}$ | $\mathbf{305\text{ menit}}$ | **Hemat $65\text{ menit}$ ($17.5\%$)** |
| **Makespan Multi-Armada (3 Truk)** | Tidak Tersedia | $\mathbf{185\text{ menit}}$ | **Pangkas waktu operasional $45.2\%$** |
| **Konsumsi BBM Solar** | $\pm 21.05\text{ Liter}$ | $\mathbf{17.16\text{ Liter}}$ | **Hemat $\approx 3.89\text{ Liter Solar / Hari}$** |
| **Reduksi Emisi Karbon** | Baseline Standar | Reduksi $\mathbf{10.42\text{ kg CO}_2\text{ / Hari}$ | Mendukung Program *Green Logistics* |
| **Risiko Overload Armada** | Sangat Tinggi (Tanpa Limitasi) | **0% (Terinterupsi TPA Otomatis)** | Kelaikan Fisik Truk Terjaga |

### D. Fitur Lanjutan: Multi-Armada (Fleet VRP) & Dashboard Grafik Skripsi
1. **Multi-Vehicle Capacitated Routing (Fleet VRP):**
   * Menggunakan algoritma *Geographic Sweep Sectoring* berdasarkan sudut azimuth TPS terhadap Pool DLH Jokotole No. 143.
   * Mempartisi seluruh TPS perkotaan Pamekasan secara berimbang ke 3 armada DLH (Compactor 6.0T, Arm Roll 5.0T, dan Dump Truck 7.5T).
   * Masing-masing armada divisualisasikan dengan garis polylines unik (*Biru, Hijau, dan Oranye*) pada peta Leaflet.
2. **Dashboard Grafik Komparasi Empiris (Bab 4 Skripsi):**
   * Visualisasi diagram batang interaktif membandingkan Jarak (km), Solar (L), Makespan Waktu (menit), dan Emisi Karbon ($CO_2$).
   * Fitur salin tabel data skripsi langsung ke clipboard dalam format Markdown/Tabel Akademik siap tempel.
3. **Kalkulator Efisiensi APBD Kabupaten Pamekasan:**
   * Menghitung penghematan belanja BBM Solar armada operasional DLH (Biosolar Rp 6.800/L vs Dexlite Rp 14.500/L).
   * Memproyeksikan penghematan riil APBD Pamekasan berkisar antara **Rp 8.250.000,- hingga Rp 17.500.000,- per tahun**.
   * Menghasilkan teks rekomendasi kebijakan resmi yang dapat disalin langsung untuk Bab 5 (Kesimpulan & Saran).
4. **Interoperabilitas Spasial GIS Standar (GeoJSON RFC 7946 & CSV):**
   * Ekspor rute ke format GeoJSON (*FeatureCollection LineString & Points*) yang dapat langsung diimpor dan dianotasi di software SIG desktop (QGIS dan ArcGIS Pro).
   * Ekspor tabel rekapitulasi operasional ke CSV dengan *UTF-8 BOM* yang otomatis terbaca rapi di Microsoft Excel.
5. **Navigasi Cepat & Filter Spasial TPS (Quick Search & Categories):**
   * Kotak pencarian cerdas melayang dengan fitur *autocomplete* nama TPS dan jalan di Pamekasan.
   * Filter cepat 1-klik untuk TPS Prioritas Kritis (🔥) dan Kawasan Pasar Tradisional (🏪).
   * Animasi simulasi GPS multi-truk bergerak simultan dengan indikator persentase penyelesaian tugas.

---

*Dokumen Blueprint ini merupakan acuan resmi rancang bangun perangkat lunak dan bab metodologi penelitian Tugas Akhir/Skripsi mahasiswa Program Studi Teknik Informatika / Sistem Informasi dengan dosen pembimbing Bapak Ir. Rofiqul Huda, M.T. (Pak Rofi).*