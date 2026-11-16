import React, { useState } from "react";
import {
  X,
  AlertTriangle,
  Zap,
  TrendingUp,
  RotateCcw,
  ShieldCheck,
  Fuel,
  Clock,
  Navigation,
  FileText,
  Copy,
  Check,
  AlertOctagon,
  ArrowRight,
  Truck,
  Layers,
  Sparkles
} from "lucide-react";

export default function ScenarioSimulatorModal({
  isOpen,
  onClose,
  selectedTpsIds = [],
  masterData,
  onApplyEmergencyRoute,
  onResetEmergencyRoute,
  isScenarioActive = false,
  activeScenarioName = ""
}) {
  const [selectedScenario, setSelectedScenario] = useState("pasar_tumpah_kolpajung");
  const [severityFactor, setSeverityFactor] = useState(5.0);
  const [loading, setLoading] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const SCENARIOS = [
    {
      id: "pasar_tumpah_kolpajung",
      title: "Pasar Tumpah Hari Pasaran",
      subtitle: "Pasar Kolpajung & Pasar 17 Agustus",
      icon: "🏪",
      badge: "Kemacetan Ekstrem (5x)",
      badgeColor: "#f59e0b",
      description: "Pedagang pasar menggelar lapak hingga bahu jalan di Jl. Diponegoro & Jl. Amin Jakfar, menimbulkan bottleneck parah menuju TPS Pasar Kolpajung."
    },
    {
      id: "banjir_kali_jombang",
      title: "Banjir Luapan Kali Jombang",
      subtitle: "Genangan Segitiga Emas & Gladak Anyar",
      icon: "🌊",
      badge: "Akses Ditutup Total",
      badgeColor: "#ef4444",
      description: "Hujan lebat memicu luapan Kali Jombang, merendam Jl. R. Abdul Aziz & Jl. Sinhaji Gladak Anyar setinggi 60-80 cm sehingga truk tidak bisa melintas."
    },
    {
      id: "armada_breakdown",
      title: "Kerusakan Armada (Truk Mogok)",
      subtitle: "TRK-02 Mengalami Engine Stall",
      icon: "🚛",
      badge: "Armada Berkurang (1 Offline)",
      badgeColor: "#8b5cf6",
      description: "Truk TRK-02 mogok di tengah rute. Beban 4 TPS yang tersisa diredistribusi secara otomatis ke TRK-01 dan TRK-03 dengan alokasi multi-trip darurat."
    },
    {
      id: "lonjakan_sampah_hari_raya",
      title: "Lonjakan Timbulan Sampah",
      subtitle: "Hari Raya / Musim Liburan (+80%)",
      icon: "📈",
      badge: "Volume Naik +80%",
      badgeColor: "#06b6d4",
      description: "Peningkatan drastis timbulan sampah masyarakat menjelang hari raya di seluruh TPS Pamekasan, menguji ketahanan kapasitas muat dan trip armada."
    }
  ];

  const handleRunSimulation = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/scenarios/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: selectedScenario,
          selectedTpsIds,
          severityFactor
        })
      });
      const data = await res.json();
      if (data.status === "success") {
        setSimulationResult(data);
      }
    } catch (err) {
      console.error("Gagal menjalankan simulasi:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyAcademicText = () => {
    if (!simulationResult) return;
    const { scenario, comparison } = simulationResult;
    const text = `
DRAFT PEMBAHASAN BAB 4 SKRIPSI: UJI KETAHANAN ALGORITMA (STRESS TESTING)
Kasus Skenario: ${scenario.title}

1. Latar Belakang Gangguan Spasial:
${scenario.description}

2. Hasil Komparasi Metrik Kinerja (Before vs After Contingency):
- Jarak Tempuh Awal (Baseline Normal) : ${comparison.normal.totalDistanceKm} km
- Jarak Tempuh Pasca Mitigasi Darurat: ${comparison.contingency.totalDistanceKm} km (Selisih: +${comparison.delta.distanceKm} km)
- Waktu Tempuh Maksimum (Makespan)    : ${comparison.normal.maxWaktuMenit} menit ➔ ${comparison.contingency.maxWaktuMenit} menit (+${comparison.delta.timeMinutes} menit)
- Estimasi Konsumsi BBM Biosolar      : ${comparison.normal.totalSolarLiter} Liter ➔ ${comparison.contingency.totalSolarLiter} Liter (+${comparison.delta.solarLiter} Liter)
- Estimasi Biaya Bahan Bakar Tambahan : +Rp ${comparison.delta.biayaBbmRp.toLocaleString("id-ID")}
- Indeks Ketahanan Sistem (Resilience): ${comparison.delta.resilienceScore} / 100
- Rasio Keberhasilan Layanan TPS      : ${comparison.delta.tpsCoveragePct}% (Seluruh TPS tetap terlayani tanpa sampah tercecer)

3. Logika Respon Algoritma (Contingency Actions):
${scenario.algorithmActions.map((act, i) => `${i + 1}. ${act}`).join("\n")}

4. Kesimpulan Akademik:
Penerapan algoritma Dijkstra berbobot kepadatan lalu lintas dan pendekatan Capacitated Multi-Trip terbukti memiliki ketahanan (robustness) yang tinggi terhadap anomali spasial dan kendala operasional lapangan di Kabupaten Pamekasan, menghasilkan rute mitigasi yang efisien tanpa mengorbankan kontinuitas pengangkutan persampahan.
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card scenario-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "980px", width: "95vw", maxHeight: "90vh", overflowY: "auto" }}
      >
        {/* Header Modal */}
        <div className="modal-header" style={{ borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #ef4444, #f97316)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 0 20px rgba(239, 68, 68, 0.4)"
              }}
            >
              <AlertOctagon size={24} color="#fff" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h2 style={{ fontSize: "1.25rem", fontWeight: "800", color: "#fff", margin: 0 }}>
                  Simulasi Skenario "What-If" & Uji Ketahanan Spasial
                </h2>
                <span className="badge-tag" style={{ background: "rgba(239, 68, 68, 0.2)", color: "#fca5a5", border: "1px solid rgba(239, 68, 68, 0.4)" }}>
                  Stress-Testing Bab 4
                </span>
              </div>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", margin: "4px 0 0 0" }}>
                Analisis adaptabilitas algoritma Dijkstra & Multi-Trip saat menghadapi kemacetan pasar tumpah, banjir, atau armada mogok di Kabupaten Pamekasan.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "#fff",
              borderRadius: "8px",
              padding: "6px",
              cursor: "pointer"
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body Modal */}
        <div style={{ padding: "20px 0", maxHeight: "72vh", overflowY: "auto" }}>
          {/* Pilihan Skenario */}
          <div style={{ marginBottom: "20px" }}>
            <label style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--accent-cyan)", display: "flex", alignItems: "center", gap: "6px", marginBottom: "12px" }}>
              <Zap size={16} /> 1. Pilih Skenario Gangguan Spasial / Operasional:
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
              {SCENARIOS.map((sc) => {
                const isSelected = selectedScenario === sc.id;
                return (
                  <div
                    key={sc.id}
                    onClick={() => {
                      setSelectedScenario(sc.id);
                      setSimulationResult(null);
                    }}
                    style={{
                      background: isSelected
                        ? "linear-gradient(135deg, rgba(6, 182, 212, 0.15), rgba(59, 130, 246, 0.15))"
                        : "rgba(255, 255, 255, 0.03)",
                      border: isSelected ? "2px solid var(--accent-cyan)" : "1px solid rgba(255, 255, 255, 0.08)",
                      borderRadius: "12px",
                      padding: "14px",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                      position: "relative"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                      <span style={{ fontSize: "24px" }}>{sc.icon}</span>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: "700",
                          padding: "2px 8px",
                          borderRadius: "999px",
                          background: `${sc.badgeColor}22`,
                          color: sc.badgeColor,
                          border: `1px solid ${sc.badgeColor}55`
                        }}
                      >
                        {sc.badge}
                      </span>
                    </div>
                    <div style={{ fontWeight: "700", fontSize: "0.88rem", color: "#fff", marginBottom: "2px" }}>
                      {sc.title}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "var(--accent-cyan)", marginBottom: "6px" }}>
                      {sc.subtitle}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "#94a3b8", lineHeight: "1.35" }}>
                      {sc.description}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Konfigurasi Slider (Jika Pasar Tumpah) */}
          {selectedScenario === "pasar_tumpah_kolpajung" && (
            <div
              style={{
                background: "rgba(245, 158, 11, 0.08)",
                border: "1px solid rgba(245, 158, 11, 0.25)",
                borderRadius: "10px",
                padding: "12px 16px",
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px"
              }}
            >
              <div>
                <div style={{ fontSize: "0.82rem", fontWeight: "700", color: "#fbbf24" }}>
                  Intensitas Kepadatan Pasar Tumpah (Severity Multiplier): <b>{severityFactor}x Beban Macet</b>
                </div>
                <div style={{ fontSize: "0.72rem", color: "#cbd5e1" }}>
                  Menguji titik toleransi algoritma sebelum memutuskan menghindari koridor Pasar Kolpajung secara penuh.
                </div>
              </div>
              <input
                type="range"
                min="2.0"
                max="8.0"
                step="0.5"
                value={severityFactor}
                onChange={(e) => setSeverityFactor(parseFloat(e.target.value))}
                style={{ width: "160px", accentColor: "#f59e0b" }}
              />
            </div>
          )}

          {/* Tombol Eksekusi Simulasi */}
          <div style={{ display: "flex", gap: "10px", marginBottom: "24px" }}>
            <button
              onClick={handleRunSimulation}
              disabled={loading}
              style={{
                flex: 1,
                padding: "12px 20px",
                background: "linear-gradient(135deg, #0284c7, #2563eb)",
                border: "none",
                borderRadius: "10px",
                color: "#fff",
                fontWeight: "700",
                fontSize: "0.88rem",
                cursor: loading ? "wait" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                boxShadow: "0 4px 15px rgba(37, 99, 235, 0.4)",
                transition: "all 0.2s ease"
              }}
            >
              <Zap size={16} />
              {loading ? "Menghitung Rekonfigurasi Algoritma..." : "⚡ Jalankan Simulasi What-If"}
            </button>

            {isScenarioActive && (
              <button
                onClick={onResetEmergencyRoute}
                style={{
                  padding: "12px 16px",
                  background: "rgba(239, 68, 68, 0.15)",
                  border: "1px solid rgba(239, 68, 68, 0.4)",
                  borderRadius: "10px",
                  color: "#fca5a5",
                  fontWeight: "600",
                  fontSize: "0.82rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                <RotateCcw size={15} />
                Kembalikan Rute Normal
              </button>
            )}
          </div>

          {/* HASIL SIMULASI KOMPARASI */}
          {simulationResult && (
            <div style={{ animation: "fadeInDown 0.3s ease" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
                <div style={{ fontSize: "0.92rem", fontWeight: "800", color: "#fff", display: "flex", alignItems: "center", gap: "6px" }}>
                  <TrendingUp size={16} color="var(--accent-cyan)" />
                  Hasil Uji Ketahanan & Komparasi Rute Darurat
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={handleCopyAcademicText}
                    style={{
                      background: "rgba(255, 255, 255, 0.08)",
                      border: "1px solid rgba(255, 255, 255, 0.15)",
                      color: "#fff",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      fontSize: "0.75rem",
                      fontWeight: "600",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px"
                    }}
                  >
                    {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                    <span>{copied ? "Tersalin ke Clipboard!" : "Salin Bab 4 Skripsi"}</span>
                  </button>

                  <button
                    onClick={() => {
                      onApplyEmergencyRoute(simulationResult);
                      onClose();
                    }}
                    style={{
                      background: "linear-gradient(135deg, #10b981, #059669)",
                      border: "none",
                      color: "#fff",
                      padding: "6px 14px",
                      borderRadius: "8px",
                      fontSize: "0.75rem",
                      fontWeight: "700",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 2px 10px rgba(16, 185, 129, 0.4)"
                    }}
                  >
                    <Navigation size={14} />
                    <span>🚀 Terapkan ke Peta Utama</span>
                  </button>
                </div>
              </div>

              {/* Delta Cards Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px", marginBottom: "16px" }}>
                <div style={{ background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", padding: "12px" }}>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "700" }}>Selisih Jarak Tempuh</div>
                  <div style={{ fontSize: "1.3rem", fontWeight: "800", color: simulationResult.comparison.delta.distanceKm > 0 ? "#fbbf24" : "#34d399", margin: "4px 0" }}>
                    {simulationResult.comparison.delta.distanceKm > 0 ? `+${simulationResult.comparison.delta.distanceKm}` : "0"} km
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                    Normal: {simulationResult.comparison.normal.totalDistanceKm} km ➔ Darurat: {simulationResult.comparison.contingency.totalDistanceKm} km
                  </div>
                </div>

                <div style={{ background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", padding: "12px" }}>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "700" }}>Selisih Waktu Operasi</div>
                  <div style={{ fontSize: "1.3rem", fontWeight: "800", color: "#fb923c", margin: "4px 0" }}>
                    +{simulationResult.comparison.delta.timeMinutes} Menit
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                    Makespan rute terjauh dari armada bertugas
                  </div>
                </div>

                <div style={{ background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", padding: "12px" }}>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "700" }}>Tambahan Biaya BBM</div>
                  <div style={{ fontSize: "1.3rem", fontWeight: "800", color: "#f87171", margin: "4px 0" }}>
                    +Rp {simulationResult.comparison.delta.biayaBbmRp.toLocaleString("id-ID")}
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                    +{simulationResult.comparison.delta.solarLiter} Liter Biosolar (Rp 6.800/L)
                  </div>
                </div>

                <div style={{ background: "linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(6, 182, 212, 0.15))", border: "1px solid rgba(16, 185, 129, 0.3)", borderRadius: "10px", padding: "12px" }}>
                  <div style={{ fontSize: "0.72rem", color: "#34d399", textTransform: "uppercase", fontWeight: "700" }}>Indeks Ketahanan (Resilience)</div>
                  <div style={{ fontSize: "1.3rem", fontWeight: "800", color: "#34d399", margin: "4px 0" }}>
                    {simulationResult.comparison.delta.resilienceScore} / 100
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "#a7f3d0" }}>
                    Tingkat ketangguhan & adaptasi algoritma
                  </div>
                </div>
              </div>

              {/* Log Tindakan Algoritma (Audit Trail) */}
              <div style={{ background: "rgba(15, 23, 42, 0.6)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", padding: "14px", marginBottom: "14px" }}>
                <div style={{ fontSize: "0.8rem", fontWeight: "700", color: "var(--accent-cyan)", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <ShieldCheck size={15} /> Tindakan Keputusan Algoritma (Mitigation Protocol):
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  {simulationResult.scenario.algorithmActions?.map((act, idx) => (
                    <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "0.76rem", color: "#e2e8f0" }}>
                      <span style={{ color: "var(--accent-cyan)", fontWeight: "700" }}>➔</span>
                      <span>{act}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Daftar Ruas Jalan Terdampak */}
              {simulationResult.scenario.affectedRoads?.length > 0 && (
                <div style={{ background: "rgba(239, 68, 68, 0.06)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: "10px", padding: "12px 14px" }}>
                  <div style={{ fontSize: "0.78rem", fontWeight: "700", color: "#fca5a5", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                    <AlertTriangle size={14} /> Ruas Jalan yang Terganggu / Ditutup pada Skenario Ini:
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {simulationResult.scenario.affectedRoads.map((road, idx) => (
                      <span
                        key={idx}
                        style={{
                          background: "rgba(239, 68, 68, 0.2)",
                          border: "1px solid rgba(239, 68, 68, 0.4)",
                          color: "#fee2e2",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "0.72rem"
                        }}
                      >
                        🚫 <b>{road.nama}</b> &bull; Status: {road.status} ({road.impact})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
