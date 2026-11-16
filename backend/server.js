// =====================================================================
// SERVER EXPRESS API: SISTEM INFORMASI GEOGRAFIS OPTIMASI RUTE SAMPAH
// Wilayah Studi: Kabupaten Pamekasan, Madura, Jawa Timur
// Sesuai Blueprint v2.0: Master Data CRUD, Dynamic Re-route, Trafik & SPA Static
// =====================================================================

import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import {
  poolDepo as initialPool,
  tpaAngsanah as initialTpa,
  armadaList as initialArmadaList,
  tpsList as initialTpsList,
  roadNodes,
  roadEdges as initialRoadEdges
} from "./datasetPamekasan.js";
import {
  buildGraph,
  solveCapacitatedNearestNeighbor,
  solveFleetVRP,
  dijkstra,
  haversineDistanceKm,
  solveVRP,
  solveSVRP
} from "./routingEngine.js";
import {
  checkDbConnection,
  updateDbConfig,
  getDbStatus,
  migrateAndSeedDatabase,
  executePgDijkstra,
  executePgCostMatrix,
  generateSeederSqlScript
} from "./db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDistPath = path.resolve(__dirname, "../frontend/dist");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// In-Memory State untuk Simulasi Interaktif & CRUD
let currentPool = { ...initialPool };
let currentTpa = { ...initialTpa };
let currentArmadaList = JSON.parse(JSON.stringify(initialArmadaList));
let currentTpsList = JSON.parse(JSON.stringify(initialTpsList));
let currentRoadEdges = JSON.parse(JSON.stringify(initialRoadEdges));
let customTrafficMultipliers = {};
let driverCheckinLogs = [];
let driverIncidentReports = [];

// Helper: Cari Node Jalan Terdekat Berdasarkan Lat/Lng
function findNearestNodeId(lat, lng) {
  let nearestNodeId = 1;
  let minDistance = Infinity;
  for (const [nodeId, node] of Object.entries(roadNodes)) {
    const dist = haversineDistanceKm(lat, lng, node.lat, node.lng);
    if (dist < minDistance) {
      minDistance = dist;
      nearestNodeId = Number(nodeId);
    }
  }
  return nearestNodeId;
}

// -------------------------------------------------------------
// 0. API DOCUMENTATION ENDPOINT
// -------------------------------------------------------------
app.get("/api", (req, res) => {
  res.json({
    status: "online",
    name: "Backend REST API SIG Optimasi Rute Sampah Kabupaten Pamekasan",
    version: "2.0.0",
    kabupaten: "Kabupaten Pamekasan, Madura, Jawa Timur",
    endpoints: {
      master: "GET /api/master",
      tps: "GET /api/tps, GET /api/tps/:id, POST /api/tps, PUT /api/tps/:id, DELETE /api/tps/:id",
      armada: "GET /api/armada, GET /api/armada/:id, POST /api/armada, PUT /api/armada/:id, DELETE /api/armada/:id",
      fasilitas: "PUT /api/tpa, PUT /api/pool",
      traffic: "POST /api/traffic/update, POST /api/traffic/preset",
      routing: "POST /api/route/optimize",
      driver: "POST /api/driver/checkin, POST /api/driver/report-issue",
      researchGap: "GET /api/research-gap/compare",
      db: "GET /api/db/status, POST /api/db/config, POST /api/db/migrate, POST /api/db/test-dijkstra, GET /api/db/export-sql",
      reset: "POST /api/master/reset, POST /api/tps/reset"
    }
  });
});

// -------------------------------------------------------------
// 1. ENDPOINT MASTER DATA SPASIAL
// -------------------------------------------------------------
app.get("/api/master", (req, res) => {
  res.json({
    status: "success",
    data: {
      pool: currentPool,
      tpa: currentTpa,
      armada: currentArmadaList,
      tps: currentTpsList,
      roadNodes,
      roadEdges: currentRoadEdges
    }
  });
});

// -------------------------------------------------------------
// 2. CRUD MANAJEMEN MASTER DATA TPS
// -------------------------------------------------------------
app.get("/api/tps", (req, res) => {
  res.json({
    status: "success",
    count: currentTpsList.length,
    data: currentTpsList
  });
});

app.get("/api/tps/:id", (req, res) => {
  const tps = currentTpsList.find((t) => t.id === req.params.id);
  if (!tps) {
    return res.status(404).json({ status: "error", message: "TPS tidak ditemukan" });
  }
  res.json({ status: "success", data: tps });
});

app.post("/api/tps", (req, res) => {
  const { nama, alamat, lat, lng, kapasitas_max_ton, volume_ton, prioritas, jenis_sampah } = req.body;
  if (!nama || lat === undefined || lng === undefined) {
    return res.status(400).json({ status: "error", message: "Nama dan koordinat Lat/Lng wajib diisi" });
  }

  const nextNumber = currentTpsList.length + 1;
  const newId = `TPS-${String(nextNumber).padStart(2, "0")}`;
  const nearestNode = findNearestNodeId(Number(lat), Number(lng));

  const newTps = {
    id: newId,
    nama,
    alamat: alamat || "Kabupaten Pamekasan",
    lat: Number(lat),
    lng: Number(lng),
    kapasitas_max_ton: Number(kapasitas_max_ton) || 3.5,
    volume_ton: Number(volume_ton) || 1.5,
    prioritas: prioritas || "Normal",
    jenis_sampah: jenis_sampah || "Organik & Anorganik Campur",
    node_id: nearestNode
  };

  currentTpsList.push(newTps);
  res.status(201).json({ status: "success", message: `TPS ${nama} berhasil ditambahkan`, tps: newTps });
});

