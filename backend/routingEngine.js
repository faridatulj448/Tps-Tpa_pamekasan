// =====================================================================
// SPATIAL ROUTING ENGINE: NEAREST NEIGHBOR + DIJKSTRA DENGAN BOBOT TRAFIK
// Sesuai Spesifikasi Blueprint & Solusi Kesenjangan Riset (CVRP Multi-Trip)
// =====================================================================

import { roadNodes, roadEdges, poolDepo, tpaAngsanah } from "./datasetPamekasan.js";

// 1. Rumus Jarak Euclidean / Haversine (Jarak Udara Garis Lurus)
export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius bumi dalam km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// 2. Membangun Struktur Graf Jaringan Jalan
export function buildGraph(edges = roadEdges, customTraffic = {}) {
  const adj = {};
  for (const nodeId of Object.keys(roadNodes)) {
    adj[nodeId] = [];
  }

  for (const edge of edges) {
    const trafficMultiplier = customTraffic[edge.id] !== undefined ? customTraffic[edge.id] : edge.faktor_macet;
    // Cost = Panjang fisik (km) * Faktor Kemacetan
    const cost = edge.panjang_km * trafficMultiplier;

    if (!adj[edge.u]) adj[edge.u] = [];
    if (!adj[edge.v]) adj[edge.v] = [];

    adj[edge.u].push({
      to: edge.v,
      edgeId: edge.id,
      panjang_km: edge.panjang_km,
      faktor_macet: trafficMultiplier,
      cost: cost,
      nama_jalan: edge.nama_jalan,
      tipe: edge.tipe
    });

    // Dua arah (bidirectional) kecuali satu arah
    if (!edge.satu_arah) {
      adj[edge.v].push({
        to: edge.u,
        edgeId: edge.id,
        panjang_km: edge.panjang_km,
        faktor_macet: trafficMultiplier,
        cost: cost,
        nama_jalan: edge.nama_jalan,
        tipe: edge.tipe
      });
    }
  }

  return adj;
}

// 3. Algoritma Dijkstra Terbobot Lalu Lintas dengan Bounding Box Optional
export function dijkstra(startNodeId, targetNodeId, graph, boundingBox = null) {
  startNodeId = Number(startNodeId);
  targetNodeId = Number(targetNodeId);

  if (startNodeId === targetNodeId) {
    const node = roadNodes[startNodeId];
    return {
      distanceKm: 0,
      totalCost: 0,
      pathNodes: [startNodeId],
      pathCoordinates: [[node.lat, node.lng]],
      segments: []
    };
  }

  const distances = {};
  const actualKm = {};
  const previous = {};
  const edgeUsed = {};
  const unvisited = new Set();

  for (const nodeIdStr of Object.keys(roadNodes)) {
    const nid = Number(nodeIdStr);

    // Kesenjangan 5: Bounding Box Filtration
    if (boundingBox) {
      const node = roadNodes[nid];
      if (
        node.lat < boundingBox.minLat ||
        node.lat > boundingBox.maxLat ||
        node.lng < boundingBox.minLng ||
        node.lng > boundingBox.maxLng
      ) {
        // Lewati simpul di luar batas jendela spasial kecuali titik awal & akhir
        if (nid !== startNodeId && nid !== targetNodeId) continue;
      }
    }

    distances[nid] = Infinity;
    actualKm[nid] = Infinity;
    previous[nid] = null;
    edgeUsed[nid] = null;
    unvisited.add(nid);
  }

  distances[startNodeId] = 0;
  actualKm[startNodeId] = 0;

  while (unvisited.size > 0) {
    let current = null;
    let shortestDist = Infinity;

    for (const nid of unvisited) {
      if (distances[nid] < shortestDist) {
        shortestDist = distances[nid];
        current = nid;
      }
    }

    if (current === null || shortestDist === Infinity) break;
    if (current === targetNodeId) break;

    unvisited.delete(current);

    const neighbors = graph[current] || [];
    for (const edge of neighbors) {
      if (!unvisited.has(edge.to)) continue;

      const altCost = distances[current] + edge.cost;
      if (altCost < distances[edge.to]) {
        distances[edge.to] = altCost;
        actualKm[edge.to] = actualKm[current] + edge.panjang_km;
        previous[edge.to] = current;
        edgeUsed[edge.to] = edge;
      }
    }
  }

  // Rekonstruksi Jalur
  const pathNodes = [];
  const segments = [];
  let curr = targetNodeId;

  if (distances[targetNodeId] === Infinity) {
    // Fallback direct distance jika graf terputus
    const startNode = roadNodes[startNodeId];
    const targetNode = roadNodes[targetNodeId];
    const dist = haversineDistanceKm(startNode.lat, startNode.lng, targetNode.lat, targetNode.lng);
    return {
      distanceKm: dist,
      totalCost: dist,
      pathNodes: [startNodeId, targetNodeId],
      pathCoordinates: [
        [startNode.lat, startNode.lng],
        [targetNode.lat, targetNode.lng]
      ],
      segments: []
    };
  }

  while (curr !== null) {
    pathNodes.unshift(curr);
    if (edgeUsed[curr]) {
      segments.unshift(edgeUsed[curr]);
    }
    curr = previous[curr];
  }

  const pathCoordinates = pathNodes.map((nid) => [roadNodes[nid].lat, roadNodes[nid].lng]);

  return {
    distanceKm: Number(actualKm[targetNodeId].toFixed(3)),
    totalCost: Number(distances[targetNodeId].toFixed(3)),
    pathNodes,
    pathCoordinates,
    segments
  };
}

