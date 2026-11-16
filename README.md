# Sistem Informasi Geografis (SIG) Optimasi Rute Pengangkutan Sampah

Aplikasi Web SIG untuk optimasi rute pengangkutan sampah perkotaan (Studi Kasus: **Kabupaten Pamekasan, Madura, Jawa Timur**) menggunakan algoritma hibrida **Nearest Neighbor** dan **Dijkstra** dengan pembobotan **kepadatan lalu lintas** dan pemenuhan batasan muatan (**Capacitated VRP Multi-Trip**).

* **Pool Depo Armada:** Kantor Dinas Lingkungan Hidup (DLH) Kab. Pamekasan (Jl. Jokotole No. 143)
* **TPA Pembuangan Akhir:** TPA Angsanah, Kec. Palengaan, Kab. Pamekasan
* **Cakupan Titik TPS:** Pasar Kolpajung, Pasar Sore Baru, Arek Lancor, Barurambat, Bugih, Gladak Anyar, Jungcangcang, Parteker, Kowel, Teja, Jalmak, Toronan.

---

## 🚀 Cara Menjalankan Aplikasi

Aplikasi terdiri dari dua komponen utama: **Backend API** dan **Frontend Web GIS**. Keduanya sudah disiapkan dan dapat dijalankan langsung:

### 1. Menjalankan Backend (Node.js Express)
Buka terminal baru di folder `backend`:
```powershell
cd "d:\universitas\semester7\pak rofi\backend"
npm start
```
* Backend API akan aktif di: `http://localhost:5000`
* Endpoints utama:
  * `GET /api/master` — Mengambil data titik Pool, TPA, TPS, armada, dan graf jalan.
  * `POST /api/route/optimize` — Menghasilkan rute teroptimasi (Nearest Neighbor + Dijkstra).
  * `POST /api/traffic/preset` — Mengatur skenario lalu lintas (pagi sibuk, hujan, malam).
  * `POST /api/driver/checkin` — Konfirmasi pengangkutan sampah di TPS oleh supir.
  * `GET /api/research-gap/compare` — Data komparasi empiris untuk kebutuhan skripsi.

### 2. Menjalankan Frontend (Vite + React + Leaflet)
Buka terminal baru di folder `frontend`:
```powershell
cd "d:\universitas\semester7\pak rofi\frontend"
npm run dev
```
* Buka peramban (browser) dan akses: **`http://localhost:5173`**

---

## 🗂️ Struktur Proyek

```
pak rofi/
├── backend/
│   ├── datasetYogyakarta.js       # Data spasial titik Depo, TPA Piyungan, 12 TPS, dan graf jalan Jogja
│   ├── routingEngine.js           # Mesin algoritma Capacitated NN, Dijkstra terbobot, dan Distance Matrix
│   ├── server.js                  # Express API server
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx                # Dashboard Web GIS, Modul PWA Driver, & Tab Thesis Riset
│   │   ├── index.css              # Desain UI modern dark mode, glassmorphism, responsive
│   │   └── main.jsx
│   ├── index.html                 # Leaflet CSS & Google Fonts
│   └── package.json
├── database/
│   └── schema_postgis_pgrouting.sql # Skema SQL PostgreSQL 14+, PostGIS 3.x, & pgRouting 3.x lengkap
├── blueprint_sig_optimasi_rute_sampah.md # Dokumen perancangan awal sistem
├── Celah Penelitian Rute Sampah.md       # Analisis kritis & 5 research gaps dengan 67 referensi
└── README.md
```

---

## 💡 Fitur Utama Aplikasi

### 1. Dashboard Eksekutif & Peta Interaktif (Leaflet.js)
* **Peta Graf Interaktif:** Menampilkan titik Depo Pool DLH (ikon gedung), TPA Piyungan (ikon pabrik), dan marker TPS bernomor urut sesuai hasil optimasi.
* **Visualisasi Trafik Jalan:** Ruas jalan diberi kode warna sesuai tingkat kemacetan:
  * 🟢 Hijau/Biru: Lancar ($\le 1.2\times$).
  * 🟡 Oranye: Padat/Sedang ($1.5\times - 2.0\times$).
  * 🔴 Merah: Macet Parah ($> 2.5\times$).
* **Pemilih Armada & Kapasitas:** Pilihan truk pengangkut (*Compactor*, *Arm Roll*, *Dump Truck*) dengan batas muatan tonase.
* **Manajemen Target TPS:** Memilih TPS mana saja yang akan dijadwalkan untuk penjemputan hari ini.
* **Floating Analytics Cards:** Menampilkan metrik real-time: Total Jarak (km), Estimasi Waktu (menit), Estimasi Konsumsi Solar (Liter), dan Persentase Efisiensi.

### 2. Modul Pengemudi (PWA / Mobile Simulation)
* Tampilan ramah gawai untuk sopir di kabin truk.
* Panduan perhentian langkah-demi-langkah (*step-by-step waypoint*).
* Tombol **"Selesai"** (Check-in) saat tiba di TPS untuk mengosongkan volume TPS dan mencatat progres pengangkutan.

### 3. Modul Kesenjangan Riset (*Thesis / Skripsi View*)
* Menampilkan bukti empiris komparasi numerik:
  * **Kesenjangan 1:** Jarak Jaringan Jalan (*Network Distance Matrix*) vs Jarak Udara (*Euclidean Distance*).
  * **Kesenjangan 2:** Batasan Kapasitas (*Capacitated VRP Multi-Trip*) yang memecah rute menjadi beberapa putaran ke TPA saat muatan truk penuh, menghindari *overload*.

---

## 🎓 Panduan Bimbingan dengan Pak Rofi

Saat berkonsultasi atau mempresentasikan progres kepada Pak Rofi, Anda dapat menunjukkan:
1. **Aplikasi Berjalan Langsung:** Buka `http://localhost:5173` dan demonstrasikan tombol **"GENERATE RUTE OPTIMAL"**. Tunjukkan bagaimana rute menghindari Jl. Malioboro saat jam sibuk dan memilih rute by-pass yang lebih lancar.
2. **Skema Basis Data PostgreSQL/PostGIS:** Tunjukkan berkas [database/schema_postgis_pgrouting.sql](file:///d:/universitas/semester7/pak%20rofi/database/schema_postgis_pgrouting.sql) yang sudah dilengkapi indeks spasial GiST dan simulasi kueri `pgr_dijkstra` teroptimasi *Bounding Box*.
3. **Penyelesaian Celah Penelitian:** Tunjukkan tab *Kesenjangan Riset* di aplikasi sebagai bukti kontribusi akademik (*novelty*) dari penelitian Anda.