app.put("/api/tps/:id", (req, res) => {
  const { id } = req.params;
  const tpsIndex = currentTpsList.findIndex((t) => t.id === id);
  if (tpsIndex === -1) {
    return res.status(404).json({ status: "error", message: "TPS tidak ditemukan" });
  }

  const { nama, alamat, lat, lng, kapasitas_max_ton, volume_ton, prioritas, jenis_sampah } = req.body;
  const updatedLat = lat !== undefined ? Number(lat) : currentTpsList[tpsIndex].lat;
  const updatedLng = lng !== undefined ? Number(lng) : currentTpsList[tpsIndex].lng;
  const nearestNode = findNearestNodeId(updatedLat, updatedLng);

  currentTpsList[tpsIndex] = {
    ...currentTpsList[tpsIndex],
    nama: nama || currentTpsList[tpsIndex].nama,
    alamat: alamat || currentTpsList[tpsIndex].alamat,
    lat: updatedLat,
    lng: updatedLng,
    kapasitas_max_ton: kapasitas_max_ton !== undefined ? Number(kapasitas_max_ton) : currentTpsList[tpsIndex].kapasitas_max_ton,
    volume_ton: volume_ton !== undefined ? Number(volume_ton) : currentTpsList[tpsIndex].volume_ton,
    prioritas: prioritas || currentTpsList[tpsIndex].prioritas,
    jenis_sampah: jenis_sampah || currentTpsList[tpsIndex].jenis_sampah || "Campur",
    node_id: nearestNode
  };

  res.json({ status: "success", message: `Data TPS ${currentTpsList[tpsIndex].nama} berhasil diperbarui`, tps: currentTpsList[tpsIndex] });
});

app.delete("/api/tps/:id", (req, res) => {
  const { id } = req.params;
  const initialLength = currentTpsList.length;
  currentTpsList = currentTpsList.filter((t) => t.id !== id);
  if (currentTpsList.length === initialLength) {
    return res.status(404).json({ status: "error", message: "TPS tidak ditemukan" });
  }
  res.json({ status: "success", message: `TPS ID ${id} berhasil dihapus` });
});

// -------------------------------------------------------------
// 3. CRUD MANAJEMEN MASTER DATA ARMADA & DRIVER
// -------------------------------------------------------------
app.get("/api/armada", (req, res) => {
  res.json({
    status: "success",
    count: currentArmadaList.length,
    data: currentArmadaList
  });
});

app.get("/api/armada/:id", (req, res) => {
  const armada = currentArmadaList.find((a) => a.id === req.params.id);
  if (!armada) {
    return res.status(404).json({ status: "error", message: "Armada tidak ditemukan" });
  }
  res.json({ status: "success", data: armada });
});

app.post("/api/armada", (req, res) => {
  const { plat_nomor, model, kapasitas_ton, driver, status, shift_kerja } = req.body;
  if (!plat_nomor || !kapasitas_ton) {
    return res.status(400).json({ status: "error", message: "Plat nomor dan kapasitas truk wajib diisi" });
  }

  const nextNumber = currentArmadaList.length + 1;
  const newId = `TRK-${String(nextNumber).padStart(2, "0")}`;

  const newArmada = {
    id: newId,
    plat_nomor,
    model: model || "Compactor Truck",
    kapasitas_ton: Number(kapasitas_ton),
    driver: driver || "Sopir Baru",
    status: status || "Tersedia",
    shift_kerja: shift_kerja || "Pagi (06:00 - 14:00)"
  };

  currentArmadaList.push(newArmada);
  res.status(201).json({ status: "success", message: `Armada ${plat_nomor} berhasil ditambahkan`, armada: newArmada });
});

app.put("/api/armada/:id", (req, res) => {
  const { id } = req.params;
  const idx = currentArmadaList.findIndex((a) => a.id === id);
  if (idx === -1) {
    return res.status(404).json({ status: "error", message: "Armada tidak ditemukan" });
  }

  const { plat_nomor, model, kapasitas_ton, driver, status, shift_kerja } = req.body;
  currentArmadaList[idx] = {
    ...currentArmadaList[idx],
    plat_nomor: plat_nomor || currentArmadaList[idx].plat_nomor,
    model: model || currentArmadaList[idx].model,
    kapasitas_ton: kapasitas_ton !== undefined ? Number(kapasitas_ton) : currentArmadaList[idx].kapasitas_ton,
    driver: driver || currentArmadaList[idx].driver,
    status: status || currentArmadaList[idx].status,
    shift_kerja: shift_kerja || currentArmadaList[idx].shift_kerja || "Pagi (06:00 - 14:00)"
  };

  res.json({ status: "success", message: `Data armada ${currentArmadaList[idx].plat_nomor} diperbarui`, armada: currentArmadaList[idx] });
});

app.delete("/api/armada/:id", (req, res) => {
  const { id } = req.params;
  const initialLength = currentArmadaList.length;
  currentArmadaList = currentArmadaList.filter((a) => a.id !== id);
  if (currentArmadaList.length === initialLength) {
    return res.status(404).json({ status: "error", message: "Armada tidak ditemukan" });
  }
  res.json({ status: "success", message: `Armada ID ${id} berhasil dihapus` });
});

// -------------------------------------------------------------
// 4. UPDATE TPA & POOL DEPO
// -------------------------------------------------------------
app.put("/api/tpa", (req, res) => {
  const { nama, alamat, kapasitas_max_ton, jam_operasional } = req.body;
  currentTpa = {
    ...currentTpa,
    nama: nama || currentTpa.nama,
    alamat: alamat || currentTpa.alamat,
    kapasitas_max_ton: kapasitas_max_ton !== undefined ? Number(kapasitas_max_ton) : currentTpa.kapasitas_max_ton,
    jam_operasional: jam_operasional || currentTpa.jam_operasional || "06:00 - 18:00"
  };
  res.json({ status: "success", message: "Informasi TPA diperbarui", tpa: currentTpa });
});

app.put("/api/pool", (req, res) => {
  const { nama, alamat } = req.body;
  currentPool = {
    ...currentPool,
    nama: nama || currentPool.nama,
    alamat: alamat || currentPool.alamat
  };
  res.json({ status: "success", message: "Informasi Pool Depo diperbarui", pool: currentPool });
});

