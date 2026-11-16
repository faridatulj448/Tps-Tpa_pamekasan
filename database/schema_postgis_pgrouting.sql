-- =====================================================================
-- DATABASE SCHEMA: SISTEM INFORMASI GEOGRAFIS (SIG) OPTIMASI RUTE SAMPAH
-- Mesin: PostgreSQL 14+ / PostGIS 3.x / pgRouting 3.x
-- Mendukung: Capacitated VRP (Multi-Trip) & Dijkstra Berbobot Kepadatan Lalu Lintas
-- =====================================================================

-- 1. AKTIFKAN EKSTENSI SPASIAL & ROUTING
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgrouting;

-- 2. TABEL PENGGUNA (AUTENTIKASI & ROLE)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'driver')),
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABEL POOL / DEPO KEBERANGKATAN ARMADA
CREATE TABLE IF NOT EXISTS titik_pool (
    id SERIAL PRIMARY KEY,
    nama_pool VARCHAR(100) NOT NULL,
    geom GEOMETRY(Point, 4326) NOT NULL,
    alamat TEXT,
    node_terdekat INT
);

-- 4. TABEL TEMPAT PEMROSESAN AKHIR (TPA)
CREATE TABLE IF NOT EXISTS titik_tpa (
    id SERIAL PRIMARY KEY,
    nama_tpa VARCHAR(100) NOT NULL,
    geom GEOMETRY(Point, 4326) NOT NULL,
    kapasitas_max_ton NUMERIC(10, 2) DEFAULT 500.0,
    jam_operasional VARCHAR(50) DEFAULT '06:00 - 18:00',
    node_terdekat INT
);

-- 5. TABEL TEMPAT PEMBUANGAN SEMENTARA (TPS)
CREATE TABLE IF NOT EXISTS titik_tps (
    id SERIAL PRIMARY KEY,
    nama_tps VARCHAR(100) NOT NULL,
    geom GEOMETRY(Point, 4326) NOT NULL,
    kapasitas_max_ton NUMERIC(5, 2) NOT NULL DEFAULT 4.0,
    volume_saat_ini_ton NUMERIC(5, 2) NOT NULL DEFAULT 2.5,
    prioritas VARCHAR(20) DEFAULT 'Normal' CHECK (prioritas IN ('Rendah', 'Normal', 'Tinggi', 'Kritis')),
    node_terdekat INT,
    status_aktif BOOLEAN DEFAULT TRUE,
    terakhir_diangkut TIMESTAMP
);

-- 6. TABEL ARMADA (TRUK SAMPAH)
CREATE TABLE IF NOT EXISTS armada (
    id SERIAL PRIMARY KEY,
    plat_nomor VARCHAR(20) UNIQUE NOT NULL,
    model_truk VARCHAR(50) DEFAULT 'Compactor Truck',
    kapasitas_ton NUMERIC(5, 2) NOT NULL DEFAULT 6.0,
    status VARCHAR(20) DEFAULT 'Tersedia' CHECK (status IN ('Tersedia', 'Beroperasi', 'Maintenance')),
    driver_id INT REFERENCES users(id) ON DELETE SET NULL
);

-- 7. TABEL SIMPUL JARINGAN JALAN (ROAD NODES / VERTICES)
CREATE TABLE IF NOT EXISTS jalan_nodes (
    id SERIAL PRIMARY KEY,
    geom GEOMETRY(Point, 4326) NOT NULL
);

-- 8. TABEL RUAS JARINGAN JALAN (ROAD EDGES / WAYS)
-- Kolom 'total_cost' dihitung otomatis dari panjang dikalikan faktor kemacetan lalu lintas
CREATE TABLE IF NOT EXISTS jalan_edges (
    id SERIAL PRIMARY KEY,
    source INT NOT NULL,
    target INT NOT NULL,
    nama_jalan VARCHAR(150),
    panjang_km NUMERIC(8, 4) NOT NULL,
    faktor_macet NUMERIC(4, 2) DEFAULT 1.0 CHECK (faktor_macet >= 1.0),
    tipe_jalan VARCHAR(50) DEFAULT 'primary',
    satu_arah BOOLEAN DEFAULT FALSE,
    geom GEOMETRY(LineString, 4326) NOT NULL,
    total_cost NUMERIC(10, 4) GENERATED ALWAYS AS (panjang_km * faktor_macet) STORED
);

