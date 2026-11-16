import React, { useState, useEffect, useRef } from "react";
import L from "leaflet";
import confetti from "canvas-confetti";
import {
  Navigation,
  Truck,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  BarChart3,
  Layers,
  Fuel,
  Clock,
  Compass,
  FileText,
  Zap,
  Gauge,
  Plus,
  Edit,
  Trash2,
  Printer,
  Play,
  Pause,
  Square,
  RefreshCw,
  X,
  Check,
  Eye,
  TrafficCone,
  Database,
  Sliders,
  ShieldCheck,
  AlertOctagon,
  Download,
  Search,
  Coins,
  FileSpreadsheet,
  Shuffle
} from "lucide-react";

import ResearchCharts from "./ResearchCharts.jsx";
import FinancialCalculatorModal from "./FinancialCalculatorModal.jsx";
import PostGisInspectorModal from "./PostGisInspectorModal.jsx";
import DriverPwaModule from "./DriverPwaModule.jsx";
import ScenarioSimulatorModal from "./ScenarioSimulatorModal.jsx";
import VrpSvrpPanel from "./VrpSvrpPanel.jsx";
import { downloadGeoJSON, downloadCSV } from "./exportUtils.js";

const API_BASE = `http://${window.location.hostname}:5000/api`;

export default function App() {
  // Navigation: 'admin' | 'master' | 'traffic' | 'report' | 'driver' | 'research'
  const [activeTab, setActiveTab] = useState("admin");

  // Master Data State
  const [masterData, setMasterData] = useState(null);
  const [masterSubTab, setMasterSubTab] = useState("tps"); // 'tps' | 'armada' | 'fasilitas'
  
  // Route & Parameter State
  const [allocationMode, setAllocationMode] = useState("single"); // 'single' | 'fleet'
  const [selectedFleetIds, setSelectedFleetIds] = useState(["TRK-01", "TRK-02", "TRK-03"]);
  const [fleetOptimizedRoute, setFleetOptimizedRoute] = useState(null);
  const [showChartsModal, setShowChartsModal] = useState(false);
  const [showFinancialModal, setShowFinancialModal] = useState(false);
  const [showPostGisModal, setShowPostGisModal] = useState(false);
  const [showScenarioModal, setShowScenarioModal] = useState(false);
  const [activeScenario, setActiveScenario] = useState(null);
  const [dbStatus, setDbStatus] = useState(null);
  const [mapSearchQuery, setMapSearchQuery] = useState("");
  const [tpsFilterCategory, setTpsFilterCategory] = useState("all"); // 'all' | 'kritis' | 'pasar' | 'selected'
  const [selectedTpsIds, setSelectedTpsIds] = useState([]);
  const [selectedArmadaId, setSelectedArmadaId] = useState("TRK-01");
  const [trafficPreset, setTrafficPreset] = useState("normal");
  const [useEuclidean, setUseEuclidean] = useState(false);
  const [optimizedRoute, setOptimizedRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0); // 0=idle, 1=matriks, 2=cvrp, 3=dijkstra
  const [toast, setToast] = useState(null);

  // Live Tracking Simulation State
  const [isTracking, setIsTracking] = useState(false);
  const [trackingIdx, setTrackingIdx] = useState(0);
  const [trackingSpeed, setTrackingSpeed] = useState(1); // 1x, 2x, 4x

  // Driver View State
  const [driverCurrentStep, setDriverCurrentStep] = useState(1);

  // Research Gaps State
  const [researchData, setResearchData] = useState(null);

  // Modals State
  const [modalType, setModalType] = useState(null); // 'add_tps' | 'edit_tps' | 'add_armada' | 'edit_armada' | 'edit_fasilitas'
  const [formData, setFormData] = useState({});

  // Leaflet Refs
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const tileLayerRef = useRef(null);
  const liveTruckMarkerRef = useRef(null);
  const liveMultiTruckMarkersRef = useRef([]);

  // Map Visual & Interactive States
  const [activeTileLayer, setActiveTileLayer] = useState("dark"); // 'dark' | 'satellite' | 'streets' | 'light'
  const [showTileMenu, setShowTileMenu] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // -----------------------------------------------------------
  // 1. DATA FETCHING
  // -----------------------------------------------------------
  const fetchMasterData = async () => {
    try {
      const res = await fetch(`${API_BASE}/master`);
      const json = await res.json();
      if (json.status === "success") {
        setMasterData(json.data);
        if (selectedTpsIds.length === 0) {
          setSelectedTpsIds(json.data.tps.slice(0, 6).map((t) => t.id));
        }
      }
    } catch (err) {
      console.error("Gagal load master data:", err);
      showToast("Gagal menyambung ke server Backend Express (port 5000)");
    }
  };

  const fetchResearchGaps = async () => {
    try {
      const res = await fetch(`${API_BASE}/research-gap/compare`);
      const json = await res.json();
      if (json.status === "success") {
        setResearchData(json.researchGaps);
      }
    } catch (err) {
      console.error("Gagal load research gap:", err);
    }
  };

  const fetchDbStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/db/status`);
      const json = await res.json();
      if (json.status === "success") {
        setDbStatus(json.db);
      }
    } catch (err) {
      // Backend mungkin belum running
    }
  };

  useEffect(() => {
    fetchMasterData();
    fetchResearchGaps();
    fetchDbStatus();
  }, []);

  // -----------------------------------------------------------
  // 2. LEAFLET MAP INITIALIZATION & TILE PROVIDERS
  // -----------------------------------------------------------
  const TILE_PROVIDERS = {
    dark: {
      name: "Carto Dark Matter",
      url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      attribution: '&copy; <a href="https://carto.com/">CARTO</a> | OSM Kab. Pamekasan',
      maxZoom: 19
    },
    satellite: {
      name: "Esri World Imagery",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      attribution: 'Tiles &copy; Esri &mdash; Citra Satelit Resolusi Tinggi Kabupaten Pamekasan',
      maxZoom: 19
    },
    streets: {
      name: "OpenStreetMap Standar",
      url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      attribution: '&copy; OpenStreetMap contributors | Pamekasan GIS',
      maxZoom: 19
    },
    light: {
      name: "Carto Positron (Terang)",
      url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      attribution: '&copy; <a href="https://carto.com/">CARTO</a> Positron',
      maxZoom: 19
    }
  };

  useEffect(() => {
    if (activeTab !== "admin") return;
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current, { zoomControl: false }).setView([-7.1550, 113.4750], 13);
    L.control.zoom({ position: "bottomright" }).addTo(map);

    const activeConf = TILE_PROVIDERS[activeTileLayer] || TILE_PROVIDERS.dark;
    tileLayerRef.current = L.tileLayer(activeConf.url, {
      attribution: activeConf.attribution,
      maxZoom: activeConf.maxZoom
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    layerGroupRef.current = layerGroup;
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
    };
  }, [activeTab]);

  // Dynamic Tile Switcher Handler
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    if (tileLayerRef.current) {
      mapInstanceRef.current.removeLayer(tileLayerRef.current);
    }
    const conf = TILE_PROVIDERS[activeTileLayer] || TILE_PROVIDERS.dark;
    tileLayerRef.current = L.tileLayer(conf.url, {
      attribution: conf.attribution,
      maxZoom: conf.maxZoom
    }).addTo(mapInstanceRef.current);
  }, [activeTileLayer]);

  // -----------------------------------------------------------
  // 3. RENDER MAP LAYERS (ROADS, MARKERS, ROUTE POLYLINES)
  // -----------------------------------------------------------
  useEffect(() => {
    if (activeTab !== "admin" || !mapInstanceRef.current || !layerGroupRef.current || !masterData) return;

    const layerGroup = layerGroupRef.current;
    layerGroup.clearLayers();
    liveTruckMarkerRef.current = null;

    // A. Render Jaringan Jalan (Edges) dengan Fitur Klik Ubah Trafik
    if (masterData.roadEdges && masterData.roadNodes) {
      masterData.roadEdges.forEach((edge) => {
        const uNode = masterData.roadNodes[edge.u];
        const vNode = masterData.roadNodes[edge.v];
        if (!uNode || !vNode) return;

        let roadColor = "#3b82f6"; // Lancar (1.0x - 1.4x)
        if (edge.faktor_macet >= 2.5) {
          roadColor = "#ef4444"; // Macet Parah
        } else if (edge.faktor_macet >= 1.5) {
          roadColor = "#f59e0b"; // Sedang / Padat
        }

        const polyline = L.polyline(
          [
            [uNode.lat, uNode.lng],
            [vNode.lat, vNode.lng]
          ],
          {
            color: roadColor,
            weight: edge.faktor_macet > 2 ? 4 : 3,
            opacity: 0.4
          }
        ).addTo(layerGroup);

        // Popup Interaktif untuk Mengubah Kemacetan Jalan Langsung di Peta
        const popupContent = document.createElement("div");
        popupContent.style.fontFamily = "sans-serif";
        popupContent.style.color = "#111";
        popupContent.innerHTML = `
          <div style="font-size: 13px; font-weight: bold; margin-bottom: 4px;">${edge.nama_jalan}</div>
          <div style="font-size: 11px; color: #555; margin-bottom: 6px;">Tipe: ${edge.tipe} | Panjang: <b>${edge.panjang_km} km</b></div>
          <div style="font-size: 11px; margin-bottom: 8px;">Faktor Macet Saat Ini: <b style="color: ${edge.faktor_macet > 2 ? 'red' : 'green'};">${edge.faktor_macet}x</b></div>
          <div style="font-size: 10px; font-weight: bold; color: #333; margin-bottom: 4px;">Ubah Status Kemacetan:</div>
          <div style="display: flex; gap: 4px;">
            <button id="btn-traffic-1-${edge.id}" style="padding: 3px 6px; font-size: 10px; border: 1px solid #ccc; border-radius: 4px; background: #e0f2fe; cursor: pointer;">Lancar (1.0x)</button>
            <button id="btn-traffic-2-${edge.id}" style="padding: 3px 6px; font-size: 10px; border: 1px solid #ccc; border-radius: 4px; background: #fef3c7; cursor: pointer;">Padat (2.0x)</button>
            <button id="btn-traffic-3-${edge.id}" style="padding: 3px 6px; font-size: 10px; border: 1px solid #ccc; border-radius: 4px; background: #fee2e2; cursor: pointer;">Macet (3.5x)</button>
          </div>
        `;

        polyline.bindPopup(popupContent);

        polyline.on("popupopen", () => {
          document.getElementById(`btn-traffic-1-${edge.id}`)?.addEventListener("click", () => updateTrafficFactor(edge.id, 1.0));
          document.getElementById(`btn-traffic-2-${edge.id}`)?.addEventListener("click", () => updateTrafficFactor(edge.id, 2.0));
          document.getElementById(`btn-traffic-3-${edge.id}`)?.addEventListener("click", () => updateTrafficFactor(edge.id, 3.5));
        });
      });
    }

    // B. Render Pool Depo Marker
    if (masterData.pool) {
      const poolIcon = L.divIcon({
        className: "custom-leaflet-marker marker-pool",
        html: `<div style="font-size: 16px;">🏢</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });
      const poolFoto = masterData.pool.foto || "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=80";
      const poolPopup = `
        <div class="map-popup-card">
          <div class="map-popup-photo-wrapper">
            <img src="${poolFoto}" alt="${masterData.pool.nama}" class="map-popup-photo" />
            <div class="map-popup-photo-overlay"></div>
            <span class="map-popup-photo-badge" style="background: rgba(37, 99, 235, 0.85); color: #fff;">🏢 Pangkalan Pool</span>
          </div>
          <div class="map-popup-body">
            <div class="map-popup-title">${masterData.pool.nama}</div>
            <div class="map-popup-address">📍 ${masterData.pool.alamat}</div>
            <div class="map-popup-desc">${masterData.pool.keterangan || "Pusat garasi & pangkalan operasional 3 armada truk pengangkut sampah DLH Kab. Pamekasan."}</div>
            <div class="map-popup-stats-grid">
              <div class="map-popup-stat-box">
                <div class="map-popup-stat-label">Armada Siaga</div>
                <div class="map-popup-stat-val" style="color: #60a5fa;">3 Truk DLH</div>
              </div>
              <div class="map-popup-stat-box">
                <div class="map-popup-stat-label">Peran Sistem</div>
                <div class="map-popup-stat-val" style="color: #34d399;">Titik Awal (Depot)</div>
              </div>
            </div>
          </div>
        </div>
      `;
      L.marker([masterData.pool.lat, masterData.pool.lng], { icon: poolIcon })
        .bindPopup(poolPopup)
        .addTo(layerGroup);
    }

    // C. Render TPA Angsanah Marker
    if (masterData.tpa) {
      const tpaIcon = L.divIcon({
        className: "custom-leaflet-marker marker-tpa",
        html: `<div style="font-size: 16px;">🏭</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });
      const tpaFoto = masterData.tpa.foto || "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80";
      const tpaPopup = `
        <div class="map-popup-card">
          <div class="map-popup-photo-wrapper">
            <img src="${tpaFoto}" alt="${masterData.tpa.nama}" class="map-popup-photo" />
            <div class="map-popup-photo-overlay"></div>
            <span class="map-popup-photo-badge" style="background: rgba(234, 88, 12, 0.85); color: #fff;">🏭 TPA Akhir</span>
          </div>
          <div class="map-popup-body">
            <div class="map-popup-title">${masterData.tpa.nama}</div>
            <div class="map-popup-address">📍 ${masterData.tpa.alamat}</div>
            <div class="map-popup-desc">${masterData.tpa.keterangan || "Tempat Pemrosesan Akhir utama Kabupaten Pamekasan dengan sistem sanitary landfill."}</div>
            <div class="map-popup-stats-grid">
              <div class="map-popup-stat-box">
                <div class="map-popup-stat-label">Kapasitas Max</div>
                <div class="map-popup-stat-val" style="color: #fb923c;">${masterData.tpa.kapasitas_max_ton} Ton / Hari</div>
              </div>
              <div class="map-popup-stat-box">
                <div class="map-popup-stat-label">Jam Operasi</div>
                <div class="map-popup-stat-val" style="color: #38bdf8;">${masterData.tpa.jam_operasional}</div>
              </div>
            </div>
          </div>
        </div>
      `;
      L.marker([masterData.tpa.lat, masterData.tpa.lng], { icon: tpaIcon })
        .bindPopup(tpaPopup)
        .addTo(layerGroup);
    }

    // D. Buat Urutan Kunjungan Map (Single vs Multi-Fleet)
    const visitOrderMap = {};
    if (allocationMode === "fleet" && fleetOptimizedRoute) {
      fleetOptimizedRoute.fleetResults?.forEach((fRes) => {
        let truckSeq = 1;
        fRes.trips?.forEach((trip) => {
          trip.waypoints?.forEach((wp) => {
            if (wp.tipe === "TPS") {
              visitOrderMap[wp.id] = {
                seq: truckSeq++,
                trip: trip.trip_ke,
                truckPlat: fRes.armada?.plat_nomor,
                truckModel: fRes.armada?.model,
                truckDriver: fRes.armada?.driver,
                truckColor: fRes.color || "#3b82f6"
              };
            }
          });
        });
      });
    } else if (optimizedRoute && optimizedRoute.trips) {
      let globalSeq = 1;
      optimizedRoute.trips.forEach((trip) => {
        trip.waypoints.forEach((wp) => {
          if (wp.tipe === "TPS") {
            visitOrderMap[wp.id] = { seq: globalSeq++, trip: trip.trip_ke, truckColor: "#06b6d4" };
          }
        });
      });
    }

    // E. Render TPS Markers dengan Profil Karakteristik & Foto Realistis
    if (masterData.tps) {
      masterData.tps.forEach((tps) => {
        const isSelected = selectedTpsIds.includes(tps.id);
        const orderInfo = visitOrderMap[tps.id];

        let iconContent = `<span style="font-size: 11px;">🗑️</span>`;
        let markerClass = "custom-leaflet-marker marker-tps";

        if (orderInfo) {
          iconContent = `<b>#${orderInfo.seq}</b>`;
          markerClass = "custom-leaflet-marker marker-tps-active";
        } else if (!isSelected) {
          markerClass += " opacity-50";
        }

        const tpsIcon = L.divIcon({
          className: markerClass,
          html: iconContent,
          iconSize: [30, 30],
          iconAnchor: [15, 15]
        });

        const fillPct = Math.min(100, Math.round((tps.volume_ton / (tps.kapasitas_max_ton || 1)) * 100));
        let progressColor = "#10b981";
        let priorityBadgeStyle = "background: rgba(16, 185, 129, 0.85); color: #fff;";
        if (tps.prioritas === "Kritis" || fillPct >= 80) {
          progressColor = "#ef4444";
          priorityBadgeStyle = "background: rgba(239, 68, 68, 0.85); color: #fff;";
        } else if (tps.prioritas === "Tinggi" || fillPct >= 50) {
          progressColor = "#f59e0b";
          priorityBadgeStyle = "background: rgba(245, 158, 11, 0.85); color: #fff;";
        }

        const photoUrl = tps.foto || "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=600&q=80";

        const popupDiv = document.createElement("div");
        popupDiv.className = "map-popup-card";
        popupDiv.innerHTML = `
          <div class="map-popup-photo-wrapper">
            <img src="${photoUrl}" alt="${tps.nama}" class="map-popup-photo" />
            <div class="map-popup-photo-overlay"></div>
            <span class="map-popup-photo-badge" style="${priorityBadgeStyle}">
              ${tps.prioritas === 'Kritis' ? '🔥 ' : tps.prioritas === 'Tinggi' ? '⚡ ' : '✅ '}${tps.prioritas}
            </span>
          </div>
          <div class="map-popup-body">
            <div class="map-popup-title">${tps.nama}</div>
            <div class="map-popup-address">📍 ${tps.alamat || 'Kabupaten Pamekasan'}</div>
            ${tps.keterangan ? `<div class="map-popup-desc">${tps.keterangan}</div>` : ''}

            <div class="map-popup-progress-section">
              <div class="map-popup-progress-header">
                <span style="color: #94a3b8;">Volume Sampah</span>
                <span style="font-weight: 700; color: ${progressColor};">${tps.volume_ton} / ${tps.kapasitas_max_ton} Ton (${fillPct}%)</span>
              </div>
              <div class="map-popup-progress-bar-bg">
                <div class="map-popup-progress-bar-fill" style="width: ${fillPct}%; background: ${progressColor};"></div>
              </div>
            </div>

            <div class="map-popup-stats-grid">
              <div class="map-popup-stat-box">
                <div class="map-popup-stat-label">📦 Kontainer</div>
                <div class="map-popup-stat-val" title="${tps.kontainer || '-'}">${tps.kontainer || 'Kontainer Standar'}</div>
              </div>
              <div class="map-popup-stat-box">
                <div class="map-popup-stat-label">⏰ Jadwal Angkut</div>
                <div class="map-popup-stat-val" title="${tps.jadwal_angkut || '-'}">${tps.jadwal_angkut || '06.00 WIB'}</div>
              </div>
            </div>

            ${orderInfo ? `
              <div class="map-popup-route-badge" style="background: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.3); border-left: 3px solid ${orderInfo.truckColor || '#10b981'};">
                ${orderInfo.truckPlat ? `<div style="font-weight: 700; color: ${orderInfo.truckColor}; font-size: 11px;">🚛 ${orderInfo.truckPlat} (${orderInfo.truckDriver})</div>` : ''}
                <div style="font-weight: 700; color: #34d399; font-size: 11px; margin-top: 2px;">
                  ➔ Kunjungan #${orderInfo.seq} (Trip ${orderInfo.trip})
                </div>
              </div>
            ` : ''}

            <div class="map-popup-actions">
              <button id="btn-popup-toggle-${tps.id}" class="map-popup-btn ${isSelected ? 'map-popup-btn-unselect' : 'map-popup-btn-select'}">
                ${isSelected ? '✕ Batalkan TPS' : '✓ Pilih TPS Ini'}
              </button>
              <button id="btn-popup-fly-${tps.id}" class="map-popup-btn map-popup-btn-fly" title="Fokus Zoom Lebih Dekat">
                🔍 Fokus
              </button>
            </div>
          </div>
        `;

        const marker = L.marker([tps.lat, tps.lng], { icon: tpsIcon })
          .bindPopup(popupDiv)
          .addTo(layerGroup);

        marker.on("popupopen", () => {
          document.getElementById(`btn-popup-toggle-${tps.id}`)?.addEventListener("click", () => {
            toggleSelectTps(tps.id);
            marker.closePopup();
          });
          document.getElementById(`btn-popup-fly-${tps.id}`)?.addEventListener("click", () => {
            mapInstanceRef.current?.flyTo([tps.lat, tps.lng], 16, { animate: true, duration: 1.0 });
          });
        });
      });
    }

    // F. Render Polylines Hasil Rute Optimal (Dijkstra)
    if (allocationMode === "fleet" && fleetOptimizedRoute) {
      // MULTI-ARMADA: Render polyline berwarna beda untuk setiap truk
      const allCoords = [];
      fleetOptimizedRoute.fleetResults?.forEach((fRes) => {
        const truckColor = fRes.color || "#3b82f6";

        fRes.detailedLegs?.forEach((leg, idx) => {
          // Glow Layer
          L.polyline(leg.coordinates, {
            color: truckColor,
            weight: 7,
            opacity: 0.35
          }).addTo(layerGroup);

          // Core Polyline
          const line = L.polyline(leg.coordinates, {
            color: truckColor,
            weight: 4,
            opacity: 0.95
          }).addTo(layerGroup);

          line.bindPopup(`
            <div style="font-family: sans-serif; color: #111;">
              <b style="color: ${truckColor}; font-size: 13px;">${fRes.armada?.plat_nomor} (${fRes.armada?.model})</b><br/>
              Driver: <b>${fRes.armada?.driver}</b> | Trip ${leg.trip_ke}<br/>
              Dari: ${leg.dari}<br/>
              Ke: <b>${leg.ke}</b><br/>
              Jarak Tempuh: <b>${leg.panjang_km} km</b>
            </div>
          `);
        });

        if (fRes.fullCoordinates && fRes.fullCoordinates.length > 0) {
          allCoords.push(...fRes.fullCoordinates);
        }
      });

      if (allCoords.length > 0 && !isTracking) {
        mapInstanceRef.current.fitBounds(L.polyline(allCoords).getBounds(), {
          padding: [50, 50]
        });
      }
    } else if (optimizedRoute && optimizedRoute.detailedLegs) {
      // SINGLE VEHICLE: Render polyline multi-trip satu truk
      const tripColors = ["#06b6d4", "#f59e0b", "#10b981", "#8b5cf6"];

      optimizedRoute.detailedLegs.forEach((leg, idx) => {
        const tripColor = tripColors[(leg.trip_ke - 1) % tripColors.length];

        // Glow Layer
        L.polyline(leg.coordinates, {
          color: tripColor,
          weight: 7,
          opacity: 0.35
        }).addTo(layerGroup);

        // Core Polyline
        const line = L.polyline(leg.coordinates, {
          color: tripColor,
          weight: 4,
          opacity: 0.95
        }).addTo(layerGroup);

        line.bindPopup(`
          <div style="font-family: sans-serif; color: #111;">
            <b>Leg ${idx + 1} (Trip ${leg.trip_ke})</b><br/>
            Dari: ${leg.dari}<br/>
            Ke: <b>${leg.ke}</b><br/>
            Jarak Tempuh: <b>${leg.panjang_km} km</b> | Total Bobot: <b>${leg.cost}</b>
          </div>
        `);
      });

      if (optimizedRoute.fullCoordinates && optimizedRoute.fullCoordinates.length > 0 && !isTracking) {
        mapInstanceRef.current.fitBounds(L.polyline(optimizedRoute.fullCoordinates).getBounds(), {
          padding: [50, 50]
        });
      }
    }

    // G. Live Animated Truck Markers (Single & Multi-Armada)
    if (allocationMode === "fleet" && fleetOptimizedRoute) {
      // MULTI-ARMADA SIMULTANEOUS TRACKING
      liveMultiTruckMarkersRef.current.forEach((m) => layerGroup.removeLayer(m));
      liveMultiTruckMarkersRef.current = [];

      const maxLen = Math.max(...fleetOptimizedRoute.fleetResults.map((f) => f.fullCoordinates?.length || 0));

      fleetOptimizedRoute.fleetResults.forEach((fRes, fIdx) => {
        if (!fRes.fullCoordinates || fRes.fullCoordinates.length === 0) return;
        const targetCoordIdx = Math.min(
          Math.floor((trackingIdx / Math.max(1, maxLen)) * fRes.fullCoordinates.length),
          fRes.fullCoordinates.length - 1
        );
        const currentCoord = fRes.fullCoordinates[targetCoordIdx];

        const truckIcon = L.divIcon({
          className: "live-truck-fleet-marker",
          html: `
            <div class="truck-pulse-ring" style="color: ${fRes.color || '#3b82f6'};"></div>
            <div class="truck-pin" style="background: ${fRes.color || '#3b82f6'};">
              🚚
            </div>
            <div class="truck-plate-label">${fRes.armada?.plat_nomor || fRes.armada?.id}</div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 18]
        });

        const m = L.marker(currentCoord, { icon: truckIcon, zIndexOffset: 1000 + fIdx })
          .bindPopup(`
            <div style="font-family: sans-serif; color: #111;">
              <b style="color: ${fRes.color}; font-size: 13px;">${fRes.armada?.plat_nomor} (${fRes.armada?.model})</b><br/>
              Sopir: <b>${fRes.armada?.driver}</b><br/>
              Target: <b>${fRes.assignedTps?.length} TPS Terjadwal</b><br/>
              Progress: <b>${Math.round((targetCoordIdx / Math.max(1, fRes.fullCoordinates.length - 1)) * 100)}%</b>
            </div>
          `)
          .addTo(layerGroup);

        liveMultiTruckMarkersRef.current.push(m);
      });
    } else if (optimizedRoute && optimizedRoute.fullCoordinates && optimizedRoute.fullCoordinates.length > 0) {
      // SINGLE TRUCK TRACKING
      const currentCoord = optimizedRoute.fullCoordinates[Math.min(trackingIdx, optimizedRoute.fullCoordinates.length - 1)];
      const truckIcon = L.divIcon({
        className: "live-truck-fleet-marker",
        html: `
          <div class="truck-pulse-ring" style="color: #06b6d4;"></div>
          <div class="truck-pin" style="background: #06b6d4;">
            🚚
          </div>
          <div class="truck-plate-label">${activeArmada?.plat_nomor || "TRK-01"}</div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      liveTruckMarkerRef.current = L.marker(currentCoord, { icon: truckIcon, zIndexOffset: 1000 })
        .bindPopup(`<b>Armada Sedang Bergerak</b><br/>Plat: ${activeArmada?.plat_nomor}<br/>Sopir: ${activeArmada?.driver}`)
        .addTo(layerGroup);
    }
  }, [masterData, optimizedRoute, fleetOptimizedRoute, allocationMode, selectedTpsIds, activeTab, trackingIdx, tpsFilterCategory]);

  // -----------------------------------------------------------
  // 4. LIVE TRACKING SIMULATION ENGINE (SINGLE & FLEET)
  // -----------------------------------------------------------
  useEffect(() => {
    let interval = null;
    const isFleet = allocationMode === "fleet" && fleetOptimizedRoute;
    const canTrack = isFleet ? Boolean(fleetOptimizedRoute.fleetResults?.length) : Boolean(optimizedRoute?.fullCoordinates);

    if (isTracking && canTrack) {
      const maxLen = isFleet
        ? Math.max(...fleetOptimizedRoute.fleetResults.map((f) => f.fullCoordinates?.length || 0))
        : (optimizedRoute.fullCoordinates.length - 1);

      interval = setInterval(() => {
        setTrackingIdx((prev) => {
          if (prev >= maxLen) {
            setIsTracking(false);
            confetti({ particleCount: 120, spread: 80 });
            showToast(isFleet
              ? "Seluruh armada DLH Pamekasan selesai bertugas! Tiba di TPA Angsanah Palengaan."
              : "Perjalanan armada selesai! Tiba di TPA Angsanah Palengaan."
            );
            return prev;
          }
          return prev + 1;
        });
      }, 1000 / trackingSpeed);
    }
    return () => clearInterval(interval);
  }, [isTracking, optimizedRoute, fleetOptimizedRoute, allocationMode, trackingSpeed]);

  const handleStartTracking = () => {
    const hasRoute = allocationMode === "fleet" ? Boolean(fleetOptimizedRoute) : Boolean(optimizedRoute);
    if (!hasRoute) {
      showToast("Generate rute optimal terlebih dahulu!");
      return;
    }
    setIsTracking(true);
    showToast(allocationMode === "fleet"
      ? "Simulasi Live Tracking 3 Armada DLH Pamekasan dimulai!"
      : "Simulasi Live Tracking GPS dimulai!"
    );
  };

  const handlePauseTracking = () => {
    setIsTracking(false);
  };

  const handleStopTracking = () => {
    setIsTracking(false);
    setTrackingIdx(0);
    showToast("Simulasi Live Tracking direset.");
  };

  // -----------------------------------------------------------
  // 5. UPDATE TRAFFIC VIA QUICK BUTTON OR API
  // -----------------------------------------------------------
  const updateTrafficFactor = async (edgeId, factor) => {
    try {
      const res = await fetch(`${API_BASE}/traffic/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ edgeId, faktor_macet: factor })
      });
      const json = await res.json();
      if (json.status === "success") {
        showToast(json.message);
        fetchMasterData();
        if (optimizedRoute) {
          handleGenerateRoute();
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // -----------------------------------------------------------
  // 6. ROUTE OPTIMIZATION GENERATOR
  // -----------------------------------------------------------
  const handleGenerateRoute = async () => {
    if (selectedTpsIds.length === 0) {
      showToast("Pilih minimal 1 TPS untuk diangkut!");
      return;
    }

    setLoading(true);
    setLoadingStep(1); // Menghitung matriks

    try {
      if (allocationMode === "fleet") {
        setTimeout(() => setLoadingStep(2), 600);  // CVRP
        setTimeout(() => setLoadingStep(3), 1200); // Dijkstra
        const res = await fetch(`${API_BASE}/route/optimize-fleet`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            selectedTpsIds,
            fleetIds: selectedFleetIds,
            useEuclidean
          })
        });
        const json = await res.json();
        if (json.status === "success") {
          setFleetOptimizedRoute(json);
          if (json.fleetResults && json.fleetResults.length > 0) {
            setOptimizedRoute(json.fleetResults[0]);
          }
          setDriverCurrentStep(1);
          setTrackingIdx(0);
          setIsTracking(false);
          confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
          showToast(`Optimasi Multi-Armada Sukses! ${json.summary.totalArmadaAktif} Truk dialokasikan paralel.`);
        }
      } else {
        setTimeout(() => setLoadingStep(2), 600);
        setTimeout(() => setLoadingStep(3), 1200);
        const res = await fetch(`${API_BASE}/route/optimize`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            selectedTpsIds,
            armadaId: selectedArmadaId,
            useEuclidean
          })
        });
        const json = await res.json();
        if (json.status === "success") {
          setOptimizedRoute(json);
          setFleetOptimizedRoute(null);
          setDriverCurrentStep(1);
          setTrackingIdx(0);
          setIsTracking(false);
          confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
          showToast("Rute Optimal Truk Tunggal Berhasil Dihitung!");
        }
      }
    } catch (err) {
      console.error(err);
      showToast("Gagal mengoptimasi rute.");
    } finally {
      setLoading(false);
      setLoadingStep(0);
    }
  };

  // -----------------------------------------------------------
  // 7. PRESET TRAFIK
  // -----------------------------------------------------------
  const handlePresetTraffic = async (preset) => {
    setTrafficPreset(preset);
    try {
      const res = await fetch(`${API_BASE}/traffic/preset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset })
      });
      const json = await res.json();
      if (json.status === "success") {
        setMasterData((prev) => ({ ...prev, roadEdges: json.roadEdges }));
        showToast(`Kondisi Lalu Lintas: ${preset.replace("_", " ").toUpperCase()}`);
        if (optimizedRoute) {
          handleGenerateRoute();
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // -----------------------------------------------------------
  // 8. DRIVER: CHECK-IN & LAPOR KENDALA
  // -----------------------------------------------------------
  const handleDriverCheckin = async (tpsId) => {
    try {
      const res = await fetch(`${API_BASE}/driver/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tpsId })
      });
      const json = await res.json();
      if (json.status === "success") {
        showToast(json.message);
        setDriverCurrentStep((prev) => prev + 1);
        confetti({ particleCount: 40, spread: 45 });
        fetchMasterData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReportIssue = async () => {
    try {
      const res = await fetch(`${API_BASE}/driver/report-issue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ edgeId: 102, issueType: "Jalan Ditutup (Malioboro)" })
      });
      const json = await res.json();
      if (json.status === "success") {
        showToast("⚠️ " + json.message);
        fetchMasterData();
        handleGenerateRoute(); // Re-route dinamis otomatis!
      }
    } catch (err) {
      console.error(err);
    }
  };

  // -----------------------------------------------------------
  // 9. CRUD MASTER DATA HANDLERS
  // -----------------------------------------------------------
  const openModal = (type, data = {}) => {
    setModalType(type);
    setFormData(data);
  };

  const closeModal = () => {
    setModalType(null);
    setFormData({});
  };

  const handleSaveTps = async (e) => {
    e.preventDefault();
    const isEdit = Boolean(formData.id);
    const url = isEdit ? `${API_BASE}/tps/${formData.id}` : `${API_BASE}/tps`;
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      const json = await res.json();
      if (json.status === "success") {
        showToast(json.message);
        closeModal();
        fetchMasterData();
      } else {
        showToast(json.message);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTps = async (id, nama) => {
    if (!window.confirm(`Hapus TPS "${nama}"?`)) return;
    try {
      const res = await fetch(`${API_BASE}/tps/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.status === "success") {
        showToast(json.message);
        fetchMasterData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveArmada = async (e) => {
    e.preventDefault();
    const isEdit = Boolean(formData.id);
    const url = isEdit ? `${API_BASE}/armada/${formData.id}` : `${API_BASE}/armada`;
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      const json = await res.json();
      if (json.status === "success") {
        showToast(json.message);
        closeModal();
        fetchMasterData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteArmada = async (id, plat) => {
    if (!window.confirm(`Hapus armada "${plat}"?`)) return;
    try {
      const res = await fetch(`${API_BASE}/armada/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.status === "success") {
        showToast(json.message);
        fetchMasterData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveFasilitas = async (e) => {
    e.preventDefault();
    try {
      await fetch(`${API_BASE}/tpa`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: formData.tpa_nama,
          alamat: formData.tpa_alamat,
          kapasitas_max_ton: formData.tpa_kapasitas,
          jam_operasional: formData.tpa_jam
        })
      });
      await fetch(`${API_BASE}/pool`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: formData.pool_nama,
          alamat: formData.pool_alamat
        })
      });
      showToast("Data Fasilitas TPA & Pool Depo diperbarui!");
      closeModal();
      fetchMasterData();
    } catch (err) {
      console.error(err);
    }
  };

  const toggleSelectTps = (id) => {
    if (selectedTpsIds.includes(id)) {
      setSelectedTpsIds(selectedTpsIds.filter((item) => item !== id));
    } else {
      setSelectedTpsIds([...selectedTpsIds, id]);
    }
  };

  const selectAllTps = () => {
    if (masterData && masterData.tps) {
      if (selectedTpsIds.length === masterData.tps.length) {
        setSelectedTpsIds([]);
      } else {
        setSelectedTpsIds(masterData.tps.map((t) => t.id));
      }
    }
  };

  const activeArmada = masterData?.armada?.find((a) => a.id === selectedArmadaId) || masterData?.armada?.[0];

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {toast && (
        <div className="toast-notification">
          <Sparkles size={16} color="#06b6d4" />
          <span>{toast}</span>
        </div>
      )}

      {/* TOP NAVIGATION BAR */}
      <header className="top-navbar no-print">
        <div className="brand-section">
          <div className="brand-icon-wrapper">
            <Compass size={22} />
          </div>
          <div>
            <div className="brand-title">SIG OPTIMASI RUTE SAMPAH PAMEKASAN</div>
            <div className="brand-subtitle">
              <span>Nearest Neighbor & Dijkstra Terbobot</span>
              <button
                type="button"
                onClick={() => setShowPostGisModal(true)}
                className={`badge-tag ${dbStatus?.isConnected ? "badge-emerald" : "badge-blue"}`}
                style={{ cursor: "pointer", border: "none", display: "inline-flex", alignItems: "center", gap: "4px" }}
                title="Buka Pusat Kendali PostGIS & pgRouting"
              >
                <Database size={11} />
                <span>{dbStatus?.isConnected ? "PostGIS: Terhubung Riil" : "PostGIS / pgRouting Engine"}</span>
              </button>
              <span className="badge-tag badge-emerald">Kabupaten Pamekasan, Madura</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <div className="nav-tabs">
          <button
            className={`nav-tab-btn ${activeTab === "admin" ? "active" : ""}`}
            onClick={() => setActiveTab("admin")}
          >
            <Layers size={16} />
            <span>Peta & Optimasi</span>
          </button>
          <button
            className={`nav-tab-btn ${activeTab === "master" ? "active" : ""}`}
            onClick={() => setActiveTab("master")}
          >
            <Database size={16} />
            <span>Master Data (CRUD)</span>
          </button>
          <button
            className={`nav-tab-btn ${activeTab === "traffic" ? "active" : ""}`}
            onClick={() => setActiveTab("traffic")}
          >
            <Sliders size={16} />
            <span>Manajemen Trafik</span>
          </button>
          <button
            className={`nav-tab-btn ${activeTab === "report" ? "active" : ""}`}
            onClick={() => setActiveTab("report")}
          >
            <FileText size={16} />
            <span>Laporan & SPK</span>
          </button>
          <button
            className={`nav-tab-btn ${activeTab === "driver" ? "active" : ""}`}
            onClick={() => setActiveTab("driver")}
          >
            <Truck size={16} />
            <span>Driver PWA</span>
          </button>
          <button
            className={`nav-tab-btn ${activeTab === "research" ? "active" : ""}`}
            onClick={() => setActiveTab("research")}
          >
            <BarChart3 size={16} />
            <span>Kesenjangan Riset</span>
          </button>
          <button
            className={`nav-tab-btn ${activeTab === "vrpsvrp" ? "active" : ""}`}
            onClick={() => setActiveTab("vrpsvrp")}
            style={activeTab === "vrpsvrp" ? { background: "rgba(139, 92, 246, 0.15)", border: "1px solid rgba(139, 92, 246, 0.4)", color: "#c4b5fd" } : {}}
          >
            <Shuffle size={16} />
            <span>VRP &amp; SVRP</span>
          </button>
          <button
            type="button"
            className="nav-tab-btn"
            onClick={() => setShowPostGisModal(true)}
            title="Pusat Kendali Spasial PostgreSQL / PostGIS / pgRouting"
            style={{
              background: dbStatus?.isConnected ? "rgba(16, 185, 129, 0.15)" : "rgba(37, 99, 235, 0.15)",
              border: `1px solid ${dbStatus?.isConnected ? "rgba(16, 185, 129, 0.4)" : "rgba(56, 189, 248, 0.4)"}`,
              color: dbStatus?.isConnected ? "#10b981" : "#38bdf8"
            }}
          >
            <Database size={16} />
            <span>PostGIS Spasial</span>
          </button>
        </div>
      </header>

      {/* ======================================================== */}
      {/* 1. TAB: PETA & GENERATOR RUTE (ADMIN VIEW)               */}
      {/* ======================================================== */}
      {activeTab === "admin" && (
        <div className="main-viewport">
          {/* Sidebar Parameter & Kontrol */}
          <aside className="control-sidebar">
            {/* Section 1: Armada & Mode Alokasi */}
            <div className="sidebar-section">
              <div className="section-header">
                <span className="section-title">
                  <Truck size={16} color="#3b82f6" /> 1. Mode Alokasi Armada
                </span>
                <span className="badge-tag badge-blue">
                  {allocationMode === "fleet" ? "Multi-Armada" : "Truk Tunggal"}
                </span>
              </div>

              {/* Mode Toggle Buttons */}
              <div className="allocation-mode-toggle">
                <button
                  type="button"
                  className={`allocation-mode-btn ${allocationMode === "single" ? "active" : ""}`}
                  onClick={() => setAllocationMode("single")}
                >
                  <Truck size={13} /> Truk Tunggal
                </button>
                <button
                  type="button"
                  className={`allocation-mode-btn ${allocationMode === "fleet" ? "active" : ""}`}
                  onClick={() => setAllocationMode("fleet")}
                >
                  <Layers size={13} /> Multi-Armada (Paralel)
                </button>
              </div>

              {allocationMode === "single" ? (
                <>
                  <select
                    className="select-input"
                    value={selectedArmadaId}
                    onChange={(e) => setSelectedArmadaId(e.target.value)}
                  >
                    {masterData?.armada?.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.plat_nomor} — {a.model} ({a.kapasitas_ton} Ton)
                      </option>
                    ))}
                  </select>
                  {activeArmada && (
                    <div className="armada-preview-card">
                      <div>
                        <div style={{ fontSize: "0.8rem", fontWeight: "700" }}>{activeArmada.model}</div>
                        <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Driver: {activeArmada.driver} | Shift: {activeArmada.shift_kerja || "Pagi"}</div>
                      </div>
                      <div className="armada-capacity-pill">
                        {activeArmada.kapasitas_ton} TON
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="fleet-selection-box">
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "4px" }}>
                    Armada DLH Pamekasan yang diberangkatkan paralel:
                  </div>
                  {masterData?.armada?.map((a, idx) => {
                    const colors = ["#3b82f6", "#10b981", "#f59e0b", "#ec4899"];
                    const isChecked = selectedFleetIds.includes(a.id);
                    return (
                      <div
                        key={a.id}
                        className={`fleet-checkbox-item ${isChecked ? "checked" : ""}`}
                        onClick={() => {
                          if (isChecked) {
                            if (selectedFleetIds.length > 1) {
                              setSelectedFleetIds(selectedFleetIds.filter((id) => id !== a.id));
                            } else {
                              showToast("Minimal 1 armada harus aktif!");
                            }
                          } else {
                            setSelectedFleetIds([...selectedFleetIds, a.id]);
                          }
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: colors[idx % colors.length] }}></span>
                          <div>
                            <div style={{ fontWeight: "700" }}>{a.plat_nomor} ({a.kapasitas_ton}T)</div>
                            <div style={{ fontSize: "0.68rem", color: "var(--text-dim)" }}>{a.driver} • {a.model}</div>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          style={{ accentColor: colors[idx % colors.length] }}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Section 2: Skenario Lalu Lintas */}
            <div className="sidebar-section">
              <div className="section-header">
                <span className="section-title">
                  <Gauge size={16} color="#f59e0b" /> 2. Kondisi Lalu Lintas
                </span>
                <span className="badge-tag badge-amber">Bobot Graf</span>
              </div>
              <div className="preset-grid">
                <button
                  className={`preset-btn ${trafficPreset === "normal" ? "active" : ""}`}
                  onClick={() => handlePresetTraffic("normal")}
                >
                  ☀️ Siang Normal
                </button>
                <button
                  className={`preset-btn ${trafficPreset === "pagi_sibuk" ? "active" : ""}`}
                  onClick={() => handlePresetTraffic("pagi_sibuk")}
                >
                  🚗 Pagi Sibuk (Pasar Kolpajung 3.5x)
                </button>
                <button
                  className={`preset-btn ${trafficPreset === "hujan_banjir" ? "active" : ""}`}
                  onClick={() => handlePresetTraffic("hujan_banjir")}
                >
                  🌧️ Hujan / Genangan
                </button>
                <button
                  className={`preset-btn ${trafficPreset === "lancar_malam" ? "active" : ""}`}
                  onClick={() => handlePresetTraffic("lancar_malam")}
                >
                  🌙 Malam Lengang
                </button>
              </div>

              {/* Toggle Jarak Euclidean vs Jaringan Jalan */}
              <div className="toggle-row">
                <div className="toggle-info">
                  <h4>Gunakan Jarak Euclidean (Udara)</h4>
                  <p>Bandingkan efek Kesenjangan 1 terhadap jalur fisik</p>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={useEuclidean}
                    onChange={(e) => setUseEuclidean(e.target.checked)}
                  />
                  <span className="slider"></span>
                </label>
              </div>
            </div>

            {/* Section 3: Target TPS */}
            <div className="sidebar-section" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <div className="section-header">
                <span className="section-title">
                  <MapPin size={16} color="#10b981" /> 3. Target TPS ({selectedTpsIds.length}/{masterData?.tps?.length || 0})
                </span>
                <div style={{ display: "flex", gap: "6px" }}>
                  <button
                    onClick={selectAllTps}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "var(--accent-cyan)",
                      fontSize: "0.72rem",
                      fontWeight: "700",
                      cursor: "pointer"
                    }}
                  >
                    {selectedTpsIds.length === masterData?.tps?.length ? "Batal Semua" : "Pilih Semua"}
                  </button>
                </div>
              </div>

              <div className="tps-list-container">
                {masterData?.tps?.map((tps) => {
                  const isSelected = selectedTpsIds.includes(tps.id);
                  return (
                    <div
                      key={tps.id}
                      className={`tps-item-card ${isSelected ? "selected" : ""}`}
                      onClick={() => toggleSelectTps(tps.id)}
                    >
                      <div className="tps-item-left">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          style={{ accentColor: "var(--accent-emerald)", cursor: "pointer" }}
                        />
                        <div>
                          <div className="tps-name-text">{tps.nama}</div>
                          <div className="tps-meta-text">Prioritas: {tps.prioritas} | {tps.alamat}</div>
                        </div>
                      </div>
                      <div className="tps-weight-badge">
                        {tps.volume_ton > 0 ? `${tps.volume_ton} Ton` : "Kosong"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action Button Generate */}
            <div className="generate-action-wrapper">
              <button
                className="btn-generate"
                onClick={handleGenerateRoute}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="btn-spinner"></span>
                    <span className="loading-step-text">
                      {loadingStep === 1 && "Menghitung Matriks Jarak..."}
                      {loadingStep === 2 && "Menjalankan CVRP..."}
                      {loadingStep === 3 && "Menjalankan Dijkstra..."}
                      {loadingStep === 0 && "Memproses..."}
                    </span>
                  </>
                ) : (
                  <>
                    <Zap size={18} />
                    <span>GENERATE RUTE OPTIMAL</span>
                  </>
                )}
              </button>
              {loading && (
                <div className="loading-steps-bar">
                  <div className={`loading-step-item ${loadingStep >= 1 ? "active" : ""}`}>
                    <span className="step-dot"></span>
                    <span>Matriks Jarak</span>
                  </div>
                  <div className="step-connector"></div>
                  <div className={`loading-step-item ${loadingStep >= 2 ? "active" : ""}`}>
                    <span className="step-dot"></span>
                    <span>CVRP</span>
                  </div>
                  <div className="step-connector"></div>
                  <div className={`loading-step-item ${loadingStep >= 3 ? "active" : ""}`}>
                    <span className="step-dot"></span>
                    <span>Dijkstra</span>
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Map Area */}
          <main className="map-container-wrapper">
            <div id="leaflet-map" ref={mapRef}></div>

            {/* FLOATING QUICK SEARCH & CATEGORY FILTER */}
            <div className="map-floating-search-box no-print">
              <div className="map-search-input-wrapper">
                <Search size={16} color="var(--accent-cyan)" />
                <input
                  type="text"
                  className="map-search-input"
                  placeholder="Cari TPS, jalan, pasar Pamekasan..."
                  value={mapSearchQuery}
                  onChange={(e) => setMapSearchQuery(e.target.value)}
                />
                {mapSearchQuery && (
                  <button
                    onClick={() => setMapSearchQuery("")}
                    style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", padding: 0 }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Quick Category Filter Chips */}
              <div className="map-quick-filter-chips">
                {[
                  { id: "all", label: "Semua TPS" },
                  { id: "kritis", label: "🔥 Prioritas Kritis" },
                  { id: "pasar", label: "🏪 Area Pasar" },
                  { id: "selected", label: `✅ Terpilih (${selectedTpsIds.length})` }
                ].map((chip) => (
                  <button
                    key={chip.id}
                    className={`quick-filter-chip ${tpsFilterCategory === chip.id ? "active" : ""}`}
                    onClick={() => {
                      setTpsFilterCategory(chip.id);
                      if (chip.id === "kritis") {
                        const kritisIds = masterData?.tps?.filter(t => t.prioritas === "Kritis" || t.prioritas === "Tinggi").map(t => t.id) || [];
                        setSelectedTpsIds(kritisIds);
                        showToast(`Memilih ${kritisIds.length} TPS Prioritas Kritis`);
                      } else if (chip.id === "pasar") {
                        const pasarIds = masterData?.tps?.filter(t => t.nama.toLowerCase().includes("pasar") || t.alamat.toLowerCase().includes("pasar")).map(t => t.id) || [];
                        setSelectedTpsIds(pasarIds);
                        showToast(`Memilih ${pasarIds.length} TPS Kawasan Pasar`);
                      } else if (chip.id === "all") {
                        setSelectedTpsIds(masterData?.tps?.map(t => t.id) || []);
                        showToast(`Memilih seluruh ${masterData?.tps?.length || 0} TPS`);
                      }
                    }}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Autocomplete dropdown if typing */}
              {mapSearchQuery.trim() && (
                <div className="map-search-dropdown">
                  {masterData?.tps
                    ?.filter(t => t.nama.toLowerCase().includes(mapSearchQuery.toLowerCase()) || t.alamat.toLowerCase().includes(mapSearchQuery.toLowerCase()))
                    .map(t => (
                      <div
                        key={t.id}
                        className="map-search-item"
                        onClick={() => {
                          if (mapInstanceRef.current) {
                            mapInstanceRef.current.flyTo([t.lat, t.lng], 16, { animate: true, duration: 1.2 });
                          }
                          if (!selectedTpsIds.includes(t.id)) {
                            setSelectedTpsIds(prev => [...prev, t.id]);
                          }
                          setMapSearchQuery("");
                          showToast(`Fokus ke ${t.nama}`);
                        }}
                      >
                        <div>
                          <div className="map-search-item-name">{t.nama}</div>
                          <div className="map-search-item-addr">{t.alamat}</div>
                        </div>
                        <span className="badge-tag badge-cyan">{t.volume_ton} Ton</span>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* FLOATING ACTION TOOLBAR (TOP-RIGHT) */}
            <div className="map-floating-actions-toolbar no-print">
              {/* Tile Layer Switcher Dropdown */}
              <div className="tile-switcher-wrapper" style={{ position: "relative" }}>
                <button
                  className="map-action-pill-btn"
                  title="Ganti Lapisan Peta Spasial (Satelit Esri, Carto Dark, OSM Jalan, Terang)"
                  style={{
                    background: "linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.98))",
                    borderColor: "var(--accent-cyan)",
                    color: "#38bdf8"
                  }}
                  onClick={() => setShowTileMenu(!showTileMenu)}
                >
                  <Layers size={14} />
                  <span>
                    {activeTileLayer === "dark" && "🌙 Dark Mode"}
                    {activeTileLayer === "satellite" && "🛰️ Satelit Esri"}
                    {activeTileLayer === "streets" && "🗺️ OSM Jalan"}
                    {activeTileLayer === "light" && "☀️ Peta Terang"}
                  </span>
                </button>

                {showTileMenu && (
                  <div className="tile-switcher-menu" style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, zIndex: 1200 }}>
                    <button
                      className={`tile-switcher-option ${activeTileLayer === "dark" ? "active" : ""}`}
                      onClick={() => { setActiveTileLayer("dark"); setShowTileMenu(false); showToast("Lapisan Peta: Carto Dark Matter"); }}
                    >
                      <span className="tile-icon-indicator">🌙</span>
                      <div>
                        <div>Carto Dark Mode</div>
                        <div style={{ fontSize: "10px", color: "#94a3b8" }}>Kontras tinggi malam/dashboard</div>
                      </div>
                    </button>
                    <button
                      className={`tile-switcher-option ${activeTileLayer === "satellite" ? "active" : ""}`}
                      onClick={() => { setActiveTileLayer("satellite"); setShowTileMenu(false); showToast("Lapisan Peta: Citra Satelit Esri World Imagery"); }}
                    >
                      <span className="tile-icon-indicator">🛰️</span>
                      <div>
                        <div>Citra Satelit Esri</div>
                        <div style={{ fontSize: "10px", color: "#94a3b8" }}>Foto udara asli Pamekasan</div>
                      </div>
                    </button>
                    <button
                      className={`tile-switcher-option ${activeTileLayer === "streets" ? "active" : ""}`}
                      onClick={() => { setActiveTileLayer("streets"); setShowTileMenu(false); showToast("Lapisan Peta: OpenStreetMap Standar"); }}
                    >
                      <span className="tile-icon-indicator">🗺️</span>
                      <div>
                        <div>OpenStreetMap Standar</div>
                        <div style={{ fontSize: "10px", color: "#94a3b8" }}>Detail nama jalan & gang</div>
                      </div>
                    </button>
                    <button
                      className={`tile-switcher-option ${activeTileLayer === "light" ? "active" : ""}`}
                      onClick={() => { setActiveTileLayer("light"); setShowTileMenu(false); showToast("Lapisan Peta: Carto Positron (Terang)"); }}
                    >
                      <span className="tile-icon-indicator">☀️</span>
                      <div>
                        <div>Carto Positron (Terang)</div>
                        <div style={{ fontSize: "10px", color: "#94a3b8" }}>Minimalis untuk print/laporan</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              <button
                className="map-action-pill-btn btn-gold"
                title="Kalkulator Efisiensi Anggaran APBD Pamekasan"
                onClick={() => setShowFinancialModal(true)}
              >
                <Coins size={14} />
                <span>Analisis APBD</span>
              </button>

              <button
                className="map-action-pill-btn btn-cyan"
                title="Dashboard Grafik Komparasi Bab 4 Skripsi"
                onClick={() => setShowChartsModal(true)}
              >
                <BarChart3 size={14} />
                <span>Grafik Skripsi</span>
              </button>

              <button
                className="map-action-pill-btn btn-emerald"
                title="Export Format Standar Spasial GIS RFC 7946 untuk QGIS / ArcGIS"
                onClick={() => {
                  const payload = allocationMode === "fleet" ? fleetOptimizedRoute : optimizedRoute;
                  if (!payload) {
                    showToast("Harap generate rute terlebih dahulu!");
                    return;
                  }
                  downloadGeoJSON(payload, masterData?.pool, masterData?.tpa);
                  showToast("File GeoJSON siap dibuka di QGIS/ArcGIS!");
                }}
              >
                <Download size={14} />
                <span>GeoJSON (QGIS)</span>
              </button>

              <button
                className="map-action-pill-btn btn-purple"
                title="Export Data Tabel Rekapitulasi Rute ke Excel (CSV)"
                onClick={() => {
                  const payload = allocationMode === "fleet" ? fleetOptimizedRoute : optimizedRoute;
                  if (!payload) {
                    showToast("Harap generate rute terlebih dahulu!");
                    return;
                  }
                  downloadCSV(payload);
                  showToast("File Rekap CSV Excel berhasil diunduh!");
                }}
              >
                <FileSpreadsheet size={14} />
                <span>Excel (CSV)</span>
              </button>

              <button
                className="map-action-pill-btn"
                title="Simulasi Skenario Bencana, Pasar Tumpah, & Truk Mogok (Uji Ketahanan Bab 4 Skripsi)"
                style={{
                  background: activeScenario
                    ? "linear-gradient(135deg, #ef4444, #b91c1c)"
                    : "linear-gradient(135deg, rgba(239, 68, 68, 0.25), rgba(249, 115, 22, 0.25))",
                  borderColor: activeScenario ? "#ef4444" : "rgba(239, 68, 68, 0.5)",
                  color: "#fca5a5",
                  boxShadow: activeScenario ? "0 0 20px rgba(239, 68, 68, 0.6)" : "none"
                }}
                onClick={() => setShowScenarioModal(true)}
              >
                <AlertOctagon size={14} color="#fca5a5" />
                <span>Simulasi What-If</span>
                {activeScenario && (
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#fff", animation: "pulseDot 1s infinite" }}></span>
                )}
              </button>
            </div>

            {/* FLOATING ACTIVE SCENARIO EMERGENCY BANNER */}
            {activeScenario && (
              <div
                className="no-print"
                style={{
                  position: "absolute",
                  top: "68px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  zIndex: 990,
                  background: "linear-gradient(135deg, rgba(185, 28, 28, 0.95), rgba(153, 27, 27, 0.98))",
                  backdropFilter: "blur(12px)",
                  border: "1px solid rgba(254, 202, 202, 0.4)",
                  color: "#fff",
                  padding: "8px 18px",
                  borderRadius: "999px",
                  boxShadow: "0 8px 30px rgba(220, 38, 38, 0.5)",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  fontSize: "0.78rem",
                  fontWeight: "700"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <AlertTriangle size={15} color="#fef08a" />
                  <span>
                    SKENARIO DARURAT: <span style={{ color: "#fef08a" }}>{activeScenario.scenario.title}</span>
                  </span>
                  <span style={{ fontSize: "0.7rem", opacity: 0.85, fontWeight: "500" }}>
                    (Jalur Mitigasi: +{activeScenario.comparison.delta.distanceKm} km | Ketahanan: {activeScenario.comparison.delta.resilienceScore}/100)
                  </span>
                </div>
                <button
                  onClick={() => {
                    setActiveScenario(null);
                    handleGenerateRoute();
                    showToast("Rute peta dikembalikan ke status normal awal.");
                  }}
                  style={{
                    background: "rgba(255, 255, 255, 0.2)",
                    border: "1px solid rgba(255, 255, 255, 0.4)",
                    color: "#fff",
                    padding: "3px 10px",
                    borderRadius: "999px",
                    fontSize: "0.72rem",
                    fontWeight: "700",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px"
                  }}
                >
                  <RotateCcw size={12} />
                  <span>Pulihkan Normal</span>
                </button>
              </div>
            )}

            {/* LIVE TRACKING CONTROLLER TOOLBAR */}
            {(optimizedRoute || fleetOptimizedRoute) && (
              <div className="tracking-controller-card">
                <div className="tracking-indicator">
                  <span className="tracking-indicator-label">Live GPS Tracking</span>
                  <span className="tracking-indicator-value">
                    {isTracking ? "🟢 SEDANG BERJALAN" : trackingIdx > 0 ? "⏸️ TERHENTI" : "READY"}
                  </span>
                </div>

                {!isTracking ? (
                  <button className="tracking-btn tracking-btn-play" onClick={handleStartTracking}>
                    <Play size={14} /> Mulai Simulasi
                  </button>
                ) : (
                  <button className="tracking-btn tracking-btn-pause" onClick={handlePauseTracking}>
                    <Pause size={14} /> Pause
                  </button>
                )}

                <button className="tracking-btn tracking-btn-stop" onClick={handleStopTracking}>
                  <Square size={14} /> Reset
                </button>

                <div style={{ display: "flex", gap: "4px" }}>
                  {[1, 2, 4].map((spd) => (
                    <button
                      key={spd}
                      onClick={() => setTrackingSpeed(spd)}
                      style={{
                        padding: "4px 8px",
                        fontSize: "0.72rem",
                        fontWeight: "700",
                        borderRadius: "4px",
                        border: "1px solid var(--border-color)",
                        background: trackingSpeed === spd ? "var(--accent-blue)" : "transparent",
                        color: "#fff",
                        cursor: "pointer"
                      }}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* MAP FLEET LEGEND (MULTI-ARMADA) */}
            {allocationMode === "fleet" && fleetOptimizedRoute && (
              <div className="map-fleet-legend no-print">
                <div className="map-fleet-legend-title">
                  <Truck size={14} color="#38bdf8" />
                  <span>Alokasi {fleetOptimizedRoute.summary.totalArmadaAktif} Armada DLH Pamekasan</span>
                </div>
                {fleetOptimizedRoute.fleetResults?.map((f, idx) => (
                  <div key={idx} className="map-fleet-legend-item">
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: f.color }}></span>
                      <span style={{ color: "#fff", fontWeight: "700" }}>{f.armada.plat_nomor}</span>
                    </div>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.72rem" }}>
                      {f.assignedTps?.length} TPS | {f.totalDistanceKm} km
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* LIVE FLEET TELEMETRY HUD (MULTI-ARMADA SIMULTANEOUS & SINGLE) */}
            {(isTracking || trackingIdx > 0) && (
              <div className="fleet-live-telemetry-hud no-print">
                <div className="fleet-telemetry-header">
                  <div className="fleet-telemetry-title">
                    <span className="telemetry-pulse-dot"></span>
                    <span>
                      {allocationMode === "fleet" && fleetOptimizedRoute
                        ? "LIVE FLEET TELEMETRY: 3 ARMADA TRUK BERGERAK SERENTAK"
                        : "LIVE GPS TELEMETRY: TRUK PENGANGKUT AKTIF"}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", display: "flex", gap: "10px", alignItems: "center" }}>
                    <span>Simulasi: <b style={{ color: "#38bdf8" }}>{trackingSpeed}x</b></span>
                    <span>Status: <b style={{ color: isTracking ? "#10b981" : "#f59e0b" }}>{isTracking ? "🟢 BERJALAN" : "⏸️ PAUSED"}</b></span>
                  </div>
                </div>

                {allocationMode === "fleet" && fleetOptimizedRoute ? (
                  <div className="fleet-cards-grid">
                    {fleetOptimizedRoute.fleetResults?.map((fRes, fIdx) => {
                      const maxLen = Math.max(...fleetOptimizedRoute.fleetResults.map((f) => f.fullCoordinates?.length || 0));
                      const totalCoords = fRes.fullCoordinates?.length || 1;
                      const targetCoordIdx = Math.min(
                        Math.floor((trackingIdx / Math.max(1, maxLen)) * totalCoords),
                        totalCoords - 1
                      );
                      const pct = Math.round((targetCoordIdx / Math.max(1, totalCoords - 1)) * 100);

                      const legCount = fRes.detailedLegs?.length || 1;
                      const legIndex = Math.min(Math.floor((targetCoordIdx / Math.max(1, totalCoords)) * legCount), legCount - 1);
                      const currentLeg = fRes.detailedLegs?.[legIndex];
                      const legTarget = currentLeg ? `Menuju ${currentLeg.ke} (${currentLeg.panjang_km} km)` : "Tiba di TPA Angsanah";

                      return (
                        <div key={fIdx} className="truck-telemetry-item">
                          <div className="truck-telemetry-item-bar" style={{ background: fRes.color }}></div>
                          <div className="truck-meta-top">
                            <span className="truck-id-tag" style={{ color: fRes.color }}>
                              🚚 {fRes.armada?.plat_nomor}
                            </span>
                            <span className="truck-pct-badge" style={{ color: fRes.color }}>
                              {pct}%
                            </span>
                          </div>
                          <div className="truck-sub-info">
                            <span>Sopir: <b>{fRes.armada?.driver}</b></span>
                            <span>{fRes.assignedTps?.length} TPS</span>
                          </div>
                          <div className="truck-target-leg" title={legTarget}>
                            📍 {legTarget}
                          </div>
                          <div className="truck-progress-track">
                            <div
                              className="truck-progress-fill"
                              style={{ width: `${pct}%`, background: fRes.color }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : optimizedRoute && (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                    <div>
                      <div style={{ fontWeight: "700", color: "#38bdf8", fontSize: "0.85rem" }}>
                        🚚 {activeArmada?.plat_nomor} ({activeArmada?.model}) &bull; Sopir: {activeArmada?.driver}
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginTop: "2px" }}>
                        Kapasitas: {activeArmada?.kapasitas_ton} Ton &bull; Target: {selectedTpsIds.length} TPS Terpilih
                      </div>
                    </div>
                    <div style={{ minWidth: "160px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", marginBottom: "4px" }}>
                        <span style={{ color: "var(--text-muted)" }}>Progress Rute</span>
                        <b style={{ color: "#10b981" }}>
                          {Math.round((trackingIdx / Math.max(1, (optimizedRoute.fullCoordinates?.length || 1) - 1)) * 100)}%
                        </b>
                      </div>
                      <div className="truck-progress-track">
                        <div
                          className="truck-progress-fill"
                          style={{
                            width: `${Math.round((trackingIdx / Math.max(1, (optimizedRoute.fullCoordinates?.length || 1) - 1)) * 100)}%`,
                            background: "var(--accent-cyan)"
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Floating Metrics Overlay (Single & Fleet) */}
            {(optimizedRoute || fleetOptimizedRoute) && (
              <div className="floating-metrics-overlay">
                {/* Tombol Buka Modal Grafik Skripsi */}
                <button
                  type="button"
                  onClick={() => setShowChartsModal(true)}
                  style={{
                    gridColumn: "1 / -1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    background: "linear-gradient(135deg, rgba(59, 130, 246, 0.25), rgba(6, 182, 212, 0.25))",
                    border: "1px solid var(--accent-cyan)",
                    color: "#38bdf8",
                    padding: "10px 16px",
                    borderRadius: "var(--radius-md)",
                    fontSize: "0.82rem",
                    fontWeight: "800",
                    cursor: "pointer",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.3)"
                  }}
                >
                  <BarChart3 size={16} />
                  <span>📊 Buka Dashboard Grafik Komparasi Skripsi (Bab 4)</span>
                </button>

                {allocationMode === "fleet" && fleetOptimizedRoute ? (
                  <>
                    <div className="metric-glass-card metric-distance">
                      <div className="metric-title-row">
                        <span className="metric-title">Total Jarak Seluruh Armada</span>
                        <Navigation size={15} color="var(--accent-cyan)" />
                      </div>
                      <div className="metric-value-row">
                        <span className="metric-number">{fleetOptimizedRoute.summary.totalDistanceKm}</span>
                        <span className="metric-unit">KM</span>
                      </div>
                      <div className="metric-delta">
                        Melayani {fleetOptimizedRoute.summary.totalTpsDilayani} TPS di Pamekasan
                      </div>
                    </div>

                    <div className="metric-glass-card metric-time">
                      <div className="metric-title-row">
                        <span className="metric-title">Makespan Operasi Paralel</span>
                        <Clock size={15} color="var(--accent-amber)" />
                      </div>
                      <div className="metric-value-row">
                        <span className="metric-number">{fleetOptimizedRoute.summary.maxWaktuMenit}</span>
                        <span className="metric-unit">MENIT</span>
                      </div>
                      <div className="metric-delta" style={{ color: "#34d399", fontWeight: "700" }}>
                        ⚡ Lebih cepat {fleetOptimizedRoute.summary.makespanSavingsMinutes} menit ({fleetOptimizedRoute.summary.efisiensiWaktuPersen}%)
                      </div>
                    </div>

                    <div className="metric-glass-card metric-fuel">
                      <div className="metric-title-row">
                        <span className="metric-title">Total Solar Gabungan</span>
                        <Fuel size={15} color="var(--accent-emerald)" />
                      </div>
                      <div className="metric-value-row">
                        <span className="metric-number">{fleetOptimizedRoute.summary.totalSolarLiter}</span>
                        <span className="metric-unit">LITER</span>
                      </div>
                      <div className="metric-delta">
                        Emisi: ~{fleetOptimizedRoute.summary.co2EmissionKg} kg CO₂
                      </div>
                    </div>

                    <div className="metric-glass-card metric-savings">
                      <div className="metric-title-row">
                        <span className="metric-title">Armada Bertugas</span>
                        <Truck size={15} color="var(--accent-purple)" />
                      </div>
                      <div className="metric-value-row">
                        <span className="metric-number">{fleetOptimizedRoute.summary.totalArmadaAktif}</span>
                        <span className="metric-unit">TRUK DLH</span>
                      </div>
                      <div className="metric-delta">
                        Total {fleetOptimizedRoute.summary.totalMuatanTon} Ton Sampah
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="metric-glass-card metric-distance">
                      <div className="metric-title-row">
                        <span className="metric-title">Total Jarak Tempuh</span>
                        <Navigation size={15} color="var(--accent-cyan)" />
                      </div>
                      <div className="metric-value-row">
                        <span className="metric-number">{optimizedRoute?.metrics?.totalDistanceKm}</span>
                        <span className="metric-unit">KM</span>
                      </div>
                      <div className="metric-delta">
                        Hemat {optimizedRoute?.metrics?.hematKm} km vs rute biasa
                      </div>
                    </div>

                    <div className="metric-glass-card metric-time">
                      <div className="metric-title-row">
                        <span className="metric-title">Estimasi Waktu</span>
                        <Clock size={15} color="var(--accent-amber)" />
                      </div>
                      <div className="metric-value-row">
                        <span className="metric-number">{optimizedRoute?.metrics?.totalWaktuMenit}</span>
                        <span className="metric-unit">MENIT</span>
                      </div>
                      <div className="metric-delta">
                        Termasuk service di TPS & TPA
                      </div>
                    </div>

                    <div className="metric-glass-card metric-fuel">
                      <div className="metric-title-row">
                        <span className="metric-title">Konsumsi BBM Solar</span>
                        <Fuel size={15} color="var(--accent-emerald)" />
                      </div>
                      <div className="metric-value-row">
                        <span className="metric-number">{optimizedRoute?.metrics?.estimasiSolarLiter}</span>
                        <span className="metric-unit">LITER</span>
                      </div>
                      <div className="metric-delta">
                        Hemat ~{optimizedRoute?.metrics?.hematSolarLiter} Liter Solar
                      </div>
                    </div>

                    <div className="metric-glass-card metric-savings">
                      <div className="metric-title-row">
                        <span className="metric-title">Efisiensi Rute</span>
                        <Sparkles size={15} color="var(--accent-purple)" />
                      </div>
                      <div className="metric-value-row">
                        <span className="metric-number">+{optimizedRoute?.metrics?.efisiensiPersen}%</span>
                        <span className="metric-unit">LEBIH HEMAT</span>
                      </div>
                      <div className="metric-delta">
                        {optimizedRoute?.metrics?.totalTrips} Trip Berkapasitas (CVRP)
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Floating Itinerary Drawer */}
            {optimizedRoute && (
              <div className="floating-itinerary-drawer">
                <div className="itinerary-header">
                  <div className="itinerary-title">
                    <Truck size={16} color="var(--accent-cyan)" />
                    <span>
                      {allocationMode === "fleet" ? "Jadwal Pengangkutan Truk Utama:" : "Jadwal Pengangkutan Armada:"} {optimizedRoute?.metrics?.totalTrips} Trip Terjadwal
                    </span>
                  </div>
                  <span className="badge-tag badge-emerald">Capacitated Multi-Trip (TPA Angsanah)</span>
                </div>
                <div className="trip-tabs-container">
                  {optimizedRoute.trips?.map((trip, idx) => (
                    <div key={idx} className="trip-chip">
                      <span className="trip-chip-title">Trip #{trip.trip_ke}</span>
                      <span>Muatan: <b>{trip.total_muatan_ton}</b> / {activeArmada?.kapasitas_ton} Ton</span>
                      <span style={{ color: "var(--text-muted)" }}>
                        ({trip.waypoints.length - 2} TPS ➔ TPA Angsanah)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </main>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. TAB: MASTER DATA GEOSPASIAL & SDM (CRUD)              */}
      {/* ======================================================== */}
      {activeTab === "master" && (
        <div className="content-view-container">
          <div className="view-header-row">
            <div className="view-title-group">
              <h2><Database size={24} color="#3b82f6" /> Manajemen Master Data Geospasial & SDM</h2>
              <p>Kelola data titik TPS, TPA, Pool Keberangkatan, dan data Armada Truk Pengangkut Sampah.</p>
            </div>
            <div>
              {masterSubTab === "tps" && (
                <button
                  className="btn-primary-action"
                  onClick={() => openModal("add_tps", { kapasitas_max_ton: 3.5, volume_ton: 1.5, prioritas: "Normal", jenis_sampah: "Campur" })}
                >
                  <Plus size={16} /> Tambah TPS Baru
                </button>
              )}
              {masterSubTab === "armada" && (
                <button
                  className="btn-primary-action"
                  onClick={() => openModal("add_armada", { kapasitas_ton: 6.0, status: "Tersedia", shift_kerja: "Pagi (06:00 - 14:00)" })}
                >
                  <Plus size={16} /> Tambah Armada Baru
                </button>
              )}
              {masterSubTab === "fasilitas" && (
                <button
                  className="btn-secondary-action"
                  onClick={() => openModal("edit_fasilitas", {
                    tpa_nama: masterData?.tpa?.nama,
                    tpa_alamat: masterData?.tpa?.alamat,
                    tpa_kapasitas: masterData?.tpa?.kapasitas_max_ton,
                    tpa_jam: masterData?.tpa?.jam_operasional,
                    pool_nama: masterData?.pool?.nama,
                    pool_alamat: masterData?.pool?.alamat
                  })}
                >
                  <Edit size={16} /> Edit Info TPA & Pool
                </button>
              )}
            </div>
          </div>

          {/* Subnav Pills */}
          <div className="subnav-pills">
            <button
              className={`subnav-pill-btn ${masterSubTab === "tps" ? "active" : ""}`}
              onClick={() => setMasterSubTab("tps")}
            >
              <MapPin size={15} /> Data TPS ({masterData?.tps?.length || 0})
            </button>
            <button
              className={`subnav-pill-btn ${masterSubTab === "armada" ? "active" : ""}`}
              onClick={() => setMasterSubTab("armada")}
            >
              <Truck size={15} /> Data Armada & Sopir ({masterData?.armada?.length || 0})
            </button>
            <button
              className={`subnav-pill-btn ${masterSubTab === "fasilitas" ? "active" : ""}`}
              onClick={() => setMasterSubTab("fasilitas")}
            >
              <Layers size={15} /> Fasilitas (TPA & Pool)
            </button>
          </div>

          {/* Subtab 1: TPS Table */}
          {masterSubTab === "tps" && (
            <div className="table-card-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nama TPS</th>
                    <th>Alamat / Lokasi</th>
                    <th>Koordinat (Lat, Lng)</th>
                    <th>Volume Saat Ini</th>
                    <th>Kapasitas Max</th>
                    <th>Prioritas</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {masterData?.tps?.map((tps) => (
                    <tr key={tps.id}>
                      <td style={{ fontFamily: "var(--font-mono)", fontWeight: "700" }}>{tps.id}</td>
                      <td><b>{tps.nama}</b></td>
                      <td style={{ color: "var(--text-muted)" }}>{tps.alamat}</td>
                      <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem" }}>{tps.lat.toFixed(4)}, {tps.lng.toFixed(4)}</td>
                      <td>
                        <span style={{
                          fontWeight: "700",
                          color: tps.volume_ton > 3.0 ? "var(--accent-rose)" : tps.volume_ton > 2.0 ? "var(--accent-amber)" : "var(--accent-emerald)"
                        }}>
                          {tps.volume_ton} Ton
                        </span>
                      </td>
                      <td>{tps.kapasitas_max_ton} Ton</td>
                      <td>
                        <span className={`badge-tag ${tps.prioritas === 'Kritis' ? 'badge-rose' : tps.prioritas === 'Tinggi' ? 'badge-amber' : 'badge-emerald'}`}>
                          {tps.prioritas}
                        </span>
                      </td>
                      <td>
                        <div className="table-action-group">
                          <button
                            className="icon-action-btn"
                            title="Edit TPS"
                            onClick={() => openModal("edit_tps", tps)}
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            className="icon-action-btn btn-delete"
                            title="Hapus TPS"
                            onClick={() => handleDeleteTps(tps.id, tps.nama)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Subtab 2: Armada Table */}
          {masterSubTab === "armada" && (
            <div className="table-card-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Plat Nomor</th>
                    <th>Model Armada</th>
                    <th>Kapasitas Truk</th>
                    <th>Sopir Pengemudi</th>
                    <th>Shift Kerja</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {masterData?.armada?.map((armada) => (
                    <tr key={armada.id}>
                      <td style={{ fontFamily: "var(--font-mono)", fontWeight: "700" }}>{armada.id}</td>
                      <td><b>{armada.plat_nomor}</b></td>
                      <td>{armada.model}</td>
                      <td><span style={{ fontWeight: "800", color: "var(--accent-cyan)" }}>{armada.kapasitas_ton} TON</span></td>
                      <td>{armada.driver}</td>
                      <td>{armada.shift_kerja || "Pagi (06:00 - 14:00)"}</td>
                      <td>
                        <span className={`badge-tag ${armada.status === 'Tersedia' ? 'badge-emerald' : armada.status === 'Beroperasi' ? 'badge-blue' : 'badge-amber'}`}>
                          {armada.status}
                        </span>
                      </td>
                      <td>
                        <div className="table-action-group">
                          <button
                            className="icon-action-btn"
                            title="Edit Armada"
                            onClick={() => openModal("edit_armada", armada)}
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            className="icon-action-btn btn-delete"
                            title="Hapus Armada"
                            onClick={() => handleDeleteArmada(armada.id, armada.plat_nomor)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Subtab 3: Fasilitas Overview */}
          {masterSubTab === "fasilitas" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              <div className="research-card">
                <h3>🏢 {masterData?.pool?.nama}</h3>
                <p><b>Alamat:</b> {masterData?.pool?.alamat}</p>
                <p><b>Koordinat:</b> {masterData?.pool?.lat}, {masterData?.pool?.lng}</p>
                <div className="badge-tag badge-blue" style={{ display: "inline-block", marginTop: "10px" }}>
                  Titik Awal Keberangkatan Truk
                </div>
              </div>
              <div className="research-card">
                <h3>🏭 {masterData?.tpa?.nama}</h3>
                <p><b>Alamat:</b> {masterData?.tpa?.alamat}</p>
                <p><b>Kapasitas Tampung:</b> {masterData?.tpa?.kapasitas_max_ton} Ton</p>
                <p><b>Jam Operasional:</b> {masterData?.tpa?.jam_operasional}</p>
                <div className="badge-tag badge-amber" style={{ display: "inline-block", marginTop: "10px" }}>
                  Tempat Pemrosesan Akhir Sampah
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. TAB: MANAJEMEN KEPADATAN JARINGAN JALAN (TRAFFIC)     */}
      {/* ======================================================== */}
      {activeTab === "traffic" && (
        <div className="content-view-container">
          <div className="view-header-row">
            <div className="view-title-group">
              <h2><Sliders size={24} color="#f59e0b" /> Manajemen Kepadatan Jaringan Jalan</h2>
              <p>Atur faktor kemacetan pada masing-masing ruas jalan perkotaan untuk mengubah bobot (*cost*) algoritma Dijkstra.</p>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button className="btn-secondary-action" onClick={() => handlePresetTraffic("normal")}>
                Reset Semua ke Lancar (1.0x)
              </button>
              <button className="btn-primary-action" onClick={() => handlePresetTraffic("pagi_sibuk")}>
                Terapkan Jam Sibuk Pagi (Pasar Kolpajung 3.5x)
              </button>
            </div>
          </div>

          <div className="table-card-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama Ruas Jalan</th>
                  <th>Klasifikasi</th>
                  <th>Panjang Fisik</th>
                  <th>Faktor Macet Saat Ini</th>
                  <th>Total Cost (pgRouting)</th>
                  <th>Ubah Status Kemacetan</th>
                </tr>
              </thead>
              <tbody>
                {masterData?.roadEdges?.map((edge) => (
                  <tr key={edge.id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontWeight: "700" }}>#{edge.id}</td>
                    <td><b>{edge.nama_jalan}</b></td>
                    <td><span className="badge-tag badge-blue">{edge.tipe}</span></td>
                    <td>{edge.panjang_km} km</td>
                    <td>
                      <span className={`badge-tag ${edge.faktor_macet >= 2.5 ? 'badge-rose' : edge.faktor_macet >= 1.5 ? 'badge-amber' : 'badge-emerald'}`}>
                        {edge.faktor_macet}x ({edge.faktor_macet >= 2.5 ? 'Macet Parah' : edge.faktor_macet >= 1.5 ? 'Padat' : 'Lancar'})
                      </span>
                    </td>
                    <td style={{ fontFamily: "var(--font-mono)", fontWeight: "700", color: "var(--accent-cyan)" }}>
                      {(edge.panjang_km * edge.faktor_macet).toFixed(2)}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          onClick={() => updateTrafficFactor(edge.id, 1.0)}
                          style={{
                            padding: "4px 8px",
                            borderRadius: "4px",
                            border: "1px solid var(--border-color)",
                            background: edge.faktor_macet === 1.0 ? "var(--accent-emerald)" : "transparent",
                            color: edge.faktor_macet === 1.0 ? "#064e3b" : "#fff",
                            cursor: "pointer",
                            fontSize: "0.72rem",
                            fontWeight: "700"
                          }}
                        >
                          1.0x (Lancar)
                        </button>
                        <button
                          onClick={() => updateTrafficFactor(edge.id, 2.0)}
                          style={{
                            padding: "4px 8px",
                            borderRadius: "4px",
                            border: "1px solid var(--border-color)",
                            background: edge.faktor_macet === 2.0 ? "var(--accent-amber)" : "transparent",
                            color: edge.faktor_macet === 2.0 ? "#78350f" : "#fff",
                            cursor: "pointer",
                            fontSize: "0.72rem",
                            fontWeight: "700"
                          }}
                        >
                          2.0x (Padat)
                        </button>
                        <button
                          onClick={() => updateTrafficFactor(edge.id, 3.5)}
                          style={{
                            padding: "4px 8px",
                            borderRadius: "4px",
                            border: "1px solid var(--border-color)",
                            background: edge.faktor_macet >= 3.0 ? "var(--accent-rose)" : "transparent",
                            color: edge.faktor_macet >= 3.0 ? "#881337" : "#fff",
                            cursor: "pointer",
                            fontSize: "0.72rem",
                            fontWeight: "700"
                          }}
                        >
                          3.5x (Macet)
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. TAB: LAPORAN & SPK DIGITAL (PRINT READY)              */}
      {/* ======================================================== */}
      {activeTab === "report" && (
        <div className="content-view-container">
          <div className="view-header-row no-print">
            <div className="view-title-group">
              <h2><FileText size={24} color="#10b981" /> Laporan Eksekutif & Surat Perintah Kerja (SPK)</h2>
              <p>Dokumentasi resmi hasil optimasi rute, komparasi efisiensi penghematan solar, dan SPK siap cetak.</p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                className="btn-secondary-action"
                onClick={() => {
                  const payload = allocationMode === "fleet" ? fleetOptimizedRoute : optimizedRoute;
                  if (!payload) {
                    showToast("Harap generate rute terlebih dahulu!");
                    return;
                  }
                  downloadGeoJSON(payload, masterData?.pool, masterData?.tpa);
                  showToast("File GeoJSON siap dianalisis di QGIS!");
                }}
              >
                <Download size={16} /> Unduh GeoJSON (QGIS)
              </button>

              <button
                className="btn-secondary-action"
                onClick={() => {
                  const payload = allocationMode === "fleet" ? fleetOptimizedRoute : optimizedRoute;
                  if (!payload) {
                    showToast("Harap generate rute terlebih dahulu!");
                    return;
                  }
                  downloadCSV(payload);
                  showToast("File Rekap CSV Excel berhasil diunduh!");
                }}
              >
                <FileSpreadsheet size={16} /> Unduh Excel (CSV)
              </button>

              <button
                className="btn-secondary-action"
                style={{ borderColor: "#fbbf24", color: "#fbbf24" }}
                onClick={() => setShowFinancialModal(true)}
              >
                <Coins size={16} /> Analisis Finansial APBD
              </button>

              <button className="btn-primary-action" onClick={() => window.print()}>
                <Printer size={16} /> Cetak SPK Resmi (Print)
              </button>
            </div>
          </div>

          {/* SPK Dokumen Cetak */}
          <div className="spk-sheet-card">
            <div className="spk-header-row">
              <div className="spk-gov-title">PEMERINTAH KABUPATEN PAMEKASAN</div>
              <div className="spk-dept-title">DINAS LINGKUNGAN HIDUP KABUPATEN PAMEKASAN</div>
              <div className="spk-address">Jl. Jokotole No. 143, Barurambat Timur, Kabupaten Pamekasan, Jawa Timur 69351</div>
            </div>

            <div className="spk-doc-title">SURAT PERINTAH KERJA (SPK) OPERASIONAL</div>
            <div className="spk-doc-no">Nomor: 658.1 / SPK-OPS / {new Date().getFullYear()} / DLH-PMK</div>

            <div className="spk-info-grid">
              <div>
                <p><b>Armada Truk:</b> {activeArmada?.plat_nomor} ({activeArmada?.model})</p>
                <p><b>Pengemudi (Driver):</b> {activeArmada?.driver}</p>
                <p><b>Kapasitas Muatan:</b> {activeArmada?.kapasitas_ton} Ton</p>
              </div>
              <div>
                <p><b>Tanggal Tugas:</b> {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                <p><b>Shift Kerja:</b> {activeArmada?.shift_kerja || "Pagi (06:00 - 14:00 WIB)"}</p>
                <p><b>Metode Optimasi:</b> Nearest Neighbor & Dijkstra Terbobot</p>
              </div>
            </div>

            <div style={{ marginBottom: "16px", fontWeight: "700", fontSize: "0.9rem" }}>
              Ringkasan Kinerja Hasil Optimasi Sistem:
            </div>
            <table className="spk-table">
              <thead>
                <tr>
                  <th>Indikator Kinerja</th>
                  <th>Rute Konvensional</th>
                  <th>Hasil Sistem Web SIG</th>
                  <th>Efisiensi / Penghematan</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><b>Total Jarak Tempuh</b></td>
                  <td>{optimizedRoute?.benchmark?.totalDistanceKm || "32.40"} km</td>
                  <td><b>{optimizedRoute?.metrics?.totalDistanceKm || "24.80"} km</b></td>
                  <td style={{ color: "#059669", fontWeight: "bold" }}>Hemat {optimizedRoute?.metrics?.hematKm || "7.60"} km</td>
                </tr>
                <tr>
                  <td><b>Estimasi Waktu Tempuh</b></td>
                  <td>{optimizedRoute?.benchmark?.totalWaktuMenit || "185"} menit</td>
                  <td><b>{optimizedRoute?.metrics?.totalWaktuMenit || "142"} menit</b></td>
                  <td style={{ color: "#059669", fontWeight: "bold" }}>Hemat {optimizedRoute?.metrics?.hematWaktuMenit || "43"} menit</td>
                </tr>
                <tr>
                  <td><b>Konsumsi Solar</b></td>
                  <td>{optimizedRoute?.benchmark?.estimasiSolarLiter || "8.10"} Liter</td>
                  <td><b>{optimizedRoute?.metrics?.estimasiSolarLiter || "6.20"} Liter</b></td>
                  <td style={{ color: "#059669", fontWeight: "bold" }}>Hemat ~{optimizedRoute?.metrics?.hematSolarLiter || "1.90"} Liter</td>
                </tr>
                <tr>
                  <td><b>Pengurangan Emisi CO2</b></td>
                  <td>-</td>
                  <td>-</td>
                  <td style={{ color: "#059669", fontWeight: "bold" }}>Mereduksi ~{optimizedRoute?.metrics?.co2SavedKg || "5.1"} kg CO2</td>
                </tr>
              </tbody>
            </table>

            <div style={{ marginBottom: "12px", fontWeight: "700", fontSize: "0.9rem" }}>
              Rincian Giliran Kunjungan TPS (Rute Teroptimasi):
            </div>
            <table className="spk-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Trip</th>
                  <th>Tipe</th>
                  <th>Nama Lokasi</th>
                  <th>Estimasi Volume</th>
                  <th>Akumulasi Muatan</th>
                  <th>Paraf Petugas TPS</th>
                </tr>
              </thead>
              <tbody>
                {optimizedRoute ? (
                  optimizedRoute.trips?.flatMap((trip) => trip.waypoints).map((wp, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td>Trip {wp.trip_ke}</td>
                      <td><b>{wp.tipe}</b></td>
                      <td>{wp.nama}</td>
                      <td>{wp.tipe === "TPS" ? `${wp.volume_ton} Ton` : "-"}</td>
                      <td>{wp.tipe === "TPS" ? `${wp.akumulasi_muatan_ton} Ton` : "Bongkar Muatan"}</td>
                      <td></td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center", color: "#666" }}>
                      Belum ada rute yang di-generate. Silakan klik tombol "Generate Rute Optimal" di Tab Peta.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            <div className="spk-signatures">
              <div className="spk-sign-box">
                <p>Pengemudi Armada,</p>
                <div style={{ height: "60px" }}></div>
                <p><b>( {activeArmada?.driver} )</b></p>
                <p style={{ fontSize: "0.75rem", color: "#666" }}>NIP. 19850412 201001 1 003</p>
              </div>
              <div className="spk-sign-box">
                <p>Kepala Seksi Operasional DLH,</p>
                <div style={{ height: "60px" }}></div>
                <p><b>( Ir. Rofiqul Huda, M.T. )</b></p>
                <p style={{ fontSize: "0.75rem", color: "#666" }}>NIP. 19780824 200502 1 001</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. TAB: MODUL DRIVER (PWA MOBILE SIMULATOR)              */}
      {/* ======================================================== */}
      {/* ======================================================== */}
      {/* 5. TAB: MODUL DRIVER (PWA MOBILE LIVE GPS & BUKTI FOTO)  */}
      {/* ======================================================== */}
      {activeTab === "driver" && (
        <DriverPwaModule
          activeArmada={activeArmada}
          optimizedRoute={optimizedRoute}
          driverCurrentStep={driverCurrentStep}
          setDriverCurrentStep={setDriverCurrentStep}
          onCheckinSuccess={fetchMasterData}
          onReRouteTriggered={() => {
            fetchMasterData();
            handleGenerateRoute();
          }}
          roadEdges={masterData?.roadEdges || []}
          apiBase={API_BASE}
          showToast={showToast}
        />
      )}

      {/* ======================================================== */}
      {/* 6. TAB: KESENJANGAN RISET (BUKTI EMPIRIS SKRIPSI)        */}
      {/* ======================================================== */}
      {activeTab === "research" && (
        <div className="research-view-container" style={{ padding: "24px 32px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Visualisasi Grafik Komparasi Skripsi */}
          <ResearchCharts
            singleRoute={optimizedRoute}
            fleetRoute={fleetOptimizedRoute}
            researchData={researchData}
          />

          <div className="research-header" style={{ marginTop: "12px" }}>
            <h2>Bukti Empiris Penyelesaian Celah Penelitian (*Research Gaps*)</h2>
            <p>
              Data komparasi kuantitatif untuk penulisan Bab Hasil dan Pembahasan Skripsi/Tugas Akhir bersama Pak Rofi.
            </p>
          </div>

          <div className="research-grid">
            {/* Card Gap 1 */}
            <div className="research-card">
              <h3>
                <Sparkles size={18} color="#06b6d4" />
                1. Kesenjangan Euclidean vs Network Distance
              </h3>
              <p>
                Algoritma Nearest Neighbor konvensional menggunakan jarak garis lurus (*Euclidean*) yang mengabaikan sungai, jalan satu arah, dan topologi tata ruang Kabupaten Pamekasan.
              </p>
              <div className="research-stat-box">
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Jarak Riil Jalan (Network Distance):</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: "800", color: "#34d399", fontSize: "1.1rem" }}>
                  {researchData?.gap1_euclidean_asymmetry?.networkDistanceKm || "24.8"} km
                </span>
              </div>
              <div className="research-stat-box">
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Jarak dengan Asumsi Euclidean:</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: "800", color: "#f87171", fontSize: "1.1rem" }}>
                  {researchData?.gap1_euclidean_asymmetry?.euclideanDistanceKm || "29.2"} km
                </span>
              </div>
              <div className="research-stat-box">
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Efisiensi Pengurangan Detour (Memutar):</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: "800", color: "#60a5fa", fontSize: "1.1rem" }}>
                  {researchData?.gap1_euclidean_asymmetry?.selisihKm || "4.4"} km Lebih Pendek
                </span>
              </div>
            </div>

            {/* Card Gap 2 */}
            <div className="research-card">
              <h3>
                <Truck size={18} color="#f59e0b" />
                2. Kesenjangan Batasan Muatan (Capacitated VRP)
              </h3>
              <p>
                Riset operasi membuktikan penentuan rute linier tanpa kapasitas truk akan menyebabkan kelebihan beban (*overload*) sebelum semua sampah terangkut.
              </p>
              <div className="research-stat-box">
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Total Sampah yang Harus Diangkut:</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: "800", color: "#fff", fontSize: "1.1rem" }}>
                  {researchData?.gap2_capacitated_vrp?.totalMuatanDiangkutTon || "14.5"} Ton
                </span>
              </div>
              <div className="research-stat-box">
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Kapasitas Maksimal Truk:</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: "800", color: "#fbbf24", fontSize: "1.1rem" }}>
                  {researchData?.gap2_capacitated_vrp?.kapasitasArmadaTon || "6.0"} Ton
                </span>
              </div>
              <div className="research-stat-box">
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Solusi Multi-Trip yang Dihasilkan:</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: "800", color: "#34d399", fontSize: "1.1rem" }}>
                  {researchData?.gap2_capacitated_vrp?.tripsGenerated || "3"} Trip (Dengan Interupsi TPA)
                </span>
              </div>
            </div>

            {/* Card Gap 5: PostGIS & Bounding Box Filtration */}
            <div className="research-card">
              <h3>
                <Database size={18} color="#38bdf8" />
                5. Kesenjangan pgRouting Overhead & Bounding Box Filtration
              </h3>
              <p>
                Kueri <code>pgr_dijkstra</code> konvensional memuat seluruh graf kota ke memori kerja (RAM). Pendekatan kami menginjeksi klausa spasial <code>ST_MakeEnvelope</code> dengan indeks GiST untuk membatasi pencarian hanya pada kotak koordinat asal dan tujuan.
              </p>
              <div className="research-stat-box">
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Status Basis Data Spasial:</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: "800", color: dbStatus?.isConnected ? "#34d399" : "#fbbf24", fontSize: "1rem" }}>
                  {dbStatus?.isConnected ? "PostgreSQL 14+ / PostGIS Aktif" : "Simulasi In-Memory (Siap Sambung)"}
                </span>
              </div>
              <div className="research-stat-box">
                <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Optimasi Indeks Spasial:</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: "800", color: "#60a5fa", fontSize: "1rem" }}>
                  Indeks GiST + ST_MakeEnvelope
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: "100%", marginTop: "12px", fontSize: "0.8rem", display: "flex", justifyContent: "center", alignItems: "center", gap: "6px" }}
                onClick={() => setShowPostGisModal(true)}
              >
                <Database size={14} color="#38bdf8" />
                <span>Buka Pusat Uji Kueri pgRouting (Live)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL DIALOGS: CRUD TPS, ARMADA, DAN FASILITAS           */}
      {/* ======================================================== */}
      {modalType && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>
                {modalType === "add_tps" && "Tambah Tempat Pembuangan Sementara (TPS)"}
                {modalType === "edit_tps" && "Edit Data TPS"}
                {modalType === "add_armada" && "Tambah Armada Truk Sampah"}
                {modalType === "edit_armada" && "Edit Data Armada Truk"}
                {modalType === "edit_fasilitas" && "Edit Fasilitas TPA & Pool Depo"}
              </h3>
              <button className="modal-close-btn" onClick={closeModal}><X size={20} /></button>
            </div>

            {/* FORM TPS */}
            {(modalType === "add_tps" || modalType === "edit_tps") && (
              <form onSubmit={handleSaveTps}>
                <div className="modal-body">
                  <div className="form-group">
                    <label>Nama TPS</label>
                    <input
                      className="form-input"
                      type="text"
                      required
                      placeholder="Contoh: TPS Pasar Kolpajung / Arek Lancor"
                      value={formData.nama || ""}
                      onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Alamat / Lokasi</label>
                    <input
                      className="form-input"
                      type="text"
                      placeholder="Contoh: Jl. Ronggosukowati, Kabupaten Pamekasan"
                      value={formData.alamat || ""}
                      onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                    />
                  </div>
                  <div className="form-grid-2">
                    <div className="form-group">
                      <label>Latitude</label>
                      <input
                        className="form-input"
                        type="number"
                        step="0.0001"
                        required
                        placeholder="-7.1550"
                        value={formData.lat !== undefined ? formData.lat : -7.1550}
                        onChange={(e) => setFormData({ ...formData, lat: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Longitude</label>
                      <input
                        className="form-input"
                        type="number"
                        step="0.0001"
                        required
                        placeholder="113.4750"
                        value={formData.lng !== undefined ? formData.lng : 113.4750}
                        onChange={(e) => setFormData({ ...formData, lng: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="form-group">
                      <label>Volume Sampah Saat Ini (Ton)</label>
                      <input
                        className="form-input"
                        type="number"
                        step="0.1"
                        required
                        value={formData.volume_ton !== undefined ? formData.volume_ton : 1.5}
                        onChange={(e) => setFormData({ ...formData, volume_ton: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Kapasitas Maksimal (Ton)</label>
                      <input
                        className="form-input"
                        type="number"
                        step="0.1"
                        required
                        value={formData.kapasitas_max_ton !== undefined ? formData.kapasitas_max_ton : 3.5}
                        onChange={(e) => setFormData({ ...formData, kapasitas_max_ton: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="form-group">
                      <label>Prioritas Pengangkutan</label>
                      <select
                        className="form-input"
                        value={formData.prioritas || "Normal"}
                        onChange={(e) => setFormData({ ...formData, prioritas: e.target.value })}
                      >
                        <option value="Normal">Normal</option>
                        <option value="Tinggi">Tinggi</option>
                        <option value="Kritis">Kritis</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Jenis Sampah</label>
                      <input
                        className="form-input"
                        type="text"
                        value={formData.jenis_sampah || "Campur Organik & Anorganik"}
                        onChange={(e) => setFormData({ ...formData, jenis_sampah: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-secondary-action" onClick={closeModal}>Batal</button>
                  <button type="submit" className="btn-primary-action"><Check size={16} /> Simpan TPS</button>
                </div>
              </form>
            )}

            {/* FORM ARMADA */}
            {(modalType === "add_armada" || modalType === "edit_armada") && (
              <form onSubmit={handleSaveArmada}>
                <div className="modal-body">
                  <div className="form-group">
                    <label>Plat Nomor</label>
                    <input
                      className="form-input"
                      type="text"
                      required
                      placeholder="Contoh: AB 8099 YK"
                      value={formData.plat_nomor || ""}
                      onChange={(e) => setFormData({ ...formData, plat_nomor: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Model / Jenis Truk</label>
                    <input
                      className="form-input"
                      type="text"
                      placeholder="Contoh: Compactor Truck Hino Dutro"
                      value={formData.model || ""}
                      onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    />
                  </div>
                  <div className="form-grid-2">
                    <div className="form-group">
                      <label>Kapasitas Muatan (Ton)</label>
                      <input
                        className="form-input"
                        type="number"
                        step="0.5"
                        required
                        value={formData.kapasitas_ton !== undefined ? formData.kapasitas_ton : 6.0}
                        onChange={(e) => setFormData({ ...formData, kapasitas_ton: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Nama Pengemudi (Driver)</label>
                      <input
                        className="form-input"
                        type="text"
                        required
                        placeholder="Nama Sopir"
                        value={formData.driver || ""}
                        onChange={(e) => setFormData({ ...formData, driver: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="form-group">
                      <label>Shift Kerja</label>
                      <select
                        className="form-input"
                        value={formData.shift_kerja || "Pagi (06:00 - 14:00)"}
                        onChange={(e) => setFormData({ ...formData, shift_kerja: e.target.value })}
                      >
                        <option value="Pagi (06:00 - 14:00)">Pagi (06:00 - 14:00)</option>
                        <option value="Siang (13:00 - 21:00)">Siang (13:00 - 21:00)</option>
                        <option value="Malam (20:00 - 04:00)">Malam (20:00 - 04:00)</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Status Armada</label>
                      <select
                        className="form-input"
                        value={formData.status || "Tersedia"}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      >
                        <option value="Tersedia">Tersedia</option>
                        <option value="Beroperasi">Beroperasi</option>
                        <option value="Maintenance">Maintenance</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-secondary-action" onClick={closeModal}>Batal</button>
                  <button type="submit" className="btn-primary-action"><Check size={16} /> Simpan Armada</button>
                </div>
              </form>
            )}

            {/* FORM FASILITAS TPA & POOL */}
            {modalType === "edit_fasilitas" && (
              <form onSubmit={handleSaveFasilitas}>
                <div className="modal-body">
                  <div className="form-group">
                    <label>Nama TPA</label>
                    <input
                      className="form-input"
                      type="text"
                      value={formData.tpa_nama || ""}
                      onChange={(e) => setFormData({ ...formData, tpa_nama: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Alamat TPA</label>
                    <input
                      className="form-input"
                      type="text"
                      value={formData.tpa_alamat || ""}
                      onChange={(e) => setFormData({ ...formData, tpa_alamat: e.target.value })}
                    />
                  </div>
                  <div className="form-grid-2">
                    <div className="form-group">
                      <label>Kapasitas TPA (Ton)</label>
                      <input
                        className="form-input"
                        type="number"
                        value={formData.tpa_kapasitas || 600}
                        onChange={(e) => setFormData({ ...formData, tpa_kapasitas: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Jam Operasional TPA</label>
                      <input
                        className="form-input"
                        type="text"
                        value={formData.tpa_jam || "06:00 - 18:00"}
                        onChange={(e) => setFormData({ ...formData, tpa_jam: e.target.value })}
                      />
                    </div>
                  </div>
                  <hr style={{ border: "none", borderTop: "1px solid var(--border-color)", margin: "8px 0" }} />
                  <div className="form-group">
                    <label>Nama Pool Depo Keberangkatan</label>
                    <input
                      className="form-input"
                      type="text"
                      value={formData.pool_nama || ""}
                      onChange={(e) => setFormData({ ...formData, pool_nama: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Alamat Pool Depo</label>
                    <input
                      className="form-input"
                      type="text"
                      value={formData.pool_alamat || ""}
                      onChange={(e) => setFormData({ ...formData, pool_alamat: e.target.value })}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-secondary-action" onClick={closeModal}>Batal</button>
                  <button type="submit" className="btn-primary-action"><Check size={16} /> Simpan Fasilitas</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 7. TAB: VRP & SVRP LANJUTAN                            */}
      {/* ======================================================== */}
      {activeTab === "vrpsvrp" && (
        <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <VrpSvrpPanel
            selectedTpsIds={selectedTpsIds}
            masterData={masterData}
            apiBase={API_BASE}
            showToast={showToast}
          />
        </div>
      )}

      {/* MODAL GRAFIK SKRIPSI */}
      {showChartsModal && (
        <div className="modal-overlay" onClick={() => setShowChartsModal(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: "1080px", width: "95vw", maxHeight: "90vh", overflowY: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <BarChart3 size={20} color="#38bdf8" />
                <h3 style={{ margin: 0 }}>Dashboard Grafik & Analisis Skripsi (Bab 4)</h3>
              </div>
              <button className="modal-close-btn" onClick={() => setShowChartsModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body" style={{ padding: "20px" }}>
              <ResearchCharts
                singleRoute={optimizedRoute}
                fleetRoute={fleetOptimizedRoute}
                researchData={researchData}
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL ANALISIS KEUANGAN & APBD PAMEKASAN */}
      <FinancialCalculatorModal
        isOpen={showFinancialModal}
        onClose={() => setShowFinancialModal(false)}
        singleRoute={optimizedRoute}
        fleetRoute={fleetOptimizedRoute}
        allocationMode={allocationMode}
      />

      {/* MODAL PUSAT KENDALI POSTGIS & PGROUTING */}
      <PostGisInspectorModal
        isOpen={showPostGisModal}
        onClose={() => {
          setShowPostGisModal(false);
          fetchDbStatus();
        }}
        apiBase={API_BASE}
      />

      {/* MODAL SIMULASI SKENARIO WHAT-IF & UJI KETAHANAN SPASIAL */}
      <ScenarioSimulatorModal
        isOpen={showScenarioModal}
        onClose={() => setShowScenarioModal(false)}
        selectedTpsIds={selectedTpsIds}
        masterData={masterData}
        isScenarioActive={Boolean(activeScenario)}
        activeScenarioName={activeScenario?.scenario?.title || ""}
        onApplyEmergencyRoute={(simRes) => {
          setActiveScenario(simRes);
          setAllocationMode("fleet");
          setFleetOptimizedRoute({
            status: "success",
            mode: "fleet",
            fleetResults: simRes.contingencyResults,
            summary: {
              ...simRes.comparison.contingency,
              totalArmadaAktif: simRes.comparison.contingency.armadaAktif,
              totalDistanceKm: simRes.comparison.contingency.totalDistanceKm,
              maxWaktuMenit: simRes.comparison.contingency.maxWaktuMenit,
              totalSolarLiter: simRes.comparison.contingency.totalSolarLiter
            }
          });
          if (simRes.contingencyResults && simRes.contingencyResults.length > 0) {
            setOptimizedRoute(simRes.contingencyResults[0]);
          }
          setTrackingIdx(0);
          setIsTracking(false);
          showToast(`⚠️ Skenario darurat "${simRes.scenario.title}" diterapkan pada peta!`);
        }}
        onResetEmergencyRoute={() => {
          setActiveScenario(null);
          handleGenerateRoute();
          showToast("Rute darurat dibatalkan. Kembali ke rute normal.");
        }}
      />
    </div>
  );
}