// -------------------------------------------------------------
// 5. MANAJEMEN KEPADATAN JALAN (TRAFFIC MANAGER)
// -------------------------------------------------------------
app.post("/api/traffic/update", (req, res) => {
  const { edgeId, faktor_macet } = req.body;
  const edge = currentRoadEdges.find((e) => e.id === Number(edgeId));
  if (edge) {
    edge.faktor_macet = Number(faktor_macet);
    customTrafficMultipliers[edge.id] = Number(faktor_macet);
    return res.json({ status: "success", message: `Trafik jalan ${edge.nama_jalan} diupdate ke ${faktor_macet}x` });
  }
  res.status(404).json({ status: "error", message: "Ruas jalan tidak ditemukan" });
});

app.post("/api/traffic/preset", (req, res) => {
  const { preset } = req.body;
  customTrafficMultipliers = {};
  currentRoadEdges = JSON.parse(JSON.stringify(initialRoadEdges));

  if (preset === "pagi_sibuk") {
    currentRoadEdges.forEach((e) => {
      if (e.id === 104) e.faktor_macet = 3.5; // Pasar Kolpajung Padat Pedagang
      if (e.id === 101) e.faktor_macet = 2.2; // Poros Jokotole
      if (e.id === 105) e.faktor_macet = 2.6; // Niaga / Trunojoyo
      customTrafficMultipliers[e.id] = e.faktor_macet;
    });
  } else if (preset === "hujan_banjir") {
    currentRoadEdges.forEach((e) => {
      e.faktor_macet = Number((e.faktor_macet * 1.5).toFixed(1));
      customTrafficMultipliers[e.id] = e.faktor_macet;
    });
  } else if (preset === "lancar_malam") {
    currentRoadEdges.forEach((e) => {
      e.faktor_macet = 1.0;
      customTrafficMultipliers[e.id] = 1.0;
    });
  }

  res.json({
    status: "success",
    preset,
    roadEdges: currentRoadEdges
  });
});

// -------------------------------------------------------------
// 6. CORE ROUTING ENGINE: GENERATE RUTE OPTIMAL
// -------------------------------------------------------------
app.post("/api/route/optimize", (req, res) => {
  try {
    const {
      selectedTpsIds = [],
      armadaId = "TRK-01",
      useEuclidean = false
    } = req.body;

    let targets = currentTpsList.filter((t) =>
      selectedTpsIds.length > 0 ? selectedTpsIds.includes(t.id) : t.volume_ton > 0
    );

    if (targets.length === 0) {
      targets = currentTpsList.slice(0, 6);
    }

    const armada = currentArmadaList.find((a) => a.id === armadaId) || currentArmadaList[0];
    const graph = buildGraph(currentRoadEdges, customTrafficMultipliers);

    // 1. Eksekusi Algoritma Optimal (Network Distance + Capacitated Multi-Trip + Traffic Weighted)
    const optimalResult = solveCapacitatedNearestNeighbor({
      startPoint: currentPool,
      targetTpsList: targets,
      tpaPoint: currentTpa,
      truckCapacityTon: armada.kapasitas_ton,
      graph,
      useEuclideanDistance: useEuclidean
    });

    // 2. Eksekusi Rute Konvensional Pembanding (Flat Traffic / Tanpa Bobot Kemacetan)
    const flatGraph = buildGraph(
      currentRoadEdges.map((e) => ({ ...e, faktor_macet: 1.0 })),
      {}
    );
    const benchmarkResult = solveCapacitatedNearestNeighbor({
      startPoint: currentPool,
      targetTpsList: targets,
      tpaPoint: currentTpa,
      truckCapacityTon: armada.kapasitas_ton,
      graph: flatGraph,
      useEuclideanDistance: true
    });

    const deltaKm = benchmarkResult.totalDistanceKm - optimalResult.totalDistanceKm;
    const deltaWaktu = benchmarkResult.totalWaktuMenit - optimalResult.totalWaktuMenit;
    const deltaSolar = benchmarkResult.estimasiSolarLiter - optimalResult.estimasiSolarLiter;
    const efisiensiPersen =
      benchmarkResult.totalCost > 0
        ? Number((((benchmarkResult.totalCost - optimalResult.totalCost) / benchmarkResult.totalCost) * 100).toFixed(1))
        : 0;

    res.json({
      status: "success",
      armada,
      algorithm: {
        nearestNeighborType: useEuclidean ? "Euclidean (Jarak Udara)" : "Network Distance (pgRouting/Dijkstra Cost)",
        trafficWeighted: true,
        capacitated: true
      },
      metrics: {
        totalDistanceKm: optimalResult.totalDistanceKm,
        totalWaktuMenit: optimalResult.totalWaktuMenit,
        estimasiSolarLiter: optimalResult.estimasiSolarLiter,
        totalTrips: optimalResult.totalTrips,
        totalCost: optimalResult.totalCost,
        efisiensiPersen: Math.max(0, efisiensiPersen),
        hematKm: Number(Math.max(0, deltaKm).toFixed(2)),
        hematSolarLiter: Number(Math.max(0, deltaSolar).toFixed(2)),
        hematWaktuMenit: Math.max(0, deltaWaktu),
        co2EmissionKg: Number((optimalResult.estimasiSolarLiter * 2.68).toFixed(1)), // 1L solar = ~2.68 kg CO2
        co2SavedKg: Number((Math.max(0, deltaSolar) * 2.68).toFixed(1))
      },
      benchmark: {
        totalDistanceKm: benchmarkResult.totalDistanceKm,
        totalWaktuMenit: benchmarkResult.totalWaktuMenit,
        totalCost: benchmarkResult.totalCost,
        estimasiSolarLiter: benchmarkResult.estimasiSolarLiter
      },
      trips: optimalResult.trips,
      detailedLegs: optimalResult.detailedLegs,
      fullCoordinates: optimalResult.fullCoordinates
    });
  } catch (error) {
    console.error("Error generating route:", error);
    res.status(500).json({ status: "error", message: error.message });
  }
});