// 4. Perhitungan Matriks Jarak Jaringan (Simulasi pgr_dijkstraCostMatrix)
export function computeDistanceMatrix(points, graph) {
  const matrix = {};
  for (const p1 of points) {
    matrix[p1.id] = {};
    for (const p2 of points) {
      if (p1.id === p2.id) {
        matrix[p1.id][p2.id] = { distanceKm: 0, cost: 0 };
      } else {
        const res = dijkstra(p1.node_id, p2.node_id, graph);
        matrix[p1.id][p2.id] = {
          distanceKm: res.distanceKm,
          cost: res.totalCost
        };
      }
    }
  }
  return matrix;
}

// 5. Algoritma Nearest Neighbor Berkapasitas (Capacitated VRP Multi-Trip)
export function solveCapacitatedNearestNeighbor({
  startPoint = poolDepo,
  targetTpsList = [],
  tpaPoint = tpaAngsanah,
  truckCapacityTon = 6.0,
  graph,
  useEuclideanDistance = false // Untuk komparasi kesenjangan riset
}) {
  const unvisited = [...targetTpsList];
  const trips = [];
  let currentTripIndex = 1;

  let currentPoint = startPoint;
  let currentLoad = 0;
  let tripWaypoints = [
    {
      tipe: "POOL",
      id: startPoint.id,
      nama: startPoint.nama,
      lat: startPoint.lat,
      lng: startPoint.lng,
      node_id: startPoint.node_id,
      volume_ton: 0,
      akumulasi_muatan_ton: 0,
      trip_ke: currentTripIndex
    }
  ];

  while (unvisited.length > 0) {
    // Cari TPS terdekat berikutnya
    let bestIndex = -1;
    let minCost = Infinity;

    for (let i = 0; i < unvisited.length; i++) {
      const candidate = unvisited[i];
      let costValue = 0;

      if (useEuclideanDistance) {
        // Jarak garis lurus udara (Kesenjangan 1)
        costValue = haversineDistanceKm(currentPoint.lat, currentPoint.lng, candidate.lat, candidate.lng);
      } else {
        // Jarak riil jaringan jalan berbobot lalu lintas (Solusi)
        const dijk = dijkstra(currentPoint.node_id, candidate.node_id, graph);
        costValue = dijk.totalCost;
      }

      if (costValue < minCost) {
        minCost = costValue;
        bestIndex = i;
      }
    }

    if (bestIndex === -1) break;

    const chosenTps = unvisited[bestIndex];

    // Cek batasan kapasitas: Apakah muatan akan overload (>= 95% kapasitas truk)?
    if (currentLoad + chosenTps.volume_ton > truckCapacityTon * 0.95 && currentLoad > 0) {
      // MUATAN PENUH: Alihkan rute ke TPA Angsanah terlebih dahulu (Interupsi Trip)
      tripWaypoints.push({
        tipe: "TPA",
        id: tpaPoint.id,
        nama: `${tpaPoint.nama} (Pembuangan Muatan Trip ${currentTripIndex})`,
        lat: tpaPoint.lat,
        lng: tpaPoint.lng,
        node_id: tpaPoint.node_id,
        volume_ton: 0,
        akumulasi_muatan_ton: currentLoad,
        trip_ke: currentTripIndex,
        keterangan: "Bongkar Muatan (Armada Dikosongkan)"
      });

      trips.push({
        trip_ke: currentTripIndex,
        total_muatan_ton: Number(currentLoad.toFixed(2)),
        waypoints: [...tripWaypoints]
      });

      // Reset untuk Trip Berikutnya
      currentTripIndex++;
      currentLoad = 0;
      currentPoint = tpaPoint;

      // Inisialisasi awal trip baru dari TPA
      tripWaypoints = [
        {
          tipe: "TPA",
          id: tpaPoint.id,
          nama: `${tpaPoint.nama} (Mulai Trip ${currentTripIndex})`,
          lat: tpaPoint.lat,
          lng: tpaPoint.lng,
          node_id: tpaPoint.node_id,
          volume_ton: 0,
          akumulasi_muatan_ton: 0,
          trip_ke: currentTripIndex
        }
      ];
      // Ulangi iterasi untuk memasukkan chosenTps pada trip baru
      continue;
    }

    // Tambahkan TPS ke trip saat ini
    currentLoad += chosenTps.volume_ton;
    tripWaypoints.push({
      tipe: "TPS",
      id: chosenTps.id,
      nama: chosenTps.nama,
      alamat: chosenTps.alamat,
      lat: chosenTps.lat,
      lng: chosenTps.lng,
      node_id: chosenTps.node_id,
      volume_ton: chosenTps.volume_ton,
      akumulasi_muatan_ton: Number(currentLoad.toFixed(2)),
      trip_ke: currentTripIndex
    });

    currentPoint = chosenTps;
    unvisited.splice(bestIndex, 1);
  }

  // Akhiri trip terakhir dengan pembuangan ke TPA
  tripWaypoints.push({
    tipe: "TPA",
    id: tpaPoint.id,
    nama: `${tpaPoint.nama} (Pembuangan Akhir)`,
    lat: tpaPoint.lat,
    lng: tpaPoint.lng,
    node_id: tpaPoint.node_id,
    volume_ton: 0,
    akumulasi_muatan_ton: Number(currentLoad.toFixed(2)),
    trip_ke: currentTripIndex
  });

  trips.push({
    trip_ke: currentTripIndex,
    total_muatan_ton: Number(currentLoad.toFixed(2)),
    waypoints: [...tripWaypoints]
  });

  // Eksekusi Dijkstra untuk setiap sub-segmen di seluruh trip
  let totalDistanceKm = 0;
  let totalCost = 0;
  const detailedLegs = [];
  const fullCoordinates = [];

  for (const trip of trips) {
    for (let i = 0; i < trip.waypoints.length - 1; i++) {
      const fromWp = trip.waypoints[i];
      const toWp = trip.waypoints[i + 1];

      const legDijkstra = dijkstra(fromWp.node_id, toWp.node_id, graph);
      totalDistanceKm += legDijkstra.distanceKm;
      totalCost += legDijkstra.totalCost;

      detailedLegs.push({
        trip_ke: trip.trip_ke,
        dari: fromWp.nama,
        ke: toWp.nama,
        dari_tipe: fromWp.tipe,
        ke_tipe: toWp.tipe,
        panjang_km: legDijkstra.distanceKm,
        cost: legDijkstra.totalCost,
        coordinates: legDijkstra.pathCoordinates,
        segments: legDijkstra.segments
      });

      // Gabungkan koordinat untuk polyline mulus
      if (fullCoordinates.length === 0) {
        fullCoordinates.push(...legDijkstra.pathCoordinates);
      } else {
        fullCoordinates.push(...legDijkstra.pathCoordinates.slice(1));
      }
    }
  }

  // Estimasi durasi (kecepatan rata-rata truk kota: 25 km/jam) + waktu bongkar per TPS (10 menit)
  const totalTpsCount = targetTpsList.length;
  const runningTimeMinutes = (totalDistanceKm / 25) * 60;
  const serviceTimeMinutes = totalTpsCount * 10 + trips.length * 20; // 20 mnt bongkar di TPA
  const totalWaktuMenit = Math.round(runningTimeMinutes + serviceTimeMinutes);

  // Estimasi Solar (Konsumsi rata-rata truk compactor: 1 liter per 4 km)
  const estimasiSolarLiter = Number((totalDistanceKm / 4.0).toFixed(2));

  return {
    totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
    totalCost: Number(totalCost.toFixed(2)),
    totalWaktuMenit,
    estimasiSolarLiter,
    totalTrips: trips.length,
    trips,
    detailedLegs,
    fullCoordinates
  };
}