-- 9. TABEL JADWAL & HEADER RUTE PENGANGKUTAN
CREATE TABLE IF NOT EXISTS jadwal_rute (
    id SERIAL PRIMARY KEY,
    armada_id INT REFERENCES armada(id) ON DELETE CASCADE,
    driver_id INT REFERENCES users(id) ON DELETE SET NULL,
    tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
    total_jarak_km NUMERIC(8, 2) DEFAULT 0.0,
    total_waktu_menit INT DEFAULT 0,
    total_sampah_ton NUMERIC(8, 2) DEFAULT 0.0,
    total_trip INT DEFAULT 1,
    status VARCHAR(30) DEFAULT 'Dijadwalkan' CHECK (status IN ('Dijadwalkan', 'Sedang Berjalan', 'Selesai', 'Dibatalkan')),
    waktu_mulai TIMESTAMP,
    waktu_selesai TIMESTAMP
);

-- 10. TABEL DETAIL PERHENTIAN RUTE (HASIL NEAREST NEIGHBOR DENGAN TRIP MULTI-DEPOT)
CREATE TABLE IF NOT EXISTS detail_rute (
    id SERIAL PRIMARY KEY,
    jadwal_id INT REFERENCES jadwal_rute(id) ON DELETE CASCADE,
    urutan INT NOT NULL,
    trip_ke INT DEFAULT 1,
    tipe_titik VARCHAR(10) NOT NULL CHECK (tipe_titik IN ('POOL', 'TPS', 'TPA')),
    titik_id INT NOT NULL,
    nama_lokasi VARCHAR(150),
    volume_sampah_ton NUMERIC(5, 2) DEFAULT 0.0,
    akumulasi_muatan_ton NUMERIC(5, 2) DEFAULT 0.0,
    status_selesai BOOLEAN DEFAULT FALSE,
    waktu_selesai TIMESTAMP
);

-- 11. TABEL CACHE GEOMETRI HASIL DIJKSTRA (PER SEGMEN / PER LEG)
CREATE TABLE IF NOT EXISTS geometri_rute (
    id SERIAL PRIMARY KEY,
    jadwal_id INT REFERENCES jadwal_rute(id) ON DELETE CASCADE,
    leg_index INT NOT NULL,
    trip_ke INT DEFAULT 1,
    dari_titik VARCHAR(100),
    ke_titik VARCHAR(100),
    jarak_km NUMERIC(8, 4),
    waktu_menit NUMERIC(8, 2),
    path_geom GEOMETRY(LineString, 4326) NOT NULL
);

-- =====================================================================
-- INDEKS SPASIAL GIST UNTUK PERFORMA TINGGI (MENGATASI KESENJANGAN 5)
-- =====================================================================
CREATE INDEX IF NOT EXISTS idx_titik_tps_geom ON titik_tps USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_titik_tpa_geom ON titik_tpa USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_titik_pool_geom ON titik_pool USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_jalan_edges_geom ON jalan_edges USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_jalan_nodes_geom ON jalan_nodes USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_geometri_rute_geom ON geometri_rute USING GIST(path_geom);

-- =====================================================================
-- CONTOH KUERI DIJKSTRA DENGAN BOUNDING BOX FILTRATION (OPTIMALISASI RAM)
-- =====================================================================
-- Kueri ini mengisolasi pemanggilan pgr_dijkstra hanya pada kotak koordinat
-- di sekitar titik start & target sehingga tidak memuat seluruh graf kota ke RAM:
/*
SELECT * FROM pgr_dijkstra(
    'SELECT id, source, target, total_cost AS cost 
     FROM jalan_edges 
     WHERE geom && ST_MakeEnvelope(
         LEAST(113.43, 113.50) - 0.01, LEAST(-7.18, -7.09) - 0.01,
         GREATEST(113.43, 113.50) + 0.01, GREATEST(-7.18, -7.09) + 0.01, 
         4326)',
    1, 20, directed := false
);
*/