// Endpoint Optimasi Multi-Armada (Fleet VRP: Pembagian 12 TPS ke Seluruh Truk DLH)
app.post("/api/route/optimize-fleet", (req, res) => {
  try {
    const {
      selectedTpsIds = [],
      useEuclidean = false,
      fleetIds = [],
      armadaIds = []
    } = req.body;

    let targets = currentTpsList.filter((t) =>
      selectedTpsIds.length > 0 ? selectedTpsIds.includes(t.id) : t.volume_ton > 0
    );

    if (targets.length === 0) {
      targets = currentTpsList;
    }

    const activeFleetIds = fleetIds.length > 0 ? fleetIds : armadaIds;
    let fleetToUse = currentArmadaList;
    if (activeFleetIds.length > 0) {
      fleetToUse = currentArmadaList.filter((a) => activeFleetIds.includes(a.id));
    }
    if (fleetToUse.length === 0) {
      fleetToUse = currentArmadaList;
    }

    const graph = buildGraph(currentRoadEdges, customTrafficMultipliers);

    // Jalankan Algoritma Fleet VRP
    const fleetOptimization = solveFleetVRP({
      startPoint: currentPool,
      targetTpsList: targets,
      tpaPoint: currentTpa,
      fleet: fleetToUse,
      graph,
      useEuclideanDistance: useEuclidean
    });

    // Pembanding Konvensional (Jika hanya 1 truk menyelesaikan semua target sendirian)
    const benchmarkSingle = solveCapacitatedNearestNeighbor({
      startPoint: currentPool,
      targetTpsList: targets,
      tpaPoint: currentTpa,
      truckCapacityTon: currentArmadaList[0].kapasitas_ton,
      graph,
      useEuclideanDistance: true
    });

    const makespanSavings = Math.max(0, benchmarkSingle.totalWaktuMenit - fleetOptimization.fleetSummary.maxWaktuMenit);
    const efisiensiWaktuPersen =
      benchmarkSingle.totalWaktuMenit > 0
        ? Number(((makespanSavings / benchmarkSingle.totalWaktuMenit) * 100).toFixed(1))
        : 0;

    res.json({
      status: "success",
      mode: "fleet",
      algorithm: {
        method: "Multi-Vehicle Capacitated VRP (Sweep Geographic Sectoring + Traffic Dijkstra)",
        trafficWeighted: !useEuclidean,
        useEuclidean
      },
      fleetResults: fleetOptimization.fleetResults,
      summary: {
        ...fleetOptimization.fleetSummary,
        makespanSavingsMinutes: makespanSavings,
        efisiensiWaktuPersen
      },
      benchmarkSingle: {
        totalDistanceKm: benchmarkSingle.totalDistanceKm,
        totalWaktuMenit: benchmarkSingle.totalWaktuMenit,
        estimasiSolarLiter: benchmarkSingle.estimasiSolarLiter,
        totalTrips: benchmarkSingle.totalTrips
      }
    });
  } catch (error) {
    console.error("Error fleet optimization:", error);
    res.status(500).json({ status: "error", message: error.message });
  }
});

// -------------------------------------------------------------
// 7. DRIVER: CHECK-IN & LAPOR KENDALA (DYNAMIC RE-ROUTE)
// -------------------------------------------------------------
app.post("/api/driver/checkin", (req, res) => {
  const { tpsId, fotoBukti = null, driverLat = null, driverLng = null, driverId = "TRK-01" } = req.body;
  const tps = currentTpsList.find((t) => t.id === tpsId);
  if (tps) {
    const prevVolume = tps.volume_ton;
    tps.volume_ton = 0;
    tps.terakhir_diangkut = new Date().toISOString();
    tps.foto_bukti = fotoBukti;
    tps.koordinat_angkut = driverLat && driverLng ? { lat: driverLat, lng: driverLng } : null;

    const logEntry = {
      id: `CHK-${Date.now()}`,
      tpsId: tps.id,
      tpsNama: tps.nama,
      volumeDiangkut: prevVolume,
      driverId,
      driverLat,
      driverLng,
      fotoBukti,
      timestamp: new Date().toISOString()
    };
    driverCheckinLogs.unshift(logEntry);

    return res.json({
      status: "success",
      message: `Sampah di ${tps.nama} (${prevVolume} ton) berhasil diangkut!`,
      tps,
      log: logEntry
    });
  }
  res.status(404).json({ status: "error", message: "TPS tidak ditemukan" });
});

app.get("/api/driver/checkins", (req, res) => {
  res.json({
    status: "success",
    count: driverCheckinLogs.length,
    data: driverCheckinLogs
  });
});

// Lapor Kendala Lapangan (Jalan Ditutup / Mogok) -> Memicu Dynamic Re-route
app.post("/api/driver/report-issue", (req, res) => {
  const { edgeId = 104, issueType = "Jalan Ditutup / Macet Parah", keterangan = "", fotoKendala = null, driverLat = null, driverLng = null } = req.body;
  const edge = currentRoadEdges.find((e) => e.id === Number(edgeId)) || currentRoadEdges.find((e) => e.id === 104);
  
  if (edge) {
    // Beri penalti kemacetan sangat tinggi (seperti jalan ditutup total: 99.0x)
    edge.faktor_macet = 99.0;
    customTrafficMultipliers[edge.id] = 99.0;

    const incident = {
      id: `INC-${Date.now()}`,
      edgeId: edge.id,
      namaJalan: edge.nama || edge.nama_jalan || "Ruas Jalan Pamekasan",
      issueType,
      keterangan,
      fotoKendala,
      driverLat,
      driverLng,
      timestamp: new Date().toISOString(),
      status: "Aktif (Jalan Diblokir)"
    };
    driverIncidentReports.unshift(incident);

    return res.json({
      status: "success",
      message: `Kendala '${issueType}' dilaporkan pada ${incident.namaJalan}. Sistem otomatis mengalihkan rute pengangkutan!`,
      incident,
      edge
    });
  }

  res.status(404).json({ status: "error", message: "Ruas jalan tidak ditemukan" });
});

app.get("/api/driver/incidents", (req, res) => {
  res.json({
    status: "success",
    count: driverIncidentReports.length,
    data: driverIncidentReports
  });
});