// -------------------------------------------------------------
// 6. Algoritma Multi-Vehicle Fleet Routing Problem (Fleet VRP)
// -------------------------------------------------------------
// Mengalokasikan seluruh TPS ke armada aktif secara paralel dengan
// Geographic Sectoring Sweep Algorithm berbobot kapasitas kendaraan.
export function solveFleetVRP({
  startPoint = poolDepo,
  targetTpsList = [],
  tpaPoint = tpaAngsanah,
  fleet = [],
  graph,
  useEuclideanDistance = false
}) {
  const activeFleet = fleet.filter((a) => a.status === "Tersedia" || a.status === "Siap" || fleet.length <= 2);
  const trucksToUse = activeFleet.length > 0 ? activeFleet : fleet;

  if (targetTpsList.length === 0 || trucksToUse.length === 0) {
    return {
      fleetResults: [],
      fleetSummary: {
        totalArmadaAktif: 0,
        totalTpsDilayani: 0,
        totalMuatanTon: 0,
        totalDistanceKm: 0,
        maxWaktuMenit: 0,
        totalSolarLiter: 0,
        co2EmissionKg: 0
      }
    };
  }

  // Palet warna pembeda jalur tiap armada di Leaflet
  const truckColors = ["#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];

  // 1. Klasterisasi Geografis (Sweep Algorithm Azimuth Angle dari Pool DLH Jokotole)
  const poolLat = startPoint.lat;
  const poolLng = startPoint.lng;

  const tpsWithBearing = targetTpsList.map((tps) => {
    const dLat = tps.lat - poolLat;
    const dLng = tps.lng - poolLng;
    let angleRad = Math.atan2(dLat, dLng);
    if (angleRad < 0) angleRad += 2 * Math.PI;
    const distFromPool = haversineDistanceKm(poolLat, poolLng, tps.lat, tps.lng);
    return {
      ...tps,
      angleRad,
      distFromPool
    };
  });

  // Urutkan simpul berdasarkan rotasi sudut sapuan
  tpsWithBearing.sort((a, b) => a.angleRad - b.angleRad);

  // 2. Alokasi TPS ke Armada Berdasarkan Rasio Kapasitas Truk
  const totalCapacity = trucksToUse.reduce((sum, t) => sum + t.kapasitas_ton, 0);
  const totalVolume = targetTpsList.reduce((sum, t) => sum + t.volume_ton, 0);

  const partitions = trucksToUse.map(() => []);
  const truckCurrentLoads = trucksToUse.map(() => 0);

  let currentTruckIdx = 0;
  for (const tps of tpsWithBearing) {
    partitions[currentTruckIdx].push(tps);
    truckCurrentLoads[currentTruckIdx] += tps.volume_ton;

    // Batas volume proporsional klaster
    const targetCapacityRatio = trucksToUse[currentTruckIdx].kapasitas_ton / totalCapacity;
    const targetVolumeLimit = Math.max(2.5, totalVolume * targetCapacityRatio);

    if (
      truckCurrentLoads[currentTruckIdx] >= targetVolumeLimit &&
      currentTruckIdx < trucksToUse.length - 1
    ) {
      currentTruckIdx++;
    }
  }

  // 3. Eksekusi Optimasi Capacitated Nearest Neighbor per Armada
  const fleetResults = [];
  let totalDistanceKm = 0;
  let totalSolarLiter = 0;
  let maxWaktuMenit = 0;

  trucksToUse.forEach((truck, idx) => {
    const assignedTps = partitions[idx] || [];
    const color = truckColors[idx % truckColors.length];

    if (assignedTps.length === 0) {
      fleetResults.push({
        armada: { ...truck, color },
        color,
        assignedTps: [],
        totalDistanceKm: 0,
        totalCost: 0,
        totalWaktuMenit: 0,
        estimasiSolarLiter: 0,
        totalTrips: 0,
        trips: [],
        detailedLegs: [],
        fullCoordinates: []
      });
      return;
    }

    const routeRes = solveCapacitatedNearestNeighbor({
      startPoint,
      targetTpsList: assignedTps,
      tpaPoint,
      truckCapacityTon: truck.kapasitas_ton,
      graph,
      useEuclideanDistance
    });

    totalDistanceKm += routeRes.totalDistanceKm;
    totalSolarLiter += routeRes.estimasiSolarLiter;
    if (routeRes.totalWaktuMenit > maxWaktuMenit) {
      maxWaktuMenit = routeRes.totalWaktuMenit;
    }

    fleetResults.push({
      armada: { ...truck, color },
      color,
      assignedTps,
      ...routeRes
    });
  });

  return {
    fleetResults,
    fleetSummary: {
      totalArmadaAktif: trucksToUse.filter((_, idx) => (partitions[idx] || []).length > 0).length,
      totalTpsDilayani: targetTpsList.length,
      totalMuatanTon: Number(totalVolume.toFixed(2)),
      totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
      maxWaktuMenit, // Bottleneck makespan operasional paralel
      totalSolarLiter: Number(totalSolarLiter.toFixed(2)),
      co2EmissionKg: Number((totalSolarLiter * 2.68).toFixed(1))
    }
  };
}


// =====================================================================
// 7. VEHICLE ROUTING PROBLEM (VRP) — Clarke-Wright Savings Algorithm
// =====================================================================
// VRP klasik menggunakan algoritma Clarke-Wright Savings:
// - Hitung savings S(i,j) = d(depot,i) + d(depot,j) - d(i,j)
// - Gabungkan rute berdasarkan savings terbesar
// - Batasi kapasitas kendaraan
export function solveVRP({ startPoint = poolDepo, targetTpsList = [], tpaPoint = tpaAngsanah, truckCapacityTon = 6.0, graph, useEuclideanDistance = false }) {
  if (targetTpsList.length === 0) {
    return {
      algorithm: "Clarke-Wright Savings VRP",
      totalDistanceKm: 0,
      totalCost: 0,
      totalWaktuMenit: 0,
      estimasiSolarLiter: 0,
      totalTrips: 0,
      routes: [],
      savingsMatrix: [],
      detailedLegs: [],
      fullCoordinates: []
    };
  }

  const depot = startPoint;

  // Fungsi helper untuk mengambil jarak antara dua titik (node_id)
  const getDist = (fromNodeId, toNodeId) => {
    if (fromNodeId === toNodeId) return 0;
    if (useEuclideanDistance) {
      const fromNode = Object.values({ depot, tpa: tpaPoint, ...Object.fromEntries(targetTpsList.map(t => [t.id, t])) }).find((_, i) => i === 0) || {};
      // fallback: Euclidean by node
      const fNode = { lat: 0, lng: 0 };
      const tNode = { lat: 0, lng: 0 };
      return 0;
    }
    const res = dijkstra(fromNodeId, toNodeId, graph);
    return res.totalCost;
  };

  // Helper: jarak antara dua titik menggunakan Dijkstra atau Haversine
  const getDistBetween = (pointA, pointB) => {
    if (useEuclideanDistance) {
      return haversineDistanceKm(pointA.lat, pointA.lng, pointB.lat, pointB.lng);
    }
    const res = dijkstra(pointA.node_id, pointB.node_id, graph);
    return res.totalCost;
  };

  // Step 1: Hitung jarak depot ke setiap TPS
  const depotToTps = {};
  for (const tps of targetTpsList) {
    depotToTps[tps.id] = getDistBetween(depot, tps);
  }

  // Step 2: Hitung savings S(i,j) = d(depot,i) + d(depot,j) - d(i,j)
  const savings = [];
  for (let i = 0; i < targetTpsList.length; i++) {
    for (let j = i + 1; j < targetTpsList.length; j++) {
      const tpsI = targetTpsList[i];
      const tpsJ = targetTpsList[j];
      const dij = getDistBetween(tpsI, tpsJ);
      const sij = depotToTps[tpsI.id] + depotToTps[tpsJ.id] - dij;
      savings.push({
        i: tpsI.id,
        j: tpsJ.id,
        tpsI: tpsI.nama,
        tpsJ: tpsJ.nama,
        saving: Number(sij.toFixed(3)),
        distIJ: Number(dij.toFixed(3)),
        distDepotI: Number(depotToTps[tpsI.id].toFixed(3)),
        distDepotJ: Number(depotToTps[tpsJ.id].toFixed(3))
      });
    }
  }

  // Step 3: Sort savings descending
  savings.sort((a, b) => b.saving - a.saving);

  // Step 4: Merge routes berdasarkan savings
  // Setiap TPS mulai dari rute sendiri: depot -> TPS -> TPA
  const tpsMap = Object.fromEntries(targetTpsList.map(t => [t.id, t]));
  // route: array of TPS ids (urutan kunjungan)
  let routes = targetTpsList.map(t => [t.id]);
  const tpsToRoute = Object.fromEntries(targetTpsList.map(t => [t.id, routes.find(r => r[0] === t.id)]));

  for (const sav of savings) {
    const routeI = routes.find(r => r.includes(sav.i));
    const routeJ = routes.find(r => r.includes(sav.j));

    if (!routeI || !routeJ || routeI === routeJ) continue;

    // Cek: i harus di ujung routeI, j harus di ujung routeJ (atau sebaliknya)
    const iIsLast = routeI[routeI.length - 1] === sav.i;
    const jIsFirst = routeJ[0] === sav.j;
    const jIsLast = routeJ[routeJ.length - 1] === sav.j;
    const iIsFirst = routeI[0] === sav.i;

    // Hitung total muatan merge
    const loadI = routeI.reduce((sum, id) => sum + (tpsMap[id]?.volume_ton || 0), 0);
    const loadJ = routeJ.reduce((sum, id) => sum + (tpsMap[id]?.volume_ton || 0), 0);

    if (loadI + loadJ > truckCapacityTon) continue; // Kapasitas terlampaui

    let merged = null;

    if (iIsLast && jIsFirst) {
      merged = [...routeI, ...routeJ];
    } else if (jIsLast && iIsFirst) {
      merged = [...routeJ, ...routeI];
    } else if (iIsFirst && jIsFirst) {
      merged = [...routeI.slice().reverse(), ...routeJ];
    } else if (iIsLast && jIsLast) {
      merged = [...routeI, ...routeJ.slice().reverse()];
    }

    if (merged) {
      routes = routes.filter(r => r !== routeI && r !== routeJ);
      routes.push(merged);
    }
  }

  // Step 5: Jalankan Dijkstra untuk setiap leg rute final
  let totalDistanceKm = 0;
  let totalCost = 0;
  const detailedLegs = [];
  const fullCoordinates = [];
  const finalRoutes = [];

  for (let ri = 0; ri < routes.length; ri++) {
    const route = routes[ri];
    const routePoints = [
      depot,
      ...route.map(id => tpsMap[id]),
      tpaPoint
    ];

    let routeDistKm = 0;
    let routeCost = 0;
    const routeLegs = [];
    const routeCoords = [];

    for (let li = 0; li < routePoints.length - 1; li++) {
      const from = routePoints[li];
      const to = routePoints[li + 1];
      const leg = dijkstra(from.node_id, to.node_id, graph);

      routeDistKm += leg.distanceKm;
      routeCost += leg.totalCost;

      routeLegs.push({
        route_ke: ri + 1,
        dari: from.nama || from.id,
        ke: to.nama || to.id,
        dari_tipe: li === 0 ? "DEPOT" : li === routePoints.length - 2 ? "TPS" : "TPS",
        ke_tipe: li === routePoints.length - 2 ? "TPA" : "TPS",
        panjang_km: leg.distanceKm,
        cost: leg.totalCost,
        coordinates: leg.pathCoordinates,
        segments: leg.segments
      });

      if (routeCoords.length === 0) {
        routeCoords.push(...leg.pathCoordinates);
      } else {
        routeCoords.push(...leg.pathCoordinates.slice(1));
      }
    }

    totalDistanceKm += routeDistKm;
    totalCost += routeCost;
    detailedLegs.push(...routeLegs);

    if (fullCoordinates.length === 0) {
      fullCoordinates.push(...routeCoords);
    } else {
      fullCoordinates.push(...routeCoords.slice(1));
    }

    const totalMuatan = route.reduce((sum, id) => sum + (tpsMap[id]?.volume_ton || 0), 0);
    finalRoutes.push({
      route_ke: ri + 1,
      tpsIds: route,
      tpsNama: route.map(id => tpsMap[id]?.nama || id),
      total_muatan_ton: Number(totalMuatan.toFixed(2)),
      distanceKm: Number(routeDistKm.toFixed(2)),
      cost: Number(routeCost.toFixed(2)),
      waypoints: routePoints.map((p, pIdx) => ({
        tipe: pIdx === 0 ? "DEPOT" : pIdx === routePoints.length - 1 ? "TPA" : "TPS",
        id: p.id,
        nama: p.nama,
        lat: p.lat,
        lng: p.lng,
        volume_ton: p.volume_ton || 0,
        route_ke: ri + 1
      })),
      legs: routeLegs
    });
  }

  const totalTpsCount = targetTpsList.length;
  const runningTimeMinutes = (totalDistanceKm / 25) * 60;
  const serviceTimeMinutes = totalTpsCount * 10 + finalRoutes.length * 20;
  const totalWaktuMenit = Math.round(runningTimeMinutes + serviceTimeMinutes);
  const estimasiSolarLiter = Number((totalDistanceKm / 4.0).toFixed(2));

  return {
    algorithm: "Clarke-Wright Savings VRP",
    totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
    totalCost: Number(totalCost.toFixed(2)),
    totalWaktuMenit,
    estimasiSolarLiter,
    totalRoutes: finalRoutes.length,
    totalTrips: finalRoutes.length,
    routes: finalRoutes,
    savingsMatrix: savings.slice(0, 20), // Top 20 savings untuk display
    detailedLegs,
    fullCoordinates
  };
}

// =====================================================================
// 8. STOCHASTIC VRP (SVRP) — Monte Carlo Simulation + Expected Value
// =====================================================================
// SVRP menangani ketidakpastian volume sampah (stochastic demand):
// - Setiap TPS memiliki demand yang tidak pasti (uniform distribution: volume_ton ± variance)
// - Jalankan N simulasi Monte Carlo
// - Hitung expected route cost dan probability of route failure
// - Tambahkan safety buffer berdasarkan service level (95%)
export function solveSVRP({ startPoint = poolDepo, targetTpsList = [], tpaPoint = tpaAngsanah, truckCapacityTon = 6.0, graph, numSimulations = 100, serviceLevel = 0.95, varianceFactor = 0.2 }) {
  if (targetTpsList.length === 0) {
    return {
      algorithm: "SVRP Monte Carlo Simulation",
      numSimulations,
      serviceLevel,
      varianceFactor,
      expectedDistanceKm: 0,
      stdDistanceKm: 0,
      minDistanceKm: 0,
      maxDistanceKm: 0,
      confidenceInterval95: [0, 0],
      probabilityOfFailure: 0,
      expectedTrips: 0,
      safeCapacityTon: truckCapacityTon,
      simulationResults: [],
      demandStatistics: []
    };
  }

  const simulationResults = [];
  let failureCount = 0;
  const distances = [];
  const tripCounts = [];

  // Demand statistics per TPS
  const demandStats = targetTpsList.map(tps => {
    const nominalDemand = tps.volume_ton;
    const minDemand = Math.max(0, nominalDemand * (1 - varianceFactor));
    const maxDemand = nominalDemand * (1 + varianceFactor);
    return {
      tpsId: tps.id,
      tpsNama: tps.nama,
      nominalDemand,
      minDemand: Number(minDemand.toFixed(3)),
      maxDemand: Number(maxDemand.toFixed(3)),
      varianceFactor
    };
  });

  // Build graph once for all simulations
  for (let sim = 0; sim < numSimulations; sim++) {
    // Step 1: Sample stochastic demand untuk setiap TPS
    const stochasticTps = targetTpsList.map(tps => {
      // Uniform distribution: volume_ton * (1 + random_factor) dimana random_factor ~ Uniform(-variance, +variance)
      const randomFactor = (Math.random() * 2 - 1) * varianceFactor;
      const stochasticDemand = Math.max(0, tps.volume_ton * (1 + randomFactor));
      return {
        ...tps,
        volume_ton: Number(stochasticDemand.toFixed(3)),
        nominal_volume: tps.volume_ton
      };
    });

    // Step 2: Jalankan CVRP Nearest Neighbor dengan demand stochastik
    // (simplified: greedy nearest neighbor)
    const unvisited = [...stochasticTps];
    let currentPoint = startPoint;
    let currentLoad = 0;
    let totalDist = 0;
    let trips = 1;
    let routeFailed = false;

    while (unvisited.length > 0) {
      // Nearest neighbor
      let bestIdx = -1;
      let minCost = Infinity;

      for (let i = 0; i < unvisited.length; i++) {
        const dist = haversineDistanceKm(currentPoint.lat, currentPoint.lng, unvisited[i].lat, unvisited[i].lng);
        if (dist < minCost) {
          minCost = dist;
          bestIdx = i;
        }
      }

      if (bestIdx === -1) break;

      const chosen = unvisited[bestIdx];

      // Cek kapasitas — route failure jika demand melebihi kapasitas yang tersisa DAN truk sudah penuh
      if (currentLoad + chosen.volume_ton > truckCapacityTon * 0.95 && currentLoad > 0) {
        // Trip ke TPA
        totalDist += haversineDistanceKm(currentPoint.lat, currentPoint.lng, tpaPoint.lat, tpaPoint.lng);
        currentPoint = tpaPoint;
        trips++;
        currentLoad = 0;

        // Route failure: diperlukan lebih dari 1 extra trip dari yang nominal
        if (trips > Math.ceil(targetTpsList.reduce((s, t) => s + t.volume_ton, 0) / truckCapacityTon) + 1) {
          routeFailed = true;
        }
        continue;
      }

      totalDist += haversineDistanceKm(currentPoint.lat, currentPoint.lng, chosen.lat, chosen.lng);
      currentLoad += chosen.volume_ton;
      currentPoint = chosen;
      unvisited.splice(bestIdx, 1);
    }

    // Kembali ke TPA setelah selesai
    totalDist += haversineDistanceKm(currentPoint.lat, currentPoint.lng, tpaPoint.lat, tpaPoint.lng);

    distances.push(totalDist);
    tripCounts.push(trips);
    if (routeFailed) failureCount++;

    if (sim < 20) { // Simpan hanya 20 sampel untuk display
      simulationResults.push({
        sim: sim + 1,
        totalDistKm: Number(totalDist.toFixed(2)),
        trips,
        failed: routeFailed,
        totalDemandTon: Number(stochasticTps.reduce((s, t) => s + t.volume_ton, 0).toFixed(2))
      });
    }
  }

  // Step 3: Statistik aggregasi
  const meanDist = distances.reduce((s, d) => s + d, 0) / distances.length;
  const variance = distances.reduce((s, d) => s + Math.pow(d - meanDist, 2), 0) / distances.length;
  const stdDist = Math.sqrt(variance);
  const minDist = Math.min(...distances);
  const maxDist = Math.max(...distances);
  const sortedDists = [...distances].sort((a, b) => a - b);

  // Confidence interval 95% (percentile 2.5% - 97.5%)
  const ci_low_idx = Math.floor(0.025 * sortedDists.length);
  const ci_high_idx = Math.floor(0.975 * sortedDists.length);
  const ci_low = sortedDists[ci_low_idx];
  const ci_high = sortedDists[Math.min(ci_high_idx, sortedDists.length - 1)];

  // Probability of failure
  const probFailure = Number((failureCount / numSimulations).toFixed(4));

  // Safe capacity berdasarkan service level (z * sigma buffer)
  // Untuk service level 95%, z = 1.645
  const zScore = serviceLevel >= 0.99 ? 2.326 : serviceLevel >= 0.975 ? 1.96 : serviceLevel >= 0.95 ? 1.645 : 1.282;
  const totalNominalDemand = targetTpsList.reduce((s, t) => s + t.volume_ton, 0);
  const demandStd = totalNominalDemand * varianceFactor / Math.sqrt(3); // Uniform dist std
  const safeCapacityTon = Number((truckCapacityTon + zScore * demandStd / targetTpsList.length).toFixed(2));

  // Expected trips
  const meanTrips = tripCounts.reduce((s, t) => s + t, 0) / tripCounts.length;

  // Histogram bins untuk distribusi (10 bins)
  const binCount = 10;
  const binWidth = (maxDist - minDist) / binCount || 1;
  const histogram = Array.from({ length: binCount }, (_, i) => {
    const lo = minDist + i * binWidth;
    const hi = lo + binWidth;
    return {
      bin: i + 1,
      rangeKm: `${lo.toFixed(1)}-${hi.toFixed(1)}`,
      count: distances.filter(d => d >= lo && d < hi).length,
      pct: Number(((distances.filter(d => d >= lo && d < hi).length / distances.length) * 100).toFixed(1))
    };
  });

  return {
    algorithm: "SVRP Monte Carlo Simulation",
    numSimulations,
    serviceLevel,
    varianceFactor,
    expectedDistanceKm: Number(meanDist.toFixed(2)),
    stdDistanceKm: Number(stdDist.toFixed(2)),
    minDistanceKm: Number(minDist.toFixed(2)),
    maxDistanceKm: Number(maxDist.toFixed(2)),
    confidenceInterval95: [Number(ci_low.toFixed(2)), Number(ci_high.toFixed(2))],
    probabilityOfFailure: probFailure,
    failureCount,
    expectedTrips: Number(meanTrips.toFixed(2)),
    safeCapacityTon,
    demandStatistics: demandStats,
    histogram,
    simulationResults,
    summary: {
      nominalTotalDemand: Number(totalNominalDemand.toFixed(2)),
      truckCapacityTon,
      bufferFactor: Number((zScore * varianceFactor * 100).toFixed(1)) + "%",
      recommendation: probFailure > 0.05
        ? `PERINGATAN: Probabilitas kegagalan rute ${(probFailure * 100).toFixed(1)}% melebihi threshold 5%. Disarankan menambah armada atau kapasitas.`
        : `Rute aman dengan tingkat keandalan ${((1 - probFailure) * 100).toFixed(1)}%. Buffer kapasitas yang disarankan: ${safeCapacityTon} ton.`
    }
  };
}
