import React, { useState, useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import {
  Navigation,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Camera,
  Upload,
  RefreshCw,
  AlertOctagon,
  Clock,
  Compass,
  Truck,
  ShieldCheck,
  X,
  Check,
  ChevronRight,
  Eye,
  FileImage,
  Sparkles,
  Radio,
  SlidersHorizontal
} from "lucide-react";

// Rumus Haversine untuk menghitung jarak akurat dalam meter
function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return Infinity;
  const R = 6371e3; // Radius bumi dalam meter
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export default function DriverPwaModule({
  activeArmada,
  optimizedRoute,
  driverCurrentStep,
  setDriverCurrentStep,
  onCheckinSuccess,
  onReRouteTriggered,
  roadEdges = [],
  apiBase = "http://localhost:5000/api",
  showToast
}) {
  // GPS & Geolocation State
  const [gpsActive, setGpsActive] = useState(false);
  const [currentCoords, setCurrentCoords] = useState(null);
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [watchId, setWatchId] = useState(null);
  const [geofenceRadiusMeters, setGeofenceRadiusMeters] = useState(50); // Radius geofence 50m
  const [bypassGeofence, setBypassGeofence] = useState(false);

  // Photo & Checkin State
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [showPhotoPreviewModal, setShowPhotoPreviewModal] = useState(null);
  const fileInputRef = useRef(null);

  // Incident Reporting State
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [incidentForm, setIncidentForm] = useState({
    edgeId: 104, // Default: Jl. Diponegoro - Pasar Kolpajung
    issueType: "Jalan Ditutup / Blokade",
    keterangan: "",
    fotoKendala: null
  });
  const [incidentLoading, setIncidentLoading] = useState(false);
  const incidentFileInputRef = useRef(null);

  // Gallery of Today's Checkins
  const [activeSubTab, setActiveSubTab] = useState("route"); // 'route' | 'gallery'
  const [todayCheckins, setTodayCheckins] = useState([]);

  // Fetch checkins
  const fetchCheckins = async () => {
    try {
      const res = await fetch(`${apiBase}/driver/checkins`);
      const json = await res.json();
      if (json.status === "success") {
        setTodayCheckins(json.data || []);
      }
    } catch (err) {
      // ignore
    }
  };

  useEffect(() => {
    fetchCheckins();
  }, [driverCurrentStep]);

  // Handle GPS toggle
  const toggleGps = () => {
    if (gpsActive) {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        setWatchId(null);
      }
      setGpsActive(false);
      showToast("GPS Live Tracking dimatikan.");
    } else {
      if (!("geolocation" in navigator)) {
        alert("Browser Anda tidak mendukung Geolocation API.");
        return;
      }

      showToast("Mengaktifkan GPS perangkat...");
      const id = navigator.geolocation.watchPosition(
        (pos) => {
          setGpsActive(true);
          setCurrentCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          });
          setGpsAccuracy(Math.round(pos.coords.accuracy));
        },
        (err) => {
          console.warn("Geolocation Error:", err.message);
          showToast("Gagal membaca GPS: " + err.message + ". Menggunakan koordinat simulasi Pamekasan.");
          // Fallback simulation coordinates (Pasar Sore / Diponegoro Pamekasan)
          setGpsActive(true);
          setCurrentCoords({ lat: -7.1585, lng: 113.4740 });
          setGpsAccuracy(15);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
      setWatchId(id);
    }
  };

  useEffect(() => {
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [watchId]);

  // Dapatkan waypoint saat ini
  const allWaypoints = optimizedRoute?.trips?.flatMap((trip) => trip.waypoints) || [];
  const currentWaypoint = allWaypoints[driverCurrentStep - 1] || null;

  // Hitung jarak realtime ke target waypoint
  const distanceToTargetMeters =
    currentCoords && currentWaypoint
      ? calculateDistanceMeters(
          currentCoords.lat,
          currentCoords.lng,
          currentWaypoint.lat,
          currentWaypoint.lng
        )
      : null;

  const isWithinGeofence =
    distanceToTargetMeters !== null
      ? distanceToTargetMeters <= geofenceRadiusMeters
      : false;

  const canCheckin = isWithinGeofence || bypassGeofence || !gpsActive;

  // Tombol simulasi tiba di TPS (Sangat berguna saat demo skripsi di laptop tanpa GPS gerak)
  const handleSimulateArrived = () => {
    if (!currentWaypoint) return;
    setCurrentCoords({
      lat: currentWaypoint.lat,
      lng: currentWaypoint.lng
    });
    setGpsActive(true);
    setGpsAccuracy(5);
    showToast(`📍 Truk disimulasikan tiba di ${currentWaypoint.nama}! Geofence terpicu.`);
  };

  // Handle Photo Capture
  const handlePhotoCapture = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedPhoto(reader.result);
        showToast("Foto bukti pengangkutan berhasil diambil!");
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle Checkin submit
  const submitCheckin = async (tpsId) => {
    setCheckinLoading(true);
    try {
      const payload = {
        tpsId,
        fotoBukti: capturedPhoto,
        driverLat: currentCoords?.lat || null,
        driverLng: currentCoords?.lng || null,
        driverId: activeArmada?.id || "TRK-01"
      };

      const res = await fetch(`${apiBase}/driver/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.status === "success") {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
        showToast("✅ " + json.message);
        setCapturedPhoto(null);
        setDriverCurrentStep((prev) => prev + 1);
        if (onCheckinSuccess) onCheckinSuccess();
        fetchCheckins();
      } else {
        alert("Gagal check-in: " + json.message);
      }
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setCheckinLoading(false);
    }
  };

  // Handle Incident Reporting & Auto Reroute
  const handleIncidentPhotoCapture = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setIncidentForm((prev) => ({ ...prev, fotoKendala: reader.result }));
        showToast("Foto kendala jalan berhasil dilampirkan.");
      };
      reader.readAsDataURL(file);
    }
  };

  const submitIncidentReport = async (e) => {
    e.preventDefault();
    setIncidentLoading(true);
    try {
      const payload = {
        ...incidentForm,
        driverLat: currentCoords?.lat || null,
        driverLng: currentCoords?.lng || null
      };

      const res = await fetch(`${apiBase}/driver/report-issue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.status === "success") {
        showToast("⚠️ " + json.message);
        setShowIncidentModal(false);
        setIncidentForm({
          edgeId: 104,
          issueType: "Jalan Ditutup / Blokade",
          keterangan: "",
          fotoKendala: null
        });
        if (onReRouteTriggered) {
          onReRouteTriggered();
        }
      } else {
        alert("Gagal lapor kendala: " + json.message);
      }
    } catch (err) {
      alert("Error lapor kendala: " + err.message);
    } finally {
      setIncidentLoading(false);
    }
  };

  return (
    <div className="driver-view-container" style={{ display: "flex", justifyContent: "center", padding: "16px 0" }}>
      <div className="phone-mockup" style={{ width: "100%", maxWidth: "440px", borderRadius: "32px", overflow: "hidden", border: "8px solid #1e293b", boxShadow: "0 25px 60px rgba(0,0,0,0.8)" }}>
        
        {/* Status Bar HP */}
        <div className="phone-header" style={{ padding: "12px 20px 8px", background: "#0b0f19", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "0.75rem", fontWeight: "700", color: "#9ca3af" }}>
            {new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{
              fontSize: "0.7rem",
              padding: "2px 8px",
              borderRadius: "9999px",
              background: gpsActive ? "rgba(16, 185, 129, 0.2)" : "rgba(239, 68, 68, 0.2)",
              color: gpsActive ? "#10b981" : "#f87171",
              fontWeight: "700",
              display: "flex",
              alignItems: "center",
              gap: "4px"
            }}>
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: gpsActive ? "#10b981" : "#ef4444" }}></span>
              {gpsActive ? `GPS Aktif (±${gpsAccuracy}m)` : "GPS Offline"}
            </span>
          </div>
        </div>

        {/* Tab Sub Nav Driver: Rute Tugas vs Bukti Foto */}
        <div style={{ display: "flex", background: "#0f172a", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <button
            type="button"
            style={{
              flex: 1,
              padding: "10px",
              fontSize: "0.75rem",
              fontWeight: "700",
              color: activeSubTab === "route" ? "#38bdf8" : "#94a3b8",
              borderBottom: activeSubTab === "route" ? "2px solid #38bdf8" : "none",
              background: "transparent",
              borderTop: "none",
              borderLeft: "none",
              borderRight: "none",
              cursor: "pointer"
            }}
            onClick={() => setActiveSubTab("route")}
          >
            🧭 Panduan Rute & Check-in
          </button>
          <button
            type="button"
            style={{
              flex: 1,
              padding: "10px",
              fontSize: "0.75rem",
              fontWeight: "700",
              color: activeSubTab === "gallery" ? "#38bdf8" : "#94a3b8",
              borderBottom: activeSubTab === "gallery" ? "2px solid #38bdf8" : "none",
              background: "transparent",
              borderTop: "none",
              borderLeft: "none",
              borderRight: "none",
              cursor: "pointer"
            }}
            onClick={() => setActiveSubTab("gallery")}
          >
            📸 Log Foto Pengangkutan ({todayCheckins.length})
          </button>
        </div>

        {/* ======================================================== */}
        {/* SUB-TAB 1: PANDUAN RUTE & CHECKIN GEOFENCE               */}
        {/* ======================================================== */}
        {activeSubTab === "route" && (
          <div style={{ padding: "16px", maxHeight: "78vh", overflowY: "auto", background: "#0a0e17" }}>
            
            {/* Kartu Profil Truk & Pengemudi */}
            <div className="driver-banner" style={{ background: "linear-gradient(135deg, #1e293b, #0f172a)", padding: "14px", borderRadius: "14px", border: "1px solid rgba(59, 130, 246, 0.3)", marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div className="driver-banner-title" style={{ fontSize: "0.95rem", fontWeight: "800", color: "#fff" }}>
                    {activeArmada?.plat_nomor} • {activeArmada?.model}
                  </div>
                  <div className="driver-banner-sub" style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>
                    Supir: <b>{activeArmada?.driver}</b> | Kapasitas: <b>{activeArmada?.kapasitas_ton} Ton</b>
                  </div>
                </div>
                <div style={{ background: "#2563eb", color: "#fff", padding: "4px 8px", borderRadius: "6px", fontSize: "0.7rem", fontWeight: "800" }}>
                  {activeArmada?.shift_kerja?.split(" ")[0] || "Pagi"}
                </div>
              </div>

              {/* Kontrol GPS & Simulasi */}
              <div style={{ marginTop: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                <button
                  type="button"
                  onClick={toggleGps}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: `1px solid ${gpsActive ? "#10b981" : "#3b82f6"}`,
                    background: gpsActive ? "rgba(16, 185, 129, 0.15)" : "rgba(37, 99, 235, 0.2)",
                    color: gpsActive ? "#34d399" : "#60a5fa",
                    fontSize: "0.7rem",
                    fontWeight: "700",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px"
                  }}
                >
                  <Navigation size={13} className={gpsActive ? "spin" : ""} />
                  <span>{gpsActive ? "Matikan GPS HP" : "Aktifkan GPS HP"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSimulateArrived}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid rgba(245, 158, 11, 0.4)",
                    background: "rgba(245, 158, 11, 0.15)",
                    color: "#fbbf24",
                    fontSize: "0.7rem",
                    fontWeight: "700",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px"
                  }}
                  title="Simulasi lokasi HP tiba tepat di koordinat TPS berikutnya"
                >
                  <Sparkles size={13} />
                  <span>Simulasi Tiba TPS</span>
                </button>
              </div>

              {/* Status Geofencing Alert */}
              {currentWaypoint && currentWaypoint.tipe === "TPS" && (
                <div style={{
                  marginTop: "10px",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  background: isWithinGeofence
                    ? "rgba(16, 185, 129, 0.2)"
                    : "rgba(30, 41, 59, 0.8)",
                  border: `1px solid ${isWithinGeofence ? "#10b981" : "rgba(255,255,255,0.1)"}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <MapPin size={14} color={isWithinGeofence ? "#10b981" : "#f59e0b"} />
                    <span style={{ fontSize: "0.72rem", color: isWithinGeofence ? "#34d399" : "#cbd5e1", fontWeight: "600" }}>
                      {distanceToTargetMeters !== null
                        ? `Jarak ke TPS: ${distanceToTargetMeters} m`
                        : "Menunggu pembacaan GPS"}
                    </span>
                  </div>
                  <span style={{
                    fontSize: "0.65rem",
                    fontWeight: "700",
                    padding: "2px 6px",
                    borderRadius: "4px",
                    background: isWithinGeofence ? "#10b981" : "rgba(245,158,11,0.2)",
                    color: isWithinGeofence ? "#064e3b" : "#fbbf24"
                  }}>
                    {isWithinGeofence ? "DALAM RADIUS GEOFENCE" : "DI LUAR RADIUS"}
                  </span>
                </div>
              )}

              {/* Tombol Lapor Kendala Lapangan */}
              <button
                type="button"
                onClick={() => setShowIncidentModal(true)}
                style={{
                  marginTop: "10px",
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #ef4444",
                  background: "rgba(239, 68, 68, 0.18)",
                  color: "#fca5a5",
                  fontSize: "0.75rem",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px"
                }}
              >
                <AlertOctagon size={15} />
                <span>Lapor Kendala Jalan (Minta Re-Route Otomatis)</span>
              </button>
            </div>

            {/* Form Check-in Aktif jika sedang berada di perhentian TPS */}
            {currentWaypoint && currentWaypoint.tipe === "TPS" && (
              <div style={{
                background: "linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(15, 23, 42, 0.8))",
                border: "1px solid rgba(16, 185, 129, 0.4)",
                borderRadius: "14px",
                padding: "14px",
                marginBottom: "14px"
              }}>
                <div style={{ fontSize: "0.75rem", fontWeight: "800", color: "#34d399", marginBottom: "4px" }}>
                  📍 TARGET SAAT INI: {currentWaypoint.nama}
                </div>
                <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginBottom: "10px" }}>
                  Volume Sampah: <b>{currentWaypoint.volume_ton} Ton</b> | Akumulasi Muatan Truk: <b>{currentWaypoint.akumulasi_muatan_ton} Ton</b>
                </div>

                {/* Ambil Foto Bukti Sampah */}
                <div style={{ marginBottom: "10px" }}>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    ref={fileInputRef}
                    onChange={handlePhotoCapture}
                    style={{ display: "none" }}
                  />

                  {capturedPhoto ? (
                    <div style={{ position: "relative", marginBottom: "8px" }}>
                      <img
                        src={capturedPhoto}
                        alt="Bukti Sampah"
                        style={{ width: "100%", height: "130px", objectFit: "cover", borderRadius: "8px", border: "1px solid #10b981" }}
                      />
                      <button
                        type="button"
                        onClick={() => setCapturedPhoto(null)}
                        style={{
                          position: "absolute",
                          top: "6px",
                          right: "6px",
                          background: "rgba(0,0,0,0.7)",
                          color: "#fff",
                          border: "none",
                          borderRadius: "50%",
                          width: "24px",
                          height: "24px",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center"
                        }}
                      >
                        <X size={14} />
                      </button>
                      <div style={{ fontSize: "0.68rem", color: "#10b981", marginTop: "2px", fontWeight: "600" }}>
                        ✓ Foto bukti terlampir
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px dashed rgba(56, 189, 248, 0.4)",
                        background: "rgba(15, 23, 42, 0.6)",
                        color: "#38bdf8",
                        fontSize: "0.72rem",
                        fontWeight: "700",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        cursor: "pointer"
                      }}
                    >
                      <Camera size={16} />
                      <span>Ambil / Unggah Foto Bukti Pengangkutan</span>
                    </button>
                  )}
                </div>

                {/* Tombol Check-in Eksekusi */}
                <div style={{ display: "flex", gap: "6px" }}>
                  <button
                    type="button"
                    className="btn-checkin"
                    disabled={!canCheckin || checkinLoading}
                    onClick={() => submitCheckin(currentWaypoint.id)}
                    style={{
                      flex: 1,
                      opacity: canCheckin ? 1 : 0.5,
                      cursor: canCheckin ? "pointer" : "not-allowed"
                    }}
                  >
                    {checkinLoading ? (
                      <RefreshCw size={15} className="spin" />
                    ) : (
                      <CheckCircle2 size={16} />
                    )}
                    <span>
                      {canCheckin ? "Konfirmasi Selesai Diangkut" : `Mendekat ke TPS (<${geofenceRadiusMeters}m)`}
                    </span>
                  </button>

                  {!isWithinGeofence && gpsActive && (
                    <button
                      type="button"
                      onClick={() => setBypassGeofence(!bypassGeofence)}
                      style={{
                        padding: "0 8px",
                        borderRadius: "8px",
                        border: "1px solid rgba(255,255,255,0.2)",
                        background: bypassGeofence ? "#f59e0b" : "transparent",
                        color: bypassGeofence ? "#000" : "#94a3b8",
                        fontSize: "0.65rem",
                        fontWeight: "700",
                        cursor: "pointer"
                      }}
                      title="Bypass pembatasan jarak 50m jika GPS tidak akurat"
                    >
                      Bypass
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Daftar Perhentian Rute */}
            <div style={{ fontSize: "0.75rem", fontWeight: "700", color: "#94a3b8", marginBottom: "8px" }}>
              Urutan Perhentian Armada ({allWaypoints.length} Titik):
            </div>

            <div className="driver-route-list">
              {allWaypoints.length > 0 ? (
                allWaypoints.map((wp, index) => {
                  const isCurrent = index + 1 === driverCurrentStep;
                  const isDone = index + 1 < driverCurrentStep;

                  return (
                    <div
                      key={index}
                      className={`driver-step-card ${isCurrent ? "active-step" : ""} ${isDone ? "completed-step" : ""}`}
                      style={{
                        padding: "10px 12px",
                        borderRadius: "10px",
                        marginBottom: "8px",
                        background: isCurrent
                          ? "rgba(37, 99, 235, 0.15)"
                          : isDone
                          ? "rgba(16, 185, 129, 0.08)"
                          : "rgba(30, 41, 59, 0.5)",
                        border: isCurrent
                          ? "1px solid #3b82f6"
                          : isDone
                          ? "1px solid rgba(16, 185, 129, 0.3)"
                          : "1px solid rgba(255,255,255,0.06)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center"
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{
                            fontSize: "0.65rem",
                            fontWeight: "800",
                            background: wp.tipe === "POOL" ? "#3b82f6" : wp.tipe === "TPA" ? "#ea580c" : "#10b981",
                            color: "#fff",
                            padding: "2px 6px",
                            borderRadius: "4px"
                          }}>
                            {wp.tipe} #{index + 1}
                          </span>
                          <span style={{ fontSize: "0.82rem", fontWeight: "700", color: "#fff" }}>
                            {wp.nama}
                          </span>
                        </div>
                        <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "2px" }}>
                          {wp.tipe === "TPS"
                            ? `Sampah: ${wp.volume_ton} Ton | Muatan Truk: ${wp.akumulasi_muatan_ton} Ton`
                            : wp.tipe === "TPA"
                            ? "Pembuangan Akhir di Palengaan"
                            : "Pool Depo Jokotole"}
                        </div>
                      </div>

                      {isDone && <CheckCircle2 size={18} color="#10b981" />}
                      {isCurrent && (
                        <span style={{ fontSize: "0.65rem", fontWeight: "800", color: "#38bdf8", padding: "2px 6px", borderRadius: "4px", background: "rgba(56, 189, 248, 0.15)" }}>
                          AKTIF
                        </span>
                      )}
                    </div>
                  );
                })
              ) : (
                <div style={{ textAlign: "center", padding: "30px 10px", color: "var(--text-muted)" }}>
                  <AlertTriangle size={28} color="#f59e0b" style={{ marginBottom: "8px" }} />
                  <p style={{ fontSize: "0.75rem" }}>Belum ada rute aktif. Generate rute terlebih dahulu di tab Peta.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* SUB-TAB 2: GALERI BUKTI FOTO & LOG CHECK-IN HARI INI     */}
        {/* ======================================================== */}
        {activeSubTab === "gallery" && (
          <div style={{ padding: "16px", maxHeight: "78vh", overflowY: "auto", background: "#0a0e17" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <span style={{ fontSize: "0.8rem", fontWeight: "700", color: "#fff" }}>
                Riwayat Pengangkutan Hari Ini:
              </span>
              <button
                type="button"
                className="btn-secondary-action"
                style={{ fontSize: "0.7rem", padding: "4px 8px" }}
                onClick={fetchCheckins}
              >
                <RefreshCw size={12} /> Refresh
              </button>
            </div>

            {todayCheckins.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {todayCheckins.map((chk, idx) => (
                  <div
                    key={chk.id || idx}
                    style={{
                      background: "rgba(30, 41, 59, 0.7)",
                      borderRadius: "10px",
                      border: "1px solid rgba(255,255,255,0.08)",
                      padding: "12px",
                      display: "flex",
                      gap: "10px"
                    }}
                  >
                    {chk.fotoBukti ? (
                      <img
                        src={chk.fotoBukti}
                        alt={chk.tpsNama}
                        style={{ width: "65px", height: "65px", objectFit: "cover", borderRadius: "8px", border: "1px solid #10b981", cursor: "pointer" }}
                        onClick={() => setShowPhotoPreviewModal(chk.fotoBukti)}
                      />
                    ) : (
                      <div style={{ width: "65px", height: "65px", borderRadius: "8px", background: "rgba(15,23,42,0.6)", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" }}>
                        <FileImage size={24} />
                      </div>
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "0.82rem", fontWeight: "800", color: "#fff" }}>
                        {chk.tpsNama}
                      </div>
                      <div style={{ fontSize: "0.7rem", color: "#10b981", marginTop: "2px" }}>
                        ✓ Terangkut: <b>{chk.volumeDiangkut} Ton</b>
                      </div>
                      <div style={{ fontSize: "0.65rem", color: "var(--text-muted)", marginTop: "4px" }}>
                        Waktu: {new Date(chk.timestamp).toLocaleTimeString("id-ID")} WIB
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "40px 10px", color: "var(--text-muted)" }}>
                <Camera size={32} color="#64748b" style={{ marginBottom: "8px" }} />
                <p style={{ fontSize: "0.75rem" }}>Belum ada foto bukti pengangkutan tersimpan hari ini.</p>
              </div>
            )}
          </div>
        )}

      </div>

      {/* ======================================================== */}
      {/* MODAL LAPOR KENDALA LAPANGAN (AUTO RE-ROUTE)             */}
      {/* ======================================================== */}
      {showIncidentModal && (
        <div className="modal-overlay" onClick={() => setShowIncidentModal(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: "480px", width: "95vw" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header" style={{ borderBottom: "1px solid rgba(239, 68, 68, 0.3)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#ef4444" }}>
                <AlertOctagon size={20} />
                <h3 style={{ margin: 0, fontSize: "1rem" }}>Lapor Kendala Lapangan (Auto Re-Route)</h3>
              </div>
              <button className="modal-close-btn" onClick={() => setShowIncidentModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={submitIncidentReport} style={{ padding: "16px" }}>
              <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginBottom: "12px" }}>
                Laporan ini akan langsung menaikkan penalti ruas jalan menjadi <b>99.0x (Blokade)</b> dan memicu <b>Dynamic Re-route otomatis</b> pada rute truk Anda.
              </div>

              {/* Pilihan Ruas Jalan Terkendala */}
              <div className="form-group" style={{ marginBottom: "12px" }}>
                <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>
                  Ruas Jalan yang Mengalami Hambatan:
                </label>
                <select
                  className="select-input"
                  value={incidentForm.edgeId}
                  onChange={(e) => setIncidentForm({ ...incidentForm, edgeId: Number(e.target.value) })}
                  required
                >
                  {roadEdges.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nama || e.nama_jalan} (Panjang: {e.panjang_km} km)
                    </option>
                  ))}
                </select>
              </div>

              {/* Jenis Kendala */}
              <div className="form-group" style={{ marginBottom: "12px" }}>
                <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>
                  Kategori Kendala:
                </label>
                <select
                  className="select-input"
                  value={incidentForm.issueType}
                  onChange={(e) => setIncidentForm({ ...incidentForm, issueType: e.target.value })}
                >
                  <option value="Jalan Ditutup / Perbaikan Aspal">Jalan Ditutup / Perbaikan Aspal (Blokade Total)</option>
                  <option value="Pasar Tumpah / Macet Parah">Pasar Tumpah / Pedagang Meluber (Pasar Kolpajung/Sore)</option>
                  <option value="Pohon Tumbang / Kecelakaan">Pohon Tumbang / Kecelakaan Lalu Lintas</option>
                  <option value="Truk Terhambat Muatan / Mogok">Truk Terhambat Muatan / Gangguan Mesin</option>
                </select>
              </div>

              {/* Foto Bukti Kendala */}
              <div className="form-group" style={{ marginBottom: "12px" }}>
                <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>
                  Foto Bukti Kendala Jalan (Opsional):
                </label>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  ref={incidentFileInputRef}
                  onChange={handleIncidentPhotoCapture}
                  style={{ display: "none" }}
                />
                {incidentForm.fotoKendala ? (
                  <div style={{ position: "relative" }}>
                    <img
                      src={incidentForm.fotoKendala}
                      alt="Kendala"
                      style={{ width: "100%", height: "100px", objectFit: "cover", borderRadius: "8px", border: "1px solid #ef4444" }}
                    />
                    <button
                      type="button"
                      onClick={() => setIncidentForm({ ...incidentForm, fotoKendala: null })}
                      style={{ position: "absolute", top: "4px", right: "4px", background: "rgba(0,0,0,0.7)", color: "#fff", border: "none", borderRadius: "50%", width: "20px", height: "20px", cursor: "pointer" }}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => incidentFileInputRef.current?.click()}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px dashed rgba(239,68,68,0.4)",
                      background: "rgba(239,68,68,0.08)",
                      color: "#fca5a5",
                      fontSize: "0.72rem",
                      fontWeight: "600",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      cursor: "pointer"
                    }}
                  >
                    <Camera size={14} /> Ambil Foto Kondisi Jalan
                  </button>
                )}
              </div>

              {/* Catatan / Keterangan */}
              <div className="form-group" style={{ marginBottom: "14px" }}>
                <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>
                  Catatan Lapangan Tambahan:
                </label>
                <textarea
                  className="text-input"
                  rows={2}
                  placeholder="Contoh: Akses Pasar Kolpajung dialihkan ke Jl. Ronggosukowati Barat..."
                  value={incidentForm.keterangan}
                  onChange={(e) => setIncidentForm({ ...incidentForm, keterangan: e.target.value })}
                  style={{ fontSize: "0.75rem", resize: "none" }}
                />
              </div>

              <div className="modal-footer" style={{ borderTop: "1px solid var(--border-color)", padding: "10px 0 0", display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  className="btn-secondary-action"
                  onClick={() => setShowIncidentModal(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ background: "#ef4444", borderColor: "#dc2626" }}
                  disabled={incidentLoading}
                >
                  {incidentLoading ? <RefreshCw size={14} className="spin" /> : <AlertOctagon size={14} />}
                  <span>Kirim Laporan & Re-route</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Preview Full Image */}
      {showPhotoPreviewModal && (
        <div className="modal-overlay" onClick={() => setShowPhotoPreviewModal(null)}>
          <div style={{ maxWidth: "600px", width: "90vw", position: "relative" }} onClick={(e) => e.stopPropagation()}>
            <img
              src={showPhotoPreviewModal}
              alt="Bukti Pengangkutan Full"
              style={{ width: "100%", maxHeight: "80vh", objectFit: "contain", borderRadius: "12px", border: "2px solid #10b981" }}
            />
            <button
              onClick={() => setShowPhotoPreviewModal(null)}
              style={{ position: "absolute", top: "10px", right: "10px", background: "rgba(0,0,0,0.8)", color: "#fff", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