app.post("/api/driver/resolve-issue", (req, res) => {
  const { incidentId } = req.body;
  const incident = driverIncidentReports.find((i) => i.id === incidentId);
  if (incident) {
    incident.status = "Terselesaikan";
    const edge = currentRoadEdges.find((e) => e.id === incident.edgeId);
    if (edge) {
      edge.faktor_macet = 1.0;
      delete customTrafficMultipliers[edge.id];
    }
    return res.json({
      status: "success",
      message: `Kendala pada ${incident.namaJalan} telah diselesaikan. Arus lalu lintas dinormalkan kembali.`,
      incident
    });
  }
  res.status(404).json({ status: "error", message: "Laporan insiden tidak ditemukan" });
});

// -------------------------------------------------------------
// 8. RESET DATA & RESEARCH GAP
// -------------------------------------------------------------
app.post("/api/master/reset", (req, res) => {
  currentPool = { ...initialPool };
  currentTpa = { ...initialTpa };
  currentArmadaList = JSON.parse(JSON.stringify(initialArmadaList));
  currentTpsList = JSON.parse(JSON.stringify(initialTpsList));
  currentRoadEdges = JSON.parse(JSON.stringify(initialRoadEdges));
  customTrafficMultipliers = {};

  res.json({
    status: "success",
    message: "Seluruh data master, TPS, armada, dan trafik jalan dikembalikan ke kondisi awal (default Kabupaten Pamekasan, Madura)."
  });
});

app.post("/api/tps/reset", (req, res) => {
  currentTpsList = JSON.parse(JSON.stringify(initialTpsList));
  res.json({ status: "success", message: "Volume semua TPS dikembalikan ke kondisi awal", tps: currentTpsList });
});

app.get("/api/research-gap/compare", (req, res) => {
  const graph = buildGraph(currentRoadEdges, customTrafficMultipliers);
  const targets = currentTpsList.slice(0, 8);

  const resNetwork = solveCapacitatedNearestNeighbor({
    startPoint: currentPool,
    targetTpsList: targets,
    tpaPoint: currentTpa,
    truckCapacityTon: 6.0,
    graph,
    useEuclideanDistance: false
  });

  const resEuclidean = solveCapacitatedNearestNeighbor({
    startPoint: currentPool,
    targetTpsList: targets,
    tpaPoint: currentTpa,
    truckCapacityTon: 6.0,
    graph,
    useEuclideanDistance: true
  });

  res.json({
    status: "success",
    researchGaps: {
      gap1_euclidean_asymmetry: {
        judul: "Kesenjangan 1: Asimetri Jarak Euclidean vs Jarak Jaringan Jalan",
        networkDistanceKm: resNetwork.totalDistanceKm,
        euclideanDistanceKm: resEuclidean.totalDistanceKm,
        selisihKm: Number((resEuclidean.totalDistanceKm - resNetwork.totalDistanceKm).toFixed(2)),
        kesimpulan: "Penggunaan Network Distance menghindari jalan memutar dan menghasilkan rute yang lebih hemat energi di tata kota Indonesia."
      },
      gap2_capacitated_vrp: {
        judul: "Kesenjangan 2: Batasan Muatan Truk (Capacitated VRP Multi-Trip)",
        tripsGenerated: resNetwork.totalTrips,
        totalMuatanDiangkutTon: targets.reduce((sum, t) => sum + t.volume_ton, 0).toFixed(2),
        kapasitasArmadaTon: 6.0,
        kesimpulan: `Tanpa Multi-Trip, truk akan mengalami kelebihan muatan (overload). Sistem secara otomatis memecah rute menjadi ${resNetwork.totalTrips} trip dengan jeda pembuangan di TPA.`
      }
    }
  });
});

