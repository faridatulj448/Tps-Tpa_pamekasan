// =====================================================================
// UTILITAS EKSPOR DATA GEOSPASIAL & LAPORAN AKADEMIK
// Format GeoJSON (RFC 7946 untuk QGIS/ArcGIS) & CSV (Microsoft Excel)
// =====================================================================

export function generateRouteGeoJSON({ masterData, optimizedRoute, fleetOptimizedRoute, allocationMode }) {
  const features = [];

  // 1. Point Pool Depo
  if (masterData?.pool) {
    features.push({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [masterData.pool.lng, masterData.pool.lat]
      },
      properties: {
        id: masterData.pool.id,
        nama: masterData.pool.nama,
        alamat: masterData.pool.alamat,
        tipe: "POOL_DEPO",
        keterangan: "Kantor DLH Kab. Pamekasan (Titik Awal & Akhir Armada)"
      }
    });
  }

  // 2. Point TPA Angsanah Palengaan
  if (masterData?.tpa) {
    features.push({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [masterData.tpa.lng, masterData.tpa.lat]
      },
      properties: {
        id: masterData.tpa.id,
        nama: masterData.tpa.nama,
        alamat: masterData.tpa.alamat,
        tipe: "TPA_AKHIR",
        kapasitas_ton: masterData.tpa.kapasitas_max_ton,
        jam_operasional: masterData.tpa.jam_operasional
      }
    });
  }

  // 3. Points TPS Pamekasan
  if (masterData?.tps) {
    masterData.tps.forEach((tps) => {
      features.push({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [tps.lng, tps.lat]
        },
        properties: {
          id: tps.id,
          nama: tps.nama,
          alamat: tps.alamat,
          volume_ton: tps.volume_ton,
          kapasitas_max_ton: tps.kapasitas_max_ton,
          prioritas: tps.prioritas,
          jenis_sampah: tps.jenis_sampah,
          tipe: "TPS"
        }
      });
    });
  }

  // 4. Lines of Routes (Polylines Jaringan Jalan)
  if (allocationMode === "fleet" && fleetOptimizedRoute) {
    fleetOptimizedRoute.fleetResults?.forEach((fRes) => {
      fRes.detailedLegs?.forEach((leg, idx) => {
        features.push({
          type: "Feature",
          geometry: {
            type: "LineString",
            // GeoJSON format is [longitude, latitude]
            coordinates: leg.coordinates.map((c) => [c[1], c[0]])
          },
          properties: {
            mode: "MULTI_FLEET",
            armada_id: fRes.armada.id,
            plat_nomor: fRes.armada.plat_nomor,
            model: fRes.armada.model,
            driver: fRes.armada.driver,
            warna_garis: fRes.color,
            trip_ke: leg.trip_ke,
            leg_ke: idx + 1,
            dari: leg.dari,
            ke: leg.ke,
            panjang_km: leg.panjang_km,
            cost_dijkstra: leg.cost
          }
        });
      });
    });
  } else if (optimizedRoute && optimizedRoute.detailedLegs) {
    optimizedRoute.detailedLegs.forEach((leg, idx) => {
      features.push({
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: leg.coordinates.map((c) => [c[1], c[0]])
        },
        properties: {
          mode: "SINGLE_VEHICLE",
          trip_ke: leg.trip_ke,
          leg_ke: idx + 1,
          dari: leg.dari,
          ke: leg.ke,
          panjang_km: leg.panjang_km,
          cost_dijkstra: leg.cost
        }
      });
    });
  }

  return {
    type: "FeatureCollection",
    name: "Rute_Optimasi_Sampah_Pamekasan",
    crs: {
      type: "name",
      properties: { name: "urn:ogc:def:crs:OGC:1.3:CRS84" }
    },
    features
  };
}

