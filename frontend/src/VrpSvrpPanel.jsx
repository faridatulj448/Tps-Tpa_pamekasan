// =====================================================================
// VrpSvrpPanel.jsx — Panel UI untuk VRP (Clarke-Wright Savings)
//                     dan SVRP (Stochastic Monte Carlo)
// =====================================================================
import React, { useState } from "react";
import {
  Route,
  Shuffle,
  BarChart2,
  Zap,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  Fuel,
  Layers,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Info,
  Activity
} from "lucide-react";

export default function VrpSvrpPanel({ selectedTpsIds = [], masterData, apiBase, showToast }) {
  const [activeAlgo, setActiveAlgo] = useState("vrp"); // 'vrp' | 'svrp'

  // VRP State
  const [vrpArmadaId, setVrpArmadaId] = useState("TRK-01");
  const [vrpUseEuclidean, setVrpUseEuclidean] = useState(false);
  const [vrpResult, setVrpResult] = useState(null);
  const [vrpLoading, setVrpLoading] = useState(false);
  const [showSavingsMatrix, setShowSavingsMatrix] = useState(false);
  const [showRouteDetail, setShowRouteDetail] = useState(null);

  // SVRP State
  const [svrpArmadaId, setSvrpArmadaId] = useState("TRK-01");
  const [svrpNumSim, setSvrpNumSim] = useState(100);
  const [svrpServiceLevel, setSvrpServiceLevel] = useState(0.95);
  const [svrpVariance, setSvrpVariance] = useState(0.2);
  const [svrpResult, setSvrpResult] = useState(null);
  const [svrpLoading, setSvrpLoading] = useState(false);

  const armadaList = masterData?.armada || [];

  // -------------------------------------------------------
  // VRP Handler
  // -------------------------------------------------------
  const handleRunVRP = async () => {
    if (selectedTpsIds.length === 0) {
      showToast("Pilih minimal 1 TPS di tab Peta & Optimasi!");
      return;
    }
    setVrpLoading(true);
    setVrpResult(null);
    try {
      const res = await fetch(`${apiBase}/route/vrp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedTpsIds,
          armadaId: vrpArmadaId,
          useEuclidean: vrpUseEuclidean
        })
      });
      const json = await res.json();
      if (json.status === "success") {
        setVrpResult(json);
        showToast(`VRP Clarke-Wright selesai! ${json.vrpResult.totalRoutes} rute dioptimalkan.`);
      } else {
        showToast("Gagal menjalankan VRP: " + (json.message || "Error"));
      }
    } catch (err) {
      showToast("Gagal menghubungi server backend!");
      console.error(err);
    } finally {
      setVrpLoading(false);
    }
  };

  // -------------------------------------------------------
  // SVRP Handler
  // -------------------------------------------------------
  const handleRunSVRP = async () => {
    if (selectedTpsIds.length === 0) {
      showToast("Pilih minimal 1 TPS di tab Peta & Optimasi!");
      return;
    }
    setSvrpLoading(true);
    setSvrpResult(null);
    try {
      const res = await fetch(`${apiBase}/route/svrp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedTpsIds,
          armadaId: svrpArmadaId,
          numSimulations: svrpNumSim,
          serviceLevel: svrpServiceLevel,
          varianceFactor: svrpVariance
        })
      });
      const json = await res.json();
      if (json.status === "success") {
        setSvrpResult(json);
        showToast(`SVRP Monte Carlo selesai! ${svrpNumSim} simulasi dijalankan.`);
      } else {
        showToast("Gagal menjalankan SVRP: " + (json.message || "Error"));
      }
    } catch (err) {
      showToast("Gagal menghubungi server backend!");
      console.error(err);
    } finally {
      setSvrpLoading(false);
    }
  };

  // -------------------------------------------------------
  // Helper: CSS Bar Chart
  // -------------------------------------------------------
  const BarChart = ({ data, maxVal, colorFn, labelKey, valKey, unit = "" }) => {
    if (!data || data.length === 0) return null;
    const max = maxVal || Math.max(...data.map(d => d[valKey])) || 1;
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        {data.map((item, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ width: "90px", fontSize: "11px", color: "var(--text-muted)", textAlign: "right", flexShrink: 0 }}>
              {item[labelKey]}
            </div>
            <div style={{ flex: 1, background: "rgba(255,255,255,0.05)", borderRadius: "4px", height: "18px", overflow: "hidden" }}>
              <div
                style={{
                  width: `${Math.max(2, (item[valKey] / max) * 100)}%`,
                  height: "100%",
                  background: colorFn ? colorFn(item, i) : "var(--accent-cyan)",
                  borderRadius: "4px",
                  transition: "width 0.6s ease"
                }}
              />
            </div>
            <div style={{ width: "60px", fontSize: "11px", color: "var(--text-main)", flexShrink: 0 }}>
              {typeof item[valKey] === "number" ? item[valKey].toFixed(2) : item[valKey]}{unit}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // -------------------------------------------------------
  // VRP Render
  // -------------------------------------------------------
  const renderVRP = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Config Card */}
      <div className="vrp-config-card">
        <div className="vrp-section-title">
          <Route size={16} color="var(--accent-purple)" />
          Konfigurasi VRP Clarke-Wright Savings
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "12px" }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px", display: "block" }}>Armada / Truk</label>
            <select
              className="form-input"
              value={vrpArmadaId}
              onChange={e => setVrpArmadaId(e.target.value)}
              style={{ fontSize: "13px", padding: "8px 10px" }}
            >
              {armadaList.map(a => (
                <option key={a.id} value={a.id}>
                  {a.id} — {a.plat_nomor} ({a.kapasitas_ton} ton)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px", display: "block" }}>Mode Jarak</label>
            <div style={{ display: "flex", gap: "6px", marginTop: "2px" }}>
              <button
                onClick={() => setVrpUseEuclidean(false)}
                className={`vrp-toggle-btn ${!vrpUseEuclidean ? "active-purple" : ""}`}
              >
                Network (Dijkstra)
              </button>
              <button
                onClick={() => setVrpUseEuclidean(true)}
                className={`vrp-toggle-btn ${vrpUseEuclidean ? "active-purple" : ""}`}
              >
                Euclidean
              </button>
            </div>
          </div>
        </div>

        <div style={{ marginTop: "12px", padding: "10px", background: "rgba(139, 92, 246, 0.07)", borderRadius: "8px", border: "1px solid rgba(139, 92, 246, 0.2)" }}>
          <div style={{ fontSize: "12px", color: "rgba(139, 92, 246, 0.9)", fontWeight: 600, marginBottom: "4px" }}>
            Rumus Savings Clarke-Wright:
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "#c4b5fd", letterSpacing: "0.02em" }}>
            S(i,j) = d(depot,i) + d(depot,j) − d(i,j)
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>
            Rute dengan savings tertinggi digabung → mengurangi total jarak tempuh armada
          </div>
        </div>

        <div style={{ marginTop: "12px", fontSize: "12px", color: "var(--text-muted)" }}>
          TPS dipilih: <span style={{ color: "var(--accent-purple)", fontWeight: 700 }}>{selectedTpsIds.length} lokasi</span>
          {selectedTpsIds.length === 0 && (
            <span style={{ color: "var(--accent-amber)", marginLeft: "8px" }}>
              ⚠ Pilih TPS di tab Peta & Optimasi
            </span>
          )}
        </div>

        <button
          onClick={handleRunVRP}
          disabled={vrpLoading || selectedTpsIds.length === 0}
          className="vrp-run-btn purple"
        >
          {vrpLoading ? (
            <>
              <span className="vrp-spinner" />
              Menjalankan Clarke-Wright Savings...
            </>
          ) : (
            <>
              <Zap size={16} />
              Jalankan VRP Clarke-Wright
            </>
          )}
        </button>
      </div>

      {/* Results */}
      {vrpResult && (
        <>
          {/* Metric Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
            <div className="vrp-metric-card purple">
              <div className="vrp-metric-label"><Route size={12} /> Total Rute VRP</div>
              <div className="vrp-metric-val purple">{vrpResult.vrpResult?.totalRoutes}</div>
              <div className="vrp-metric-sub">Rute paralel</div>
            </div>
            <div className="vrp-metric-card purple">
              <div className="vrp-metric-label"><TrendingDown size={12} /> Jarak Total</div>
              <div className="vrp-metric-val purple">{vrpResult.vrpResult?.totalDistanceKm} km</div>
              <div className="vrp-metric-sub">Dijkstra Network</div>
            </div>
            <div className="vrp-metric-card purple">
              <div className="vrp-metric-label"><Fuel size={12} /> Est. Solar</div>
              <div className="vrp-metric-val purple">{vrpResult.vrpResult?.estimasiSolarLiter} L</div>
              <div className="vrp-metric-sub">@ 4 km/liter</div>
            </div>
            <div className="vrp-metric-card purple">
              <div className="vrp-metric-label"><Clock size={12} /> Waktu Total</div>
              <div className="vrp-metric-val purple">{vrpResult.vrpResult?.totalWaktuMenit} mnt</div>
              <div className="vrp-metric-sub">@ 25 km/jam</div>
            </div>
            <div className="vrp-metric-card green">
              <div className="vrp-metric-label"><TrendingDown size={12} /> Hemat vs NN</div>
              <div className="vrp-metric-val green">
                {vrpResult.comparison?.savings?.deltaKm >= 0
                  ? `−${vrpResult.comparison.savings.deltaKm} km`
                  : `+${Math.abs(vrpResult.comparison.savings.deltaKm)} km`}
              </div>
              <div className="vrp-metric-sub">{vrpResult.comparison?.savings?.efisiensiPersen}% efisiensi</div>
            </div>
            <div className="vrp-metric-card green">
              <div className="vrp-metric-label"><BarChart2 size={12} /> NN Benchmark</div>
              <div className="vrp-metric-val green">{vrpResult.comparison?.nearestNeighbor?.totalDistanceKm} km</div>
              <div className="vrp-metric-sub">{vrpResult.comparison?.nearestNeighbor?.totalTrips} trip NN</div>
            </div>
          </div>

          {/* Perbandingan Bar Chart */}
          <div className="vrp-card">
            <div className="vrp-section-title"><BarChart2 size={15} color="var(--accent-purple)" /> Perbandingan VRP vs Nearest Neighbor</div>
            <div style={{ marginTop: "12px" }}>
              <BarChart
                data={[
                  { label: "VRP C-W", val: vrpResult.vrpResult?.totalDistanceKm || 0 },
                  { label: "Nearest Neighbor", val: vrpResult.comparison?.nearestNeighbor?.totalDistanceKm || 0 }
                ]}
                labelKey="label"
                valKey="val"
                unit=" km"
                colorFn={(item, i) => i === 0 ? "var(--accent-purple)" : "#4b5563"}
              />
            </div>
            <div style={{ marginTop: "10px", display: "flex", gap: "8px", fontSize: "11px" }}>
              <span style={{ color: "var(--accent-purple)" }}>■ VRP Clarke-Wright</span>
              <span style={{ color: "#6b7280" }}>■ Nearest Neighbor (Benchmark)</span>
            </div>
          </div>

          {/* Rute Detail */}
          <div className="vrp-card">
            <div className="vrp-section-title"><Layers size={15} color="var(--accent-purple)" /> Rute Yang Dihasilkan ({vrpResult.vrpResult?.totalRoutes} Rute)</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "12px" }}>
              {vrpResult.vrpResult?.routes?.map((route, ri) => (
                <div key={ri} style={{ background: "rgba(139, 92, 246, 0.07)", border: "1px solid rgba(139, 92, 246, 0.2)", borderRadius: "8px", overflow: "hidden" }}>
                  <button
                    onClick={() => setShowRouteDetail(showRouteDetail === ri ? null : ri)}
                    style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "transparent", border: "none", cursor: "pointer", color: "var(--text-main)" }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{ background: "var(--accent-purple)", color: "#fff", borderRadius: "50%", width: "22px", height: "22px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: 700, flexShrink: 0 }}>
                        {route.route_ke}
                      </span>
                      <div style={{ textAlign: "left" }}>
                        <div style={{ fontSize: "12px", fontWeight: 600 }}>
                          Rute #{route.route_ke}: {route.tpsNama?.join(" → ")}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                          {route.distanceKm} km · {route.total_muatan_ton} ton muatan
                        </div>
                      </div>
                    </div>
                    {showRouteDetail === ri ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  {showRouteDetail === ri && (
                    <div style={{ padding: "0 14px 12px", display: "flex", flexDirection: "column", gap: "4px" }}>
                      {route.waypoints?.map((wp, wi) => (
                        <div key={wi} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}>
                          <span style={{
                            padding: "2px 7px", borderRadius: "99px", fontSize: "10px", fontWeight: 700,
                            background: wp.tipe === "DEPOT" ? "rgba(59,130,246,0.2)" : wp.tipe === "TPA" ? "rgba(245,158,11,0.2)" : "rgba(139,92,246,0.2)",
                            color: wp.tipe === "DEPOT" ? "#60a5fa" : wp.tipe === "TPA" ? "#f59e0b" : "#c4b5fd"
                          }}>
                            {wp.tipe}
                          </span>
                          <span style={{ color: "var(--text-muted)" }}>{wp.nama}</span>
                          {wp.volume_ton > 0 && <span style={{ color: "#c4b5fd", fontSize: "11px" }}>({wp.volume_ton} ton)</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Savings Matrix */}
          <div className="vrp-card">
            <button
              onClick={() => setShowSavingsMatrix(!showSavingsMatrix)}
              style={{ display: "flex", alignItems: "center", gap: "8px", background: "transparent", border: "none", cursor: "pointer", color: "var(--text-main)", width: "100%", fontSize: "13px" }}
            >
              <div className="vrp-section-title" style={{ margin: 0, flex: 1, textAlign: "left" }}>
                <BarChart2 size={15} color="var(--accent-purple)" /> Top Savings Matrix (Clarke-Wright)
              </div>
              {showSavingsMatrix ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            {showSavingsMatrix && vrpResult.savingsMatrix && (
              <div style={{ marginTop: "12px", overflowX: "auto" }}>
                <table style={{ width: "100%", fontSize: "11px", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border-color)" }}>
                      <th style={{ padding: "6px 8px", textAlign: "left" }}>TPS i</th>
                      <th style={{ padding: "6px 8px", textAlign: "left" }}>TPS j</th>
                      <th style={{ padding: "6px 8px", textAlign: "right" }}>d(depot,i)</th>
                      <th style={{ padding: "6px 8px", textAlign: "right" }}>d(depot,j)</th>
                      <th style={{ padding: "6px 8px", textAlign: "right" }}>d(i,j)</th>
                      <th style={{ padding: "6px 8px", textAlign: "right", color: "var(--accent-purple)" }}>Saving</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vrpResult.savingsMatrix.slice(0, 10).map((s, si) => (
                      <tr key={si} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)", background: si % 2 === 0 ? "rgba(139,92,246,0.04)" : "transparent" }}>
                        <td style={{ padding: "5px 8px", color: "var(--text-main)" }}>{s.tpsI}</td>
                        <td style={{ padding: "5px 8px", color: "var(--text-main)" }}>{s.tpsJ}</td>
                        <td style={{ padding: "5px 8px", textAlign: "right", color: "var(--text-muted)" }}>{s.distDepotI}</td>
                        <td style={{ padding: "5px 8px", textAlign: "right", color: "var(--text-muted)" }}>{s.distDepotJ}</td>
                        <td style={{ padding: "5px 8px", textAlign: "right", color: "var(--text-muted)" }}>{s.distIJ}</td>
                        <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700, color: s.saving > 0 ? "var(--accent-purple)" : "var(--accent-rose)" }}>
                          {s.saving > 0 ? "+" : ""}{s.saving}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );

  // -------------------------------------------------------
  // SVRP Render
  // -------------------------------------------------------
  const renderSVRP = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Config Card */}
      <div className="vrp-config-card">
        <div className="vrp-section-title">
          <Activity size={16} color="var(--accent-cyan)" />
          Konfigurasi SVRP — Monte Carlo Simulation
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "12px" }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px", display: "block" }}>Armada / Truk</label>
            <select
              className="form-input"
              value={svrpArmadaId}
              onChange={e => setSvrpArmadaId(e.target.value)}
              style={{ fontSize: "13px", padding: "8px 10px" }}
            >
              {armadaList.map(a => (
                <option key={a.id} value={a.id}>
                  {a.id} — {a.plat_nomor} ({a.kapasitas_ton} ton)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px", display: "block" }}>
              Jumlah Simulasi Monte Carlo: <span style={{ color: "var(--accent-cyan)", fontWeight: 700 }}>{svrpNumSim}</span>
            </label>
            <input
              type="range"
              min="20" max="500" step="10"
              value={svrpNumSim}
              onChange={e => setSvrpNumSim(Number(e.target.value))}
              className="vrp-slider cyan"
            />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "var(--text-dim)", marginTop: "2px" }}>
              <span>20</span><span>500</span>
            </div>
          </div>
        </div>

        {/* Variance Slider */}
        <div style={{ marginTop: "12px" }}>
          <label style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>
            Variance Demand (Ketidakpastian Volume Sampah): <span style={{ color: "var(--accent-cyan)", fontWeight: 700 }}>{(svrpVariance * 100).toFixed(0)}%</span>
            <span style={{ color: "var(--text-dim)", fontSize: "11px", marginLeft: "8px" }}>
              Demand ~ Uniform[nominal × (1 ± {(svrpVariance * 100).toFixed(0)}%)]
            </span>
          </label>
          <input
            type="range"
            min="0.05" max="0.5" step="0.05"
            value={svrpVariance}
            onChange={e => setSvrpVariance(Number(e.target.value))}
            className="vrp-slider cyan"
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "var(--text-dim)", marginTop: "2px" }}>
            <span>5% (Rendah)</span><span>50% (Sangat Tinggi)</span>
          </div>
        </div>

        {/* Service Level */}
        <div style={{ marginTop: "12px" }}>
          <label style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "6px", display: "block" }}>
            Service Level (Tingkat Keandalan): <span style={{ color: "var(--accent-cyan)", fontWeight: 700 }}>{(svrpServiceLevel * 100).toFixed(0)}%</span>
          </label>
          <div style={{ display: "flex", gap: "6px" }}>
            {[0.9, 0.95, 0.975, 0.99].map(sl => (
              <button
                key={sl}
                onClick={() => setSvrpServiceLevel(sl)}
                className={`vrp-toggle-btn ${svrpServiceLevel === sl ? "active-cyan" : ""}`}
              >
                {(sl * 100).toFixed(0)}%
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: "12px", padding: "10px", background: "rgba(6, 182, 212, 0.07)", borderRadius: "8px", border: "1px solid rgba(6, 182, 212, 0.2)" }}>
          <div style={{ fontSize: "12px", color: "rgba(6, 182, 212, 0.9)", fontWeight: 600, marginBottom: "4px" }}>
            Model Demand Stokastik:
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "#67e8f9", letterSpacing: "0.02em" }}>
            d_i(ω) = volume_i × (1 + ε_i), ε_i ~ U(−{(svrpVariance * 100).toFixed(0)}%, +{(svrpVariance * 100).toFixed(0)}%)
          </div>
        </div>

        <div style={{ marginTop: "10px", fontSize: "12px", color: "var(--text-muted)" }}>
          TPS dipilih: <span style={{ color: "var(--accent-cyan)", fontWeight: 700 }}>{selectedTpsIds.length} lokasi</span>
          {selectedTpsIds.length === 0 && (
            <span style={{ color: "var(--accent-amber)", marginLeft: "8px" }}>⚠ Pilih TPS di tab Peta & Optimasi</span>
          )}
        </div>

        <button
          onClick={handleRunSVRP}
          disabled={svrpLoading || selectedTpsIds.length === 0}
          className="vrp-run-btn cyan"
        >
          {svrpLoading ? (
            <>
              <span className="vrp-spinner cyan" />
              Menjalankan {svrpNumSim} Simulasi Monte Carlo...
            </>
          ) : (
            <>
              <Activity size={16} />
              Jalankan SVRP Monte Carlo ({svrpNumSim} Sim.)
            </>
          )}
        </button>
      </div>

      {/* SVRP Results */}
      {svrpResult && (() => {
        const r = svrpResult.svrpResult;
        const probFailPct = (r.probabilityOfFailure * 100).toFixed(2);
        const isHighRisk = r.probabilityOfFailure > 0.05;

        return (
          <>
            {/* Summary Banner */}
            <div style={{
              padding: "14px 18px",
              borderRadius: "10px",
              border: `1px solid ${isHighRisk ? "rgba(244, 63, 94, 0.3)" : "rgba(16, 185, 129, 0.3)"}`,
              background: isHighRisk ? "rgba(244, 63, 94, 0.07)" : "rgba(16, 185, 129, 0.07)",
              display: "flex", alignItems: "flex-start", gap: "12px"
            }}>
              {isHighRisk
                ? <AlertTriangle size={18} color="#f43f5e" style={{ flexShrink: 0, marginTop: "1px" }} />
                : <CheckCircle size={18} color="#10b981" style={{ flexShrink: 0, marginTop: "1px" }} />
              }
              <div>
                <div style={{ fontWeight: 700, fontSize: "13px", color: isHighRisk ? "#f43f5e" : "#10b981" }}>
                  {isHighRisk ? "⚠ Risiko Tinggi — Perlu Review Kapasitas" : "✓ Rute Stabil — Probabilitas Kegagalan Rendah"}
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>{r.summary?.recommendation}</div>
              </div>
            </div>

            {/* Key Metrics */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
              <div className="vrp-metric-card cyan">
                <div className="vrp-metric-label"><TrendingUp size={12} /> Expected Distance</div>
                <div className="vrp-metric-val cyan">{r.expectedDistanceKm} km</div>
                <div className="vrp-metric-sub">Mean dari {r.numSimulations} sim.</div>
              </div>
              <div className="vrp-metric-card cyan">
                <div className="vrp-metric-label"><Activity size={12} /> Std. Deviasi</div>
                <div className="vrp-metric-val cyan">±{r.stdDistanceKm} km</div>
                <div className="vrp-metric-sub">Variabilitas rute</div>
              </div>
              <div className={`vrp-metric-card ${isHighRisk ? "red" : "green"}`}>
                <div className="vrp-metric-label"><AlertTriangle size={12} /> P(Kegagalan Rute)</div>
                <div className={`vrp-metric-val ${isHighRisk ? "red" : "green"}`}>{probFailPct}%</div>
                <div className="vrp-metric-sub">{r.failureCount}/{r.numSimulations} gagal</div>
              </div>
              <div className="vrp-metric-card cyan">
                <div className="vrp-metric-label"><Info size={12} /> CI 95%</div>
                <div className="vrp-metric-val cyan" style={{ fontSize: "14px" }}>
                  [{r.confidenceInterval95?.[0]}–{r.confidenceInterval95?.[1]}]
                </div>
                <div className="vrp-metric-sub">km (interval)</div>
              </div>
              <div className="vrp-metric-card cyan">
                <div className="vrp-metric-label"><RefreshCw size={12} /> Expected Trips</div>
                <div className="vrp-metric-val cyan">{r.expectedTrips}</div>
                <div className="vrp-metric-sub">Rata-rata trip</div>
              </div>
              <div className="vrp-metric-card green">
                <div className="vrp-metric-label"><Layers size={12} /> Safe Capacity</div>
                <div className="vrp-metric-val green">{r.safeCapacityTon} ton</div>
                <div className="vrp-metric-sub">@ SL {(r.serviceLevel * 100).toFixed(0)}%</div>
              </div>
            </div>

            {/* Distribution Histogram */}
            {r.histogram && (
              <div className="vrp-card">
                <div className="vrp-section-title"><BarChart2 size={15} color="var(--accent-cyan)" /> Distribusi Hasil Simulasi (Histogram Jarak)</div>
                <div style={{ marginTop: "12px" }}>
                  <BarChart
                    data={r.histogram}
                    labelKey="rangeKm"
                    valKey="count"
                    unit=" sim"
                    colorFn={(item, i) => {
                      const pct = item.count / Math.max(...r.histogram.map(h => h.count));
                      return pct > 0.6 ? "var(--accent-cyan)" : pct > 0.3 ? "#0891b2" : "#164e63";
                    }}
                  />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)", marginTop: "10px" }}>
                  <span>Min: {r.minDistanceKm} km</span>
                  <span>Mean: {r.expectedDistanceKm} km</span>
                  <span>Max: {r.maxDistanceKm} km</span>
                </div>
              </div>
            )}

            {/* Demand Statistics per TPS */}
            {r.demandStatistics && (
              <div className="vrp-card">
                <div className="vrp-section-title"><Layers size={15} color="var(--accent-cyan)" /> Statistik Demand Stokastik per TPS</div>
                <div style={{ marginTop: "12px", overflowX: "auto" }}>
                  <table style={{ width: "100%", fontSize: "11px", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border-color)" }}>
                        <th style={{ padding: "6px 8px", textAlign: "left" }}>TPS</th>
                        <th style={{ padding: "6px 8px", textAlign: "right" }}>Nominal</th>
                        <th style={{ padding: "6px 8px", textAlign: "right" }}>Min Demand</th>
                        <th style={{ padding: "6px 8px", textAlign: "right" }}>Max Demand</th>
                        <th style={{ padding: "6px 8px", textAlign: "right", color: "var(--accent-cyan)" }}>Range ±</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.demandStatistics.map((ds, di) => (
                        <tr key={di} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)", background: di % 2 === 0 ? "rgba(6,182,212,0.04)" : "transparent" }}>
                          <td style={{ padding: "5px 8px", color: "var(--text-main)" }}>{ds.tpsNama}</td>
                          <td style={{ padding: "5px 8px", textAlign: "right", color: "var(--text-muted)" }}>{ds.nominalDemand} ton</td>
                          <td style={{ padding: "5px 8px", textAlign: "right", color: "#67e8f9" }}>{ds.minDemand} ton</td>
                          <td style={{ padding: "5px 8px", textAlign: "right", color: "#f9a8d4" }}>{ds.maxDemand} ton</td>
                          <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700, color: "var(--accent-cyan)" }}>
                            ±{(svrpVariance * 100).toFixed(0)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Sample Simulations */}
            {r.simulationResults && r.simulationResults.length > 0 && (
              <div className="vrp-card">
                <div className="vrp-section-title"><Activity size={15} color="var(--accent-cyan)" /> Sampel 20 Simulasi Monte Carlo</div>
                <div style={{ marginTop: "12px", maxHeight: "200px", overflowY: "auto" }}>
                  <table style={{ width: "100%", fontSize: "11px", borderCollapse: "collapse" }}>
                    <thead style={{ position: "sticky", top: 0, background: "var(--bg-secondary)" }}>
                      <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border-color)" }}>
                        <th style={{ padding: "5px 8px", textAlign: "left" }}>Sim #</th>
                        <th style={{ padding: "5px 8px", textAlign: "right" }}>Jarak (km)</th>
                        <th style={{ padding: "5px 8px", textAlign: "right" }}>Total Demand</th>
                        <th style={{ padding: "5px 8px", textAlign: "right" }}>Trips</th>
                        <th style={{ padding: "5px 8px", textAlign: "center" }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.simulationResults.map((sim) => (
                        <tr key={sim.sim} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)", background: sim.failed ? "rgba(244,63,94,0.05)" : "transparent" }}>
                          <td style={{ padding: "4px 8px", color: "var(--text-muted)" }}>{sim.sim}</td>
                          <td style={{ padding: "4px 8px", textAlign: "right", color: "var(--text-main)" }}>{sim.totalDistKm}</td>
                          <td style={{ padding: "4px 8px", textAlign: "right", color: "var(--text-muted)" }}>{sim.totalDemandTon} ton</td>
                          <td style={{ padding: "4px 8px", textAlign: "right", color: "var(--text-muted)" }}>{sim.trips}</td>
                          <td style={{ padding: "4px 8px", textAlign: "center" }}>
                            {sim.failed
                              ? <span style={{ color: "#f43f5e", fontSize: "10px", fontWeight: 700 }}>GAGAL</span>
                              : <span style={{ color: "#10b981", fontSize: "10px" }}>✓</span>
                            }
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        );
      })()}
    </div>
  );

  // -------------------------------------------------------
  // Main Render
  // -------------------------------------------------------
  return (
    <div className="vrp-panel-container">
      {/* Header */}
      <div style={{ padding: "20px 24px 0", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "4px" }}>
          <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "linear-gradient(135deg, var(--accent-purple), var(--accent-cyan))", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Shuffle size={18} color="#fff" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: "15px", color: "var(--text-main)" }}>VRP & SVRP — Optimasi Rute Lanjutan</div>
            <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Clarke-Wright Savings · Monte Carlo Stochastic</div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: "flex", gap: "4px", marginTop: "16px", background: "rgba(255,255,255,0.04)", padding: "4px", borderRadius: "10px" }}>
          <button
            onClick={() => setActiveAlgo("vrp")}
            className={`vrp-tab-btn ${activeAlgo === "vrp" ? "active-purple" : ""}`}
          >
            <Route size={14} />
            VRP — Clarke-Wright
          </button>
          <button
            onClick={() => setActiveAlgo("svrp")}
            className={`vrp-tab-btn ${activeAlgo === "svrp" ? "active-cyan" : ""}`}
          >
            <Activity size={14} />
            SVRP — Monte Carlo
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px 24px" }}>
        {activeAlgo === "vrp" ? renderVRP() : renderSVRP()}
      </div>
    </div>
  );
}