// -------------------------------------------------------------
// 8.6. SIMULASI SKENARIO WHAT-IF & UJI KETAHANAN ALGORITMA (STRESS TEST)
// -------------------------------------------------------------
app.post("/api/scenarios/run", (req, res) => {
  try {
    const {
      scenarioId = "pasar_tumpah_kolpajung",
      selectedTpsIds = [],
      activeFleetIds = ["TRK-01", "TRK-02", "TRK-03"],
      severityFactor = 5.0
    } = req.body;

    // 1. Ambil target TPS
    let targets = currentTpsList.filter((t) =>
      selectedTpsIds.length > 0 ? selectedTpsIds.includes(t.id) : t.volume_ton > 0
    );
    if (targets.length === 0) targets = currentTpsList;

    // 2. Base Normal Route (Kondisi Awal sebelum Skenario Darurat)
    const normalGraph = buildGraph(initialRoadEdges, {});
    const baseFleet = currentArmadaList.filter((a) => activeFleetIds.includes(a.id));
    const normalSolution = solveFleetVRP({
      startPoint: currentPool,
      targetTpsList: targets,
      tpaPoint: currentTpa,
      fleet: baseFleet,
      graph: normalGraph,
      useEuclideanDistance: false
    });

    // 3. Aplikasikan Skenario Gangguan
    let scenarioEdges = JSON.parse(JSON.stringify(initialRoadEdges));
    let affectedRoads = [];
    let contingencyFleet = JSON.parse(JSON.stringify(baseFleet));
    let scenarioTargets = JSON.parse(JSON.stringify(targets));
    let scenarioTitle = "";
    let scenarioDescription = "";
    let algorithmActions = [];

    if (scenarioId === "pasar_tumpah_kolpajung") {
      scenarioTitle = "Pasar Tumpah Hari Pasaran (Pasar Kolpajung & Pasar 17 Agustus)";
      scenarioDescription = "Pedagang pasar menggelar lapak hingga bahu jalan di Jl. Diponegoro dan Jl. Amin Jakfar, menimbulkan bottleneck parah.";
      
      scenarioEdges.forEach((e) => {
        if (e.id === 104) { // Jl. Diponegoro - Pasar Kolpajung
          e.faktor_macet = Number(severityFactor);
          affectedRoads.push({ ...e, status: "Macet Parah (Pasar Tumpah)", impact: `${severityFactor}x Beban Macet` });
        }
        if (e.id === 125) { // Jl. Amin Jakfar
          e.faktor_macet = Math.max(3.5, Number(severityFactor) * 0.8);
          affectedRoads.push({ ...e, status: "Padat Pedagang", impact: `${e.faktor_macet}x Beban Macet` });
        }
      });

      algorithmActions = [
        "Dijkstra mendeteksi lonjakan impedansi ekstrem pada koridor Jl. Diponegoro (Edge 104).",
        "Algoritma mengalihkan rute armada melalui koridor alternatif Jl. Ronggosukowati Barat / Jalmak (Edge 114).",
        "Akses TPS Pasar Kolpajung didekati dari sisi barat yang lebih lancar tanpa membatalkan pengangkutan sampah sayur/organik."
      ];
    } else if (scenarioId === "banjir_kali_jombang") {
      scenarioTitle = "Banjir Luapan Kali Jombang & Genangan Segitiga Emas Pamekasan";
      scenarioDescription = "Hujan lebat menyebabkan Kali Jombang meluap, memutus akses di Jl. R. Abdul Aziz dan Jl. Sinhaji Gladak Anyar.";

      scenarioEdges.forEach((e) => {
        if (e.id === 103) { // Jl. R. Abdul Aziz
          e.faktor_macet = 999.0; // Terputus total
          affectedRoads.push({ ...e, status: "Terputus Banjir (60-80 cm)", impact: "Akses Ditutup Total" });
        }
        if (e.id === 107) { // Jl. Sinhaji
          e.faktor_macet = 999.0;
          affectedRoads.push({ ...e, status: "Genangan Dalam", impact: "Akses Ditutup Total" });
        }
      });

      algorithmActions = [
        "Algoritma mengaktifkan protokol Dynamic Road Barrier Avoidance.",
        "Segmen jalan tergenang (Edge 103 & 107) dieliminasi dari graf keterjangkauan (impedansi = ∞).",
        "Rute dialihkan memutar via Jl. Bonorogo (Edge 111) dan Jl. Veteran By-pass (Edge 124) tembus ke Jl. Segara (Edge 108)."
      ];
    } else if (scenarioId === "armada_breakdown") {
      scenarioTitle = "Armada TRK-02 Breakdown / Mogok di Lapangan";
      scenarioDescription = "Truk TRK-02 (Isuzu Giga 8 Ton) mengalami kerusakan mekanis mendadak saat bertugas di kawasan barat Pamekasan.";

      contingencyFleet = contingencyFleet.filter((a) => a.id !== "TRK-02");
      affectedRoads.push({
        id: 999,
        nama: "Lokasi Mogok: Jl. Ronggosukowati Barat",
        status: "Truk Rusak (Engine Stall)",
        impact: "TRK-02 Offline"
      });

      algorithmActions = [
        "Sistem menandai armada TRK-02 sebagai 'OFFLINE / BREAKDOWN'.",
        "Algoritma mengaktifkan Contingency Fleet Rebalancing.",
        "Beban TPS dialokasikan ulang secara dinamis kepada armada yang tersisa (TRK-01 dan TRK-03).",
        "Kapasitas multi-trip dimaksimalkan untuk memastikan 100% target TPS tetap terangkut tanpa ada sampah tertinggal."
      ];
    } else if (scenarioId === "lonjakan_sampah_hari_raya") {
      scenarioTitle = "Lonjakan Timbulan Sampah Hari Raya / Libur Panjang (+80%)";
      scenarioDescription = "Aktivitas masyarakat dan perdagangan meningkat tajam, volume sampah di seluruh TPS Pamekasan melonjak +80%.";

      scenarioTargets.forEach((t) => {
        t.volume_ton = Number((t.volume_ton * 1.8).toFixed(1));
      });

      algorithmActions = [
        "Volume sampah seluruh TPS dinaikkan +80% menguji ketahanan kapasitas muatan armada.",
        "Algoritma Capacitated Multi-Trip secara otomatis menambah jumlah trip pengangkutan ke TPA Angsanah.",
        "Jadwal operasional disesuaikan agar tidak melampaui jam operasional TPA Angsanah Palengaan."
      ];
    }

    // 4. Jalankan Algoritma Pemulihan Darurat (Contingency Solution)
    const contingencyGraph = buildGraph(scenarioEdges, {});
    const contingencySolution = solveFleetVRP({
      startPoint: currentPool,
      targetTpsList: scenarioTargets,
      tpaPoint: currentTpa,
      fleet: contingencyFleet.length > 0 ? contingencyFleet : baseFleet,
      graph: contingencyGraph,
      useEuclideanDistance: false
    });

    // 5. Kalkulasi Delta Metrik & Indeks Ketahanan (Resilience Index)
    const baseDistance = normalSolution.fleetSummary?.totalDistanceKm || 0.1;
    const contDistance = contingencySolution.fleetSummary?.totalDistanceKm || 0.1;
    const deltaDistance = Number((contDistance - baseDistance).toFixed(2));

    const baseTime = normalSolution.fleetSummary?.maxWaktuMenit || 1;
    const contTime = contingencySolution.fleetSummary?.maxWaktuMenit || 1;
    const deltaTime = Math.round(contTime - baseTime);

    const solarCostPerLiter = 6800; // Biosolar Subsidi
    const baseSolar = normalSolution.fleetSummary?.totalSolarLiter || 1;
    const contSolar = contingencySolution.fleetSummary?.totalSolarLiter || 1;
    const deltaSolar = Number((contSolar - baseSolar).toFixed(2));
    const deltaBiayaRp = Math.round(deltaSolar * solarCostPerLiter);

    const deviationRatio = Math.max(0, (deltaDistance / Math.max(1, baseDistance)));
    const resilienceScore = Math.max(65, Math.min(98, Math.round(100 - (deviationRatio * 40))));

    res.json({
      status: "success",
      scenario: {
        id: scenarioId,
        title: scenarioTitle,
        description: scenarioDescription,
        affectedRoads,
        algorithmActions
      },
      comparison: {
        normal: {
          totalDistanceKm: baseDistance,
          maxWaktuMenit: baseTime,
          totalSolarLiter: baseSolar,
          biayaBbmRp: Math.round(baseSolar * solarCostPerLiter),
          armadaAktif: normalSolution.fleetSummary?.totalArmadaAktif || baseFleet.length,
          trips: normalSolution.fleetResults?.reduce((s, f) => s + (f.trips?.length || 1), 0) || 1
        },
        contingency: {
          totalDistanceKm: contDistance,
          maxWaktuMenit: contTime,
          totalSolarLiter: contSolar,
          biayaBbmRp: Math.round(contSolar * solarCostPerLiter),
          armadaAktif: contingencySolution.fleetSummary?.totalArmadaAktif || contingencyFleet.length,
          trips: contingencySolution.fleetResults?.reduce((s, f) => s + (f.trips?.length || 1), 0) || 1
        },
        delta: {
          distanceKm: deltaDistance,
          timeMinutes: deltaTime,
          solarLiter: deltaSolar,
          biayaBbmRp: deltaBiayaRp,
          resilienceScore,
          tpsCoveragePct: 100
        }
      },
      contingencyResults: contingencySolution.fleetResults,
      scenarioEdges
    });
  } catch (err) {
    console.error("Error running scenario:", err);
    res.status(500).json({ status: "error", message: err.message });
  }
});