export function downloadGeoJSON(data, filename = "rute_sig_sampah_pamekasan.geojson") {
  const geojson = generateRouteGeoJSON(data);
  const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: "application/geo+json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadCSV(data, filename = "rekap_operasional_sampah_pamekasan.csv") {
  const { masterData, optimizedRoute, fleetOptimizedRoute, allocationMode } = data;
  let csv = "\uFEFF"; // UTF-8 BOM untuk Microsoft Excel

  csv += "LAPORAN REKAPITULASI RUTE PENGANGKUTAN SAMPAH KABUPATEN PAMEKASAN\n";
  csv += `Dinas Lingkungan Hidup (DLH) Kabupaten Pamekasan\n`;
  csv += `Waktu Ekspor,${new Date().toLocaleString("id-ID")}\n`;
  csv += `Wilayah Studi,Kawasan Perkotaan Pamekasan menuju TPA Angsanah Palengaan\n\n`;

  csv += "=== 1. REKAPITULASI KINERJA SISTEM ===\n";
  if (allocationMode === "fleet" && fleetOptimizedRoute) {
    const s = fleetOptimizedRoute.summary;
    csv += `Metode Alokasi,Multi-Armada Paralel (Fleet VRP)\n`;
    csv += `Total Armada DLH Bertugas,${s.totalArmadaAktif} Truk\n`;
    csv += `Total TPS Dilayani,${s.totalTpsDilayani} TPS\n`;
    csv += `Total Muatan Sampah,${s.totalMuatanTon} Ton\n`;
    csv += `Total Jarak Tempuh Seluruh Armada,${s.totalDistanceKm} km\n`;
    csv += `Makespan Waktu Selesai (Paralel),${s.maxWaktuMenit} menit (~${(s.maxWaktuMenit / 60).toFixed(1)} jam)\n`;
    csv += `Efisiensi Penghematan Waktu,Hemat ${s.makespanSavingsMinutes} menit (${s.efisiensiWaktuPersen}% lebih cepat)\n`;
    csv += `Total Estimasi Solar,${s.totalSolarLiter} Liter\n`;
    csv += `Estimasi Emisi Karbon,${s.co2EmissionKg} kg CO2\n\n`;

    csv += "=== 2. RINCIAN DISTRIBUSI ARMADA TRUK ===\n";
    csv += "ID Truk,Plat Nomor,Model Kendaraan,Pengemudi (Driver),Kapasitas (Ton),Total Jarak (km),Waktu (Menit),Solar (L),Trips,Jumlah TPS\n";
    fleetOptimizedRoute.fleetResults?.forEach((f) => {
      csv += `"${f.armada.id}","${f.armada.plat_nomor}","${f.armada.model}","${f.armada.driver}",${f.armada.kapasitas_ton},${f.totalDistanceKm},${f.totalWaktuMenit},${f.estimasiSolarLiter},${f.totalTrips},${f.assignedTps?.length || 0}\n`;
    });
  } else if (optimizedRoute) {
    const m = optimizedRoute.metrics;
    csv += `Metode Alokasi,Truk Tunggal Multi-Trip\n`;
    csv += `Total Jarak Tempuh,${m.totalDistanceKm} km\n`;
    csv += `Total Waktu Tempuh,${m.totalWaktuMenit} menit (~${(m.totalWaktuMenit / 60).toFixed(1)} jam)\n`;
    csv += `Total Estimasi Solar,${m.estimasiSolarLiter} Liter\n`;
    csv += `Total Trip Berkapasitas,${m.totalTrips} Trip\n`;
    csv += `Hemat Jarak vs Konvensional,${m.hematKm} km\n`;
    csv += `Hemat Solar vs Konvensional,${m.hematSolarLiter} Liter\n`;
    csv += `Efisiensi Rute,${m.efisiensiPersen}%\n\n`;
  }

  csv += "\n=== 3. DATA TITIK TPS PERKOTAAN PAMEKASAN ===\n";
  csv += "ID TPS,Nama Lokasi TPS,Alamat,Latitude,Longitude,Volume Sampah (Ton),Kapasitas Max (Ton),Prioritas,Jenis Sampah\n";
  masterData?.tps?.forEach((tps) => {
    csv += `"${tps.id}","${tps.nama}","${tps.alamat}",${tps.lat},${tps.lng},${tps.volume_ton},${tps.kapasitas_max_ton},"${tps.prioritas}","${tps.jenis_sampah || 'Campur'}"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
