// =====================================================================
// CLI SCRIPT: INISIALISASI & SEED DATABASE POSTGIS & PGROUTING
// Jalankan: npm run db:init
// =====================================================================

import { migrateAndSeedDatabase, checkDbConnection } from "./db.js";

async function main() {
  console.log("=======================================================");
  console.log("MEMULAI MIGRASI BASIS DATA SPASIAL PAMEKASAN");
  console.log("Mesin: PostgreSQL 14+ / PostGIS 3.x / pgRouting 3.x");
  console.log("=======================================================");

  const status = await checkDbConnection();
  console.log(`Target Host: ${status.config.host}:${status.config.port}`);
  console.log(`Database   : ${status.config.database}`);
  console.log(`User       : ${status.config.user}`);
  console.log("-------------------------------------------------------");

  if (!status.isConnected) {
    console.error("\n❌ GAGAL MENYAMBUNG KE POSTGRESQL!");
    console.error(`Pesan Error: ${status.lastError}`);
    console.error("\nPanduan Penyelesaian:");
    console.error("1. Pastikan service PostgreSQL sudah berjalan (Start service di Windows Services / pgAdmin).");
    console.error("2. Buat database baru bernama 'sig_sampah_pamekasan' di pgAdmin atau jalankan kueri:");
    console.error("   CREATE DATABASE sig_sampah_pamekasan;");
    console.error("3. Jika menggunakan password berbeda, atur file .env di folder backend:");
    console.error("   PGHOST=localhost");
    console.error("   PGPORT=5432");
    console.error("   PGDATABASE=sig_sampah_pamekasan");
    console.error("   PGUSER=postgres");
    console.error("   PGPASSWORD=password_anda");
    process.exit(1);
  }

  try {
    const res = await migrateAndSeedDatabase();
    console.log("\n✅ MIGRASI DAN SEEDING BERHASIL 100%!");
    res.logs.forEach((log) => console.log(`   • ${log}`));
    console.log("-------------------------------------------------------");
    console.log(`Total Simpul Jalan (Nodes) : ${res.dbStatus.tableStats.nodesCount}`);
    console.log(`Total Ruas Jalan (Edges)   : ${res.dbStatus.tableStats.edgesCount}`);
    console.log(`Total Titik TPS Pamekasan  : ${res.dbStatus.tableStats.tpsCount}`);
    console.log(`Total Armada DLH           : ${res.dbStatus.tableStats.armadaCount}`);
    console.log("=======================================================");
  } catch (err) {
    console.error("\n❌ TERJADI KESALAHAN SAAT MIGRASI:");
    console.error(err.message);
    process.exit(1);
  }
}

main();