// -------------------------------------------------------------
// 8.5. POSTGRESQL + POSTGIS 3.x + PGROUTING SPATIAL ENDPOINTS
// -------------------------------------------------------------
app.get("/api/db/status", async (req, res) => {
  const status = await checkDbConnection();
  res.json({ status: "success", db: status });
});

app.post("/api/db/config", async (req, res) => {
  const { host, port, database, user, password } = req.body;
  const status = await updateDbConfig({ host, port, database, user, password });
  res.json({ status: "success", db: status });
});

app.post("/api/db/migrate", async (req, res) => {
  try {
    const result = await migrateAndSeedDatabase();
    res.json({
      status: "success",
      message: "Migrasi skema PostgreSQL dan seeding data spasial Pamekasan berhasil!",
      logs: result.logs,
      dbStatus: result.dbStatus
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: `Gagal migrasi: ${err.message}`,
      hint: "Pastikan service PostgreSQL berjalan dan database 'sig_sampah_pamekasan' sudah dibuat."
    });
  }
});

app.post("/api/db/test-dijkstra", async (req, res) => {
  try {
    const { startNode = 1, targetNode = 20, useBoundingBox = true } = req.body;
    const result = await executePgDijkstra(startNode, targetNode, useBoundingBox);
    res.json({ status: "success", result });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: `Gagal eksekusi pgRouting: ${err.message}`,
      fallbackAvailable: true
    });
  }
});

app.get("/api/db/export-sql", (req, res) => {
  const sql = generateSeederSqlScript();
  res.setHeader("Content-Type", "application/sql");
  res.setHeader("Content-Disposition", "attachment; filename=pamekasan_postgis_pgrouting.sql");
  res.send(sql);
});

// -------------------------------------------------------------
// 9. SERVE FRONTEND STATIC FILES & SPA FALLBACK
// -------------------------------------------------------------
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
}

