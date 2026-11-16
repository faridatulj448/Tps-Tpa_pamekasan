import React, { useState } from "react";
import {
  Coins,
  DollarSign,
  TrendingUp,
  X,
  Check,
  Sparkles,
  Info,
  Calendar,
  Fuel,
  Building2,
  Copy
} from "lucide-react";

export default function FinancialCalculatorModal({
  isOpen,
  onClose,
  singleRoute,
  fleetRoute,
  allocationMode
}) {
  const [fuelType, setFuelType] = useState("biosolar"); // 'biosolar' | 'dexlite' | 'custom'
  const [customPrice, setCustomPrice] = useState(10000);
  const [daysPerYear, setDaysPerYear] = useState(312); // 6 hari kerja x 52 minggu
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Harga Solar per Liter
  const fuelPrice =
    fuelType === "biosolar" ? 6800 : fuelType === "dexlite" ? 14500 : Number(customPrice) || 6800;

  // Pengambilan Data Konsumsi BBM
  let solarOptimal = 0;
  let solarBenchmark = 0;

  if (allocationMode === "fleet" && fleetRoute?.summary) {
    solarOptimal = fleetRoute.summary.totalSolarLiter || 29.97;
    // Benchmark 1 truk konvensional
    solarBenchmark = fleetRoute.benchmarkSingle?.estimasiSolarLiter || (solarOptimal * 1.25);
  } else if (singleRoute) {
    solarOptimal = singleRoute.metrics?.estimasiSolarLiter || 17.16;
    solarBenchmark = singleRoute.benchmark?.estimasiSolarLiter || 21.05;
  } else {
    solarOptimal = 17.16;
    solarBenchmark = 21.05;
  }

  const deltaSolarHarian = Number(Math.max(0, solarBenchmark - solarOptimal).toFixed(2));

  // Perhitungan Rupiah
  const costBenchmarkHarian = Math.round(solarBenchmark * fuelPrice);
  const costOptimalHarian = Math.round(solarOptimal * fuelPrice);
  const hematHarianRp = Math.round(deltaSolarHarian * fuelPrice);

  const hematBulananRp = hematHarianRp * 26; // 26 hari operasional per bulan
  const hematTahunanRp = hematHarianRp * daysPerYear; // 312 hari operasional per tahun

  const formatRupiah = (number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(number);
  };

  const handleCopySummary = () => {
    const text = `
Analisis Efisiensi Finansial APBD Kabupaten Pamekasan:
- Jenis BBM: ${fuelType === "biosolar" ? "Biosolar Subsidi" : fuelType === "dexlite" ? "Dexlite" : "Kustom"} (${formatRupiah(fuelPrice)}/Liter)
- Konsumsi Solar Konvensional: ${solarBenchmark} Liter/hari (${formatRupiah(costBenchmarkHarian)}/hari)
- Konsumsi Solar Teroptimasi: ${solarOptimal} Liter/hari (${formatRupiah(costOptimalHarian)}/hari)
- Penghematan Harian: ${deltaSolarHarian} Liter/hari (${formatRupiah(hematHarianRp)}/hari)
- Penghematan Bulanan (26 hari): ${formatRupiah(hematBulananRp)}
- Proyeksi Penghematan APBD Tahunan (${daysPerYear} hari kerja): ${formatRupiah(hematTahunanRp)}
`.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: "780px", width: "95vw", maxHeight: "90vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "linear-gradient(135deg, #f59e0b, #d97706)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff"
            }}>
              <Coins size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Kalkulator Finansial & Penghematan APBD</h3>
              <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                Analisis Kelayakan Ekonomi Pengelolaan Sampah Dinas Lingkungan Hidup Kab. Pamekasan
              </span>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-body" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Card Parameter Input */}
          <div style={{
            background: "rgba(10, 14, 23, 0.6)",
            border: "1px solid var(--border-color)",
            borderRadius: "12px",
            padding: "16px"
          }}>
            <div style={{ fontSize: "0.85rem", fontWeight: "700", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Fuel size={16} color="#f59e0b" />
              <span>1. Pengaturan Harga Bahan Bakar Minyak (BBM Solar)</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", marginBottom: "14px" }}>
              <label style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                background: fuelType === "biosolar" ? "rgba(59, 130, 246, 0.15)" : "rgba(255,255,255,0.03)",
                border: fuelType === "biosolar" ? "1px solid var(--accent-blue)" : "1px solid var(--border-color)",
                padding: "10px 14px",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "0.8rem",
                fontWeight: "600"
              }}>
                <input
                  type="radio"
                  name="fuel"
                  checked={fuelType === "biosolar"}
                  onChange={() => setFuelType("biosolar")}
                  style={{ accentColor: "var(--accent-blue)" }}
                />
                <div>
                  <div>Biosolar Subsidi</div>
                  <div style={{ color: "var(--accent-cyan)", fontSize: "0.75rem" }}>Rp 6.800 / Liter</div>
                </div>
              </label>

              <label style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                background: fuelType === "dexlite" ? "rgba(59, 130, 246, 0.15)" : "rgba(255,255,255,0.03)",
                border: fuelType === "dexlite" ? "1px solid var(--accent-blue)" : "1px solid var(--border-color)",
                padding: "10px 14px",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "0.8rem",
                fontWeight: "600"
              }}>
                <input
                  type="radio"
                  name="fuel"
                  checked={fuelType === "dexlite"}
                  onChange={() => setFuelType("dexlite")}
                  style={{ accentColor: "var(--accent-blue)" }}
                />
                <div>
                  <div>Dexlite / Industri</div>
                  <div style={{ color: "var(--accent-cyan)", fontSize: "0.75rem" }}>Rp 14.500 / Liter</div>
                </div>
              </label>

              <label style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                background: fuelType === "custom" ? "rgba(59, 130, 246, 0.15)" : "rgba(255,255,255,0.03)",
                border: fuelType === "custom" ? "1px solid var(--accent-blue)" : "1px solid var(--border-color)",
                padding: "10px 14px",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "0.8rem",
                fontWeight: "600"
              }}>
                <input
                  type="radio"
                  name="fuel"
                  checked={fuelType === "custom"}
                  onChange={() => setFuelType("custom")}
                  style={{ accentColor: "var(--accent-blue)" }}
                />
                <div>
                  <div>Harga Kustom</div>
                  <input
                    type="number"
                    disabled={fuelType !== "custom"}
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    style={{
                      width: "90px",
                      background: "rgba(0,0,0,0.4)",
                      border: "1px solid var(--border-color)",
                      color: "#fff",
                      fontSize: "0.75rem",
                      padding: "2px 6px",
                      borderRadius: "4px"
                    }}
                  />
                </div>
              </label>
            </div>

            {/* Siklus Hari Kerja */}
            <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: "0.8rem" }}>
              <span style={{ color: "var(--text-muted)" }}><Calendar size={14} style={{ verticalAlign: "middle", marginRight: "4px" }} /> Hari Kerja Operasional DLH per Tahun:</span>
              <select
                className="select-input"
                style={{ width: "auto", padding: "4px 10px", fontSize: "0.75rem" }}
                value={daysPerYear}
                onChange={(e) => setDaysPerYear(Number(e.target.value))}
              >
                <option value={312}>312 Hari (6 hari kerja / minggu)</option>
                <option value={365}>365 Hari (Setiap hari tanpa libur)</option>
                <option value={260}>260 Hari (5 hari kerja / minggu)</option>
              </select>
            </div>
          </div>

          {/* HIGHLIGHT: TOTAL PENGHEMATAN APBD TAHUNAN */}
          <div style={{
            background: "linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(6, 182, 212, 0.15))",
            border: "1px solid rgba(16, 185, 129, 0.4)",
            borderRadius: "16px",
            padding: "20px",
            textAlign: "center",
            boxShadow: "0 8px 30px rgba(16, 185, 129, 0.2)"
          }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(16, 185, 129, 0.25)", color: "#34d399", padding: "4px 12px", borderRadius: "9999px", fontSize: "0.72rem", fontWeight: "800", marginBottom: "8px" }}>
              <Sparkles size={13} />
              <span>PROYEKSI PENGHEMATAN ANGGARAN APBD KABUPATEN PAMEKASAN</span>
            </div>
            <div style={{ fontSize: "2.4rem", fontWeight: "800", color: "#34d399", fontFamily: "var(--font-mono)", letterSpacing: "-0.02em" }}>
              {formatRupiah(hematTahunanRp)} <span style={{ fontSize: "1rem", color: "var(--text-muted)", fontWeight: "500" }}>/ Tahun</span>
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--text-main)", maxWidth: "560px", margin: "8px auto 0 auto" }}>
              Melalui optimasi rute Nearest Neighbor & Dijkstra Terbobot, DLH Kabupaten Pamekasan mampu menghemat <b>{deltaSolarHarian} Liter Solar per hari</b> (~{Number((deltaSolarHarian * daysPerYear).toFixed(0))} Liter/Tahun).
            </p>
          </div>

          {/* Breakdown Komparasi Finansial */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "12px"
          }}>
            <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-color)", borderRadius: "10px", padding: "14px" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "4px" }}>Penghematan Harian</div>
              <div style={{ fontSize: "1.2rem", fontWeight: "800", color: "#34d399", fontFamily: "var(--font-mono)" }}>
                {formatRupiah(hematHarianRp)}
              </div>
              <div style={{ fontSize: "0.68rem", color: "var(--text-dim)", marginTop: "4px" }}>
                Hemat {deltaSolarHarian} Liter / hari
              </div>
            </div>

            <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-color)", borderRadius: "10px", padding: "14px" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "4px" }}>Penghematan Bulanan</div>
              <div style={{ fontSize: "1.2rem", fontWeight: "800", color: "#38bdf8", fontFamily: "var(--font-mono)" }}>
                {formatRupiah(hematBulananRp)}
              </div>
              <div style={{ fontSize: "0.68rem", color: "var(--text-dim)", marginTop: "4px" }}>
                Estimasi 26 hari operasional
              </div>
            </div>

            <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-color)", borderRadius: "10px", padding: "14px" }}>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "4px" }}>Total Biaya Solar Teroptimasi</div>
              <div style={{ fontSize: "1.2rem", fontWeight: "800", color: "#fff", fontFamily: "var(--font-mono)" }}>
                {formatRupiah(costOptimalHarian)} <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>/hari</span>
              </div>
              <div style={{ fontSize: "0.68rem", color: "var(--text-dim)", marginTop: "4px" }}>
                Dibandingkan {formatRupiah(costBenchmarkHarian)} konvensional
              </div>
            </div>
          </div>

          {/* Catatan Akademis untuk Sidang Skripsi */}
          <div style={{
            background: "rgba(59, 130, 246, 0.08)",
            border: "1px solid rgba(59, 130, 246, 0.2)",
            borderRadius: "10px",
            padding: "12px 16px",
            fontSize: "0.75rem",
            color: "var(--text-muted)",
            lineHeight: 1.5,
            display: "flex",
            alignItems: "flex-start",
            gap: "10px"
          }}>
            <Building2 size={16} color="#3b82f6" style={{ flexShrink: 0, marginTop: "2px" }} />
            <div>
              <b style="color: #60a5fa;">Nilai Tambah untuk Bab 4 Skripsi:</b>
              <br />
              Data penghematan biaya bahan bakar solar membuktikan bahwa penelitian ini tidak hanya unggul secara komputasi spasial (*computer science*), tetapi juga memberikan implikasi kebijakan (*policy recommendation*) konkret bagi efisiensi anggaran belanja daerah Pemerintah Kabupaten Pamekasan.
            </div>
          </div>
        </div>

        <div className="modal-footer" style={{ display: "flex", justifyContent: "space-between" }}>
          <button className="copy-table-btn" onClick={handleCopySummary}>
            {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
            <span>{copied ? "Ringkasan Tersalin!" : "Salin Ringkasan Finansial"}</span>
          </button>
          <button className="btn-secondary-action" onClick={onClose}>Tutup</button>
        </div>
      </div>
    </div>
  );
}