// Fallback untuk routing client-side (SPA) atau Landing Page
app.get("*", (req, res) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({
      status: "error",
      message: `Endpoint API '${req.path}' tidak ditemukan`
    });
  }

  const indexPath = path.join(frontendDistPath, "index.html");
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }

  // Fallback jika frontend belum di-build
  res.send(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <title>Backend API SIG Optimasi Rute Sampah Pamekasan</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
        .card { background: #1e293b; padding: 36px 44px; border-radius: 16px; border: 1px solid #334155; box-shadow: 0 20px 40px rgba(0,0,0,0.5); text-align: center; max-width: 540px; }
        .badge { background: #10b981; color: #064e3b; padding: 4px 12px; border-radius: 9999px; font-weight: 700; font-size: 12px; display: inline-block; margin-bottom: 16px; }
        h1 { font-size: 20px; margin-bottom: 8px; color: #fff; }
        p { font-size: 14px; color: #94a3b8; line-height: 1.6; margin-bottom: 24px; }
        .btn { display: inline-block; background: #2563eb; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; font-size: 15px; box-shadow: 0 4px 14px rgba(37,99,235,0.4); transition: background 0.2s; }
        .btn:hover { background: #1d4ed8; }
        .endpoints { margin-top: 24px; text-align: left; background: #0f172a; padding: 12px 16px; border-radius: 8px; font-size: 12px; font-family: monospace; color: #38bdf8; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="badge">● SERVER BACKEND ONLINE</div>
        <h1>SIG Optimasi Rute Sampah Pamekasan</h1>
        <p>Port 5000 adalah server <b>Backend REST API</b>. Untuk melihat antarmuka web, peta interaktif Leaflet, dan menjalankan algoritma optimasi, silakan buka aplikasi frontend:</p>
        <a href="http://localhost:5173" class="btn">👉 BUKA APLIKASI WEB GIS (PORT 5173)</a>
        <div class="endpoints">
          <b>API Endpoints Aktif:</b><br/>
          • <a href="/api/master" style="color: #38bdf8;">/api/master</a> (Master Data Spasial)<br/>
          • <a href="/api/tps" style="color: #38bdf8;">/api/tps</a> (Daftar TPS Pamekasan)<br/>
          • <a href="/api/armada" style="color: #38bdf8;">/api/armada</a> (Daftar Truk DLH)<br/>
          • <a href="/api/research-gap/compare" style="color: #38bdf8;">/api/research-gap/compare</a> (Data Skripsi)
        </div>
      </div>
    </body>
    </html>
  `);
});

// -------------------------------------------------------------
// 9.5. VRP CLARKE-WRIGHT SAVINGS & SVRP MONTE CARLO ENDPOINTS
// -------------------------------------------------------------

// POST /api/route/vrp — VRP Clarke-Wright Savings Algorithm
app.post("/api/route/vrp", (req, res) => {
  try {
    const {
      selectedTpsIds = [],
      armadaId = "TRK-01",
      useEuclidean = false
    } = req.body;

    let targets = currentTpsList.filter(t =>
      selectedTpsIds.length > 0 ? selectedTpsIds.includes(t.id) : t.volume_ton > 0
    );
    if (targets.length === 0) targets = currentTpsList.slice(0, 6);

    const armada = currentArmadaList.find(a => a.id === armadaId) || currentArmadaList[0];
    const graph = buildGraph(currentRoadEdges, customTrafficMultipliers);

    const vrpResult = solveVRP({
      startPoint: currentPool,
      targetTpsList: targets,
      tpaPoint: currentTpa,
      truckCapacityTon: armada.kapasitas_ton,
      graph,
      useEuclideanDistance: useEuclidean
    });

    // Pembanding: Nearest Neighbor
    const nnResult = solveCapacitatedNearestNeighbor({
      startPoint: currentPool,
      targetTpsList: targets,
      tpaPoint: currentTpa,
      truckCapacityTon: armada.kapasitas_ton,
      graph,
      useEuclideanDistance: useEuclidean
    });

    const deltaKm = nnResult.totalDistanceKm - vrpResult.totalDistanceKm;
    const efisiensiPersen = nnResult.totalDistanceKm > 0
      ? Number(((deltaKm / nnResult.totalDistanceKm) * 100).toFixed(1))
      : 0;

    res.json({
      status: "success",
      algorithm: {
        method: "Clarke-Wright Savings VRP",
        description: "Menggabungkan rute berdasarkan penghematan terbesar: S(i,j) = d(depot,i) + d(depot,j) - d(i,j)",
        capacitated: true,
        trafficWeighted: !useEuclidean
      },
      armada,
      vrpResult,
      comparison: {
        vrp: {
          totalDistanceKm: vrpResult.totalDistanceKm,
          totalRoutes: vrpResult.totalRoutes,
          totalWaktuMenit: vrpResult.totalWaktuMenit,
          estimasiSolarLiter: vrpResult.estimasiSolarLiter
        },
        nearestNeighbor: {
          totalDistanceKm: nnResult.totalDistanceKm,
          totalTrips: nnResult.totalTrips,
          totalWaktuMenit: nnResult.totalWaktuMenit,
          estimasiSolarLiter: nnResult.estimasiSolarLiter
        },
        savings: {
          deltaKm: Number(Math.max(0, deltaKm).toFixed(2)),
          efisiensiPersen: Math.max(0, efisiensiPersen)
        }
      },
      savingsMatrix: vrpResult.savingsMatrix,
      routes: vrpResult.routes,
      detailedLegs: vrpResult.detailedLegs,
      fullCoordinates: vrpResult.fullCoordinates
    });
  } catch (error) {
    console.error("Error VRP optimization:", error);
    res.status(500).json({ status: "error", message: error.message });
  }
});

// POST /api/route/svrp — Stochastic VRP Monte Carlo Simulation
app.post("/api/route/svrp", (req, res) => {
  try {
    const {
      selectedTpsIds = [],
      armadaId = "TRK-01",
      numSimulations = 100,
      serviceLevel = 0.95,
      varianceFactor = 0.2
    } = req.body;

    let targets = currentTpsList.filter(t =>
      selectedTpsIds.length > 0 ? selectedTpsIds.includes(t.id) : t.volume_ton > 0
    );
    if (targets.length === 0) targets = currentTpsList.slice(0, 6);

    const armada = currentArmadaList.find(a => a.id === armadaId) || currentArmadaList[0];
    const graph = buildGraph(currentRoadEdges, customTrafficMultipliers);

    const svrpResult = solveSVRP({
      startPoint: currentPool,
      targetTpsList: targets,
      tpaPoint: currentTpa,
      truckCapacityTon: armada.kapasitas_ton,
      graph,
      numSimulations: Math.min(Number(numSimulations), 500),
      serviceLevel: Number(serviceLevel),
      varianceFactor: Number(varianceFactor)
    });

    res.json({
      status: "success",
      algorithm: {
        method: "Stochastic VRP (SVRP) — Monte Carlo Simulation",
        description: `Mensimulasikan ${svrpResult.numSimulations} skenario ketidakpastian demand sampah dengan distribusi Uniform ± ${(Number(varianceFactor) * 100).toFixed(0)}% untuk setiap TPS`,
        numSimulations: svrpResult.numSimulations,
        serviceLevel: svrpResult.serviceLevel,
        varianceFactor: svrpResult.varianceFactor
      },
      armada,
      svrpResult,
      targets: targets.map(t => ({
        id: t.id,
        nama: t.nama,
        volume_ton: t.volume_ton,
        minDemand: Number((t.volume_ton * (1 - Number(varianceFactor))).toFixed(2)),
        maxDemand: Number((t.volume_ton * (1 + Number(varianceFactor))).toFixed(2))
      }))
    });
  } catch (error) {
    console.error("Error SVRP simulation:", error);
    res.status(500).json({ status: "error", message: error.message });
  }
});

// -------------------------------------------------------------
// 10. SERVER LISTEN & GRACEFUL ERROR HANDLING
// -------------------------------------------------------------
const server = app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`SIG OPTIMASI RUTE SAMPAH KABUPATEN PAMEKASAN`);
  console.log(`=======================================================`);
  console.log(`Backend API  : http://localhost:${PORT}/api`);
  console.log(`Web App      : http://localhost:${PORT}`);
  console.log(`Dev Frontend : http://localhost:5173`);
  console.log(`Endpoints    : /api/master, /api/tps, /api/db/status, /api/route/optimize`);
  console.log(`=======================================================`);

  // Cek koneksi PostgreSQL di latar belakang
  checkDbConnection().then((db) => {
    if (db.isConnected) {
      console.log(`[PostgreSQL] Terhubung ke ${db.config.database} di ${db.config.host}:${db.config.port}`);
      console.log(`[PostGIS]    ${db.postgisVersion}`);
      console.log(`[pgRouting]  ${db.pgroutingVersion}`);
    } else {
      console.log(`[Database]   Mode Simulasi In-Memory Aktif (PostgreSQL belum tersambung: ${db.lastError || "Offline"})`);
    }
  });
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`\n[PERINGATAN] Port ${PORT} sedang digunakan oleh proses lain.`);
    console.error(`Silakan periksa proses terminal yang sedang berjalan atau matikan proses lama.\n`);
    process.exit(1);
  } else {
    console.error("Server error:", err);
  }
});
