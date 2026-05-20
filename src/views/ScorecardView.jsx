import { useCallback } from "react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from "recharts";
import { C, PIE_C, FONT, MONO, TT } from "../constants.js";
import { fmt, fmtUSD, pctF, gc, gl } from "../utils/format.js";
import Gauge from "../components/Gauge.jsx";
import Metric from "../components/Metric.jsx";
import SecHead from "../components/SecHead.jsx";
import Pill from "../components/Pill.jsx";
import DateBar from "../components/DateBar.jsx";
import DownloadBanner from "../components/DownloadBanner.jsx";

function Btn({ onClick, children, primary }) {
  return (
    <button onClick={onClick} style={{ background: primary ? "linear-gradient(135deg,#4f8cff,#34d399)" : C.card, border: primary ? "none" : `1px solid ${C.border}`, color: primary ? "#fff" : C.muted, padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: primary ? 700 : 600, ...FONT }}>
      {children}
    </button>
  );
}

export default function ScorecardView({ sc, selV, sd, setSd, ed, setEd, onBack, onAggregate, onNewData, dlData, setDlData }) {
  const exportVendor = useCallback(async () => {
    if (!sc || !selV) return;
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    const ov = [
      { Metric: "Vendor", Value: selV.name }, { Metric: "Vendor #", Value: selV.vendorNum || "" },
      { Metric: "Overall Grade", Value: sc.scores.o != null ? gl(sc.scores.o) : "" },
      { Metric: "Overall Score", Value: sc.scores.o != null ? +sc.scores.o.toFixed(1) : "" },
      { Metric: "Delivery Score", Value: sc.hasDel ? +sc.scores.d.toFixed(1) : "" },
      { Metric: "Cost Score", Value: sc.hasCost ? +sc.scores.c.toFixed(1) : "" },
      { Metric: "Quality Score", Value: sc.hasQual ? +sc.scores.q.toFixed(1) : "" },
      { Metric: "" },
      { Metric: "--- DELIVERY ---", Value: "" },
      { Metric: "Overall ROTD %", Value: sc.del.otr != null ? +sc.del.otr.toFixed(1) : "" },
      { Metric: "Full LT ROTD %", Value: sc.del.fullLTRate != null ? +sc.del.fullLTRate.toFixed(1) : "" },
      { Metric: "Full LT Lines", Value: sc.del.fullLTLines },
      { Metric: "Short LT ROTD %", Value: sc.del.shortLTRate != null ? +sc.del.shortLTRate.toFixed(1) : "" },
      { Metric: "Short LT Lines", Value: sc.del.shortLTLines },
      { Metric: "Avg Actual LT (days)", Value: sc.del.avgActualLT != null ? Math.round(sc.del.avgActualLT) : "" },
      { Metric: "Avg Vendor LT (days)", Value: sc.del.avgVendorLT != null ? Math.round(sc.del.avgVendorLT) : "" },
      { Metric: "LT Delta (days)", Value: sc.del.ltDelta != null ? Math.round(sc.del.ltDelta) : "" },
      { Metric: "" },
      { Metric: "--- COTD ---", Value: "" },
      { Metric: "COTD %", Value: sc.del.cotr != null ? +sc.del.cotr.toFixed(1) : "" },
      { Metric: "COTD Lines", Value: sc.del.cwd },
      { Metric: "COTD On-Time", Value: sc.del.cotl },
      { Metric: "COTD Full LT %", Value: sc.del.cFullLTRate != null ? +sc.del.cFullLTRate.toFixed(1) : "" },
      { Metric: "COTD Full LT Lines", Value: sc.del.cFullLTLines },
      { Metric: "COTD Short LT %", Value: sc.del.cShortLTRate != null ? +sc.del.cShortLTRate.toFixed(1) : "" },
      { Metric: "COTD Short LT Lines", Value: sc.del.cShortLTLines },
      { Metric: "On-Time Lines", Value: sc.del.otl }, { Metric: "Lines with Dates", Value: sc.del.wd },
      { Metric: "Fill Rate %", Value: sc.del.fr != null ? +sc.del.fr.toFixed(1) : "" },
      { Metric: "Qty Ordered", Value: sc.del.tqo }, { Metric: "Qty Received", Value: sc.del.tqr },
      { Metric: "Open Qty", Value: sc.del.toq },
      { Metric: "Avg Lead Time (days)", Value: sc.del.alt != null ? Math.round(sc.del.alt) : "" },
      { Metric: "Total PO Lines", Value: sc.del.tl }, { Metric: "Completed Lines", Value: sc.del.cl },
      { Metric: "Reschedule Rate %", Value: sc.del.rr != null ? +sc.del.rr.toFixed(1) : "" },
      { Metric: "" },
      { Metric: "--- COST ---", Value: "" },
      { Metric: "Total Spend", Value: sc.cost.ts }, { Metric: "Total Savings", Value: sc.cost.tv },
      { Metric: "Savings Rate %", Value: sc.cost.sr != null ? +sc.cost.sr.toFixed(1) : "" },
      { Metric: "Line Items", Value: sc.cost.lc },
      { Metric: "" },
      { Metric: "--- QUALITY ---", Value: "" },
      { Metric: "Quality Issues", Value: sc.qual.tqi }, { Metric: "Defect Parts", Value: sc.qual.tdp },
      { Metric: "Defect Rate %", Value: sc.qual.dr != null ? +sc.qual.dr.toFixed(2) : "" },
      { Metric: "" },
      { Metric: "Date Range", Value: (sd || "All") + " to " + (ed || "Present") },
      { Metric: "Generated", Value: new Date().toLocaleDateString() },
    ];
    const ws1 = XLSX.utils.json_to_sheet(ov); ws1["!cols"] = [{ wch: 22 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, ws1, "Scorecard");
    if (sc.del.trend.length > 0) {
      const ws2 = XLSX.utils.json_to_sheet(sc.del.trend.map(t => ({ Month: t.month, Total: t.total, "On-Time": t.onTime, "ROTD %": +t.rate.toFixed(1), "COTD Total": t.cTotal, "COTD On-Time": t.cOT, "COTD %": t.cRate != null ? +t.cRate.toFixed(1) : "" })));
      XLSX.utils.book_append_sheet(wb, ws2, "Delivery Trend");
    }
    if (sc.cost.cats.length > 0) {
      const ws3 = XLSX.utils.json_to_sheet(sc.cost.cats.map(c => ({ Category: c.category, Spend: +c.spend.toFixed(2), Savings: +c.savings.toFixed(2) })));
      XLSX.utils.book_append_sheet(wb, ws3, "Cost by Category");
    }
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "base64" });
    const safeName = selV.name.replace(/[^a-zA-Z0-9]/g, "_").slice(0, 30);
    const dateStr = sd && ed ? `_${sd}_to_${ed}` : "";
    setDlData({ href: "data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64," + buf, name: `Scorecard_${safeName}${dateStr}.xlsx` });
  }, [sc, selV, sd, ed, setDlData]);

  if (!selV || !sc) return null;

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, ...FONT }}>
      <DownloadBanner dlData={dlData} onDismiss={() => setDlData(null)} />
      <div id="pa" style={{ maxWidth: 960, margin: "0 auto", padding: "32px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 2, fontWeight: 600, marginBottom: 4 }}>Vendor Scorecard</div>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: -0.5 }}>{selV.name}</h1>
            <div style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center" }}>
              {selV.vendorNum && <span style={{ fontSize: 12, color: C.dim, ...MONO }}>#{selV.vendorNum}</span>}
              <Pill src={selV.src} />
              {(sd || ed) && <span style={{ fontSize: 11, color: C.dim, marginLeft: 8 }}>{sd || "…"} → {ed || "…"}</span>}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Btn onClick={onAggregate}>☰ Overview</Btn>
            <Btn onClick={onBack}>← Vendors</Btn>
            <Btn onClick={onNewData}>↻ New Data</Btn>
            <Btn onClick={exportVendor}>⬇ Export Excel</Btn>
          </div>
        </div>

        <DateBar sd={sd} setSd={setSd} ed={ed} setEd={setEd} />

        {/* Score banner */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: "28px 32px", marginBottom: 24, display: "flex", alignItems: "center", justifyContent: "space-around", flexWrap: "wrap", gap: 24 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 56, fontWeight: 800, ...MONO, color: sc.scores.o != null ? gc(sc.scores.o) : C.dim }}>{sc.scores.o != null ? gl(sc.scores.o) : "—"}</div>
            <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 2 }}>Overall</div>
          </div>
          <Gauge score={sc.scores.o} label="Composite" size={130} />
          <Gauge score={sc.hasDel ? sc.scores.d : null} label="Delivery" size={100} />
          <Gauge score={sc.hasCost ? sc.scores.c : null} label="Cost" size={100} />
          <Gauge score={sc.hasQual ? sc.scores.q : null} label="Quality" size={100} />
        </div>

        {/* Delivery */}
        {sc.hasDel && (
          <div style={{ marginBottom: 28 }}>
            <SecHead title="Delivery Performance" icon="🚛" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 10, marginBottom: 16 }}>
              <Metric label="Overall ROTD" value={pctF(sc.del.otr)} color={sc.del.otr >= 80 ? C.green : sc.del.otr >= 60 ? C.amber : C.red} sub={`${fmt(sc.del.otl)} of ${fmt(sc.del.wd)} lines`} />
              <Metric label="Full LT ROTD" value={pctF(sc.del.fullLTRate)} color={sc.del.fullLTRate != null ? (sc.del.fullLTRate >= 80 ? C.green : sc.del.fullLTRate >= 60 ? C.amber : C.red) : C.dim} sub={`${fmt(sc.del.fullLTOT)} of ${fmt(sc.del.fullLTLines)} (≥ vendor LT)`} icon="≥" />
              <Metric label="Short LT ROTD" value={pctF(sc.del.shortLTRate)} color={sc.del.shortLTRate != null ? (sc.del.shortLTRate >= 80 ? C.green : sc.del.shortLTRate >= 60 ? C.amber : C.red) : C.dim} sub={`${fmt(sc.del.shortLTOT)} of ${fmt(sc.del.shortLTLines)} (< vendor LT)`} icon="<" />
              <Metric label="COTD" value={pctF(sc.del.cotr)} color={sc.del.cotr != null ? (sc.del.cotr >= 80 ? C.green : sc.del.cotr >= 60 ? C.amber : C.red) : C.dim} sub={`${fmt(sc.del.cotl)} of ${fmt(sc.del.cwd)} vs Initial Promise`} />
              <Metric label="COTD Full LT" value={pctF(sc.del.cFullLTRate)} color={sc.del.cFullLTRate != null ? (sc.del.cFullLTRate >= 80 ? C.green : sc.del.cFullLTRate >= 60 ? C.amber : C.red) : C.dim} sub={`${fmt(sc.del.cFullLTOT)} of ${fmt(sc.del.cFullLTLines)}`} icon="≥" />
              <Metric label="COTD Short LT" value={pctF(sc.del.cShortLTRate)} color={sc.del.cShortLTRate != null ? (sc.del.cShortLTRate >= 80 ? C.green : sc.del.cShortLTRate >= 60 ? C.amber : C.red) : C.dim} sub={`${fmt(sc.del.cShortLTOT)} of ${fmt(sc.del.cShortLTLines)}`} icon="<" />
              <Metric label="Fill Rate" value={pctF(sc.del.fr)} color={C.accent} sub={`${fmt(sc.del.tqr)} of ${fmt(sc.del.tqo)} units`} />
              <Metric label="Avg Actual LT" value={sc.del.avgActualLT != null ? fmt(sc.del.avgActualLT, 0) + "d" : "—"} color={C.cyan} sub={sc.del.ltDelta != null ? (sc.del.ltDelta >= 0 ? "+" : "") + fmt(sc.del.ltDelta, 0) + "d vs vendor" : "create to dock"} />
              <Metric label="Vendor Stated LT" value={sc.del.avgVendorLT != null ? fmt(sc.del.avgVendorLT, 0) + "d" : "—"} color={C.purple} />
              <Metric label="Total PO Lines" value={fmt(sc.del.tl)} color={C.text} sub={`${fmt(sc.del.cl)} complete`} />
              <Metric label="Open Qty" value={fmt(sc.del.toq)} color={sc.del.toq > 0 ? C.amber : C.green} />
              <Metric label="Reschedule Rate" value={pctF(sc.del.rr)} color={sc.del.rr > 20 ? C.red : C.text} />
            </div>
            {sc.del.trend.length > 1 && (
              <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 12px" }}>
                <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1.2, fontWeight: 600, marginBottom: 10 }}>ROTD &amp; COTD Trend</div>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={sc.del.trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                    <XAxis dataKey="month" tick={{ fill: C.dim, fontSize: 10, ...MONO }} stroke={C.border} />
                    <YAxis domain={[0, 100]} tick={{ fill: C.dim, fontSize: 10 }} stroke={C.border} />
                    <Tooltip {...TT} />
                    <Line type="monotone" dataKey="rate" stroke={C.accent} strokeWidth={2.5} dot={{ fill: C.accent, r: 3 }} name="Overall ROTD %" />
                    <Line type="monotone" dataKey="fullRate" stroke={C.green} strokeWidth={2} dot={{ fill: C.green, r: 2.5 }} name="Full LT ROTD %" connectNulls />
                    <Line type="monotone" dataKey="shortRate" stroke={C.amber} strokeWidth={2} dot={{ fill: C.amber, r: 2.5 }} name="Short LT ROTD %" strokeDasharray="5 3" connectNulls />
                    <Line type="monotone" dataKey="cRate" stroke={C.purple} strokeWidth={2} dot={{ fill: C.purple, r: 2.5 }} name="COTD %" strokeDasharray="8 4" connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {/* Cost */}
        {sc.hasCost && (
          <div style={{ marginBottom: 28 }}>
            <SecHead title="Cost Performance" icon="💲" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: 10, marginBottom: 16 }}>
              <Metric label="Total Spend" value={fmtUSD(sc.cost.ts)} color={C.text} sub={`${sc.cost.lc} line items`} />
              <Metric label="Total Savings" value={fmtUSD(sc.cost.tv)} color={sc.cost.tv > 0 ? C.green : C.red} />
              <Metric label="Savings Rate" value={pctF(sc.cost.sr)} color={sc.cost.sr > 0 ? C.green : C.red} />
            </div>
            {sc.cost.cats.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: sc.cost.cats.length > 1 ? "1fr 1fr" : "1fr", gap: 12 }}>
                <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 12px" }}>
                  <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1.2, fontWeight: 600, marginBottom: 10 }}>Spend by Category</div>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={sc.cost.cats.slice(0, 8)} dataKey="spend" nameKey="category" cx="50%" cy="50%" outerRadius={75} stroke={C.bg} strokeWidth={2}>
                        {sc.cost.cats.slice(0, 8).map((_, i) => <Cell key={i} fill={PIE_C[i % PIE_C.length]} />)}
                      </Pie>
                      <Tooltip {...TT} formatter={v => fmtUSD(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {sc.cost.cats.length > 1 && (
                  <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 12px" }}>
                    <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1.2, fontWeight: 600, marginBottom: 10 }}>Savings by Category</div>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={sc.cost.cats.slice(0, 6)} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                        <XAxis type="number" tick={{ fill: C.dim, fontSize: 9 }} stroke={C.border} />
                        <YAxis dataKey="category" type="category" width={100} tick={{ fill: C.dim, fontSize: 9 }} stroke={C.border} />
                        <Tooltip {...TT} formatter={v => fmtUSD(v)} />
                        <Bar dataKey="savings" fill={C.green} radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Quality */}
        {sc.hasQual && (
          <div style={{ marginBottom: 28 }}>
            <SecHead title="Quality Performance" icon="🔍" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: 10 }}>
              <Metric label="Quality Issues" value={fmt(sc.qual.tqi)} color={sc.qual.tqi > 10 ? C.red : sc.qual.tqi > 3 ? C.amber : C.green} />
              <Metric label="Defect Parts" value={fmt(sc.qual.tdp)} color={C.amber} />
              <Metric label="Defect Rate" value={sc.qual.dr != null ? pctF(sc.qual.dr) : "—"} color={sc.qual.dr > 2 ? C.red : C.green} sub="vs received qty" />
            </div>
          </div>
        )}

        {!sc.hasDel && !sc.hasCost && !sc.hasQual && (
          <div style={{ textAlign: "center", padding: 48, color: C.muted }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>∅</div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>No matching data for this vendor</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>Try adjusting the date range or check vendor name matching</div>
          </div>
        )}

        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 18px", marginTop: 8 }}>
          <div style={{ fontSize: 10, color: C.dim, lineHeight: 1.7 }}>
            <strong style={{ color: C.muted }}>Scoring:</strong> Composite = 40% Delivery + 30% Cost + 30% Quality. Delivery = ROTD%. Cost = 50 + savings rate × 5. Quality = 100 − (issues/PO lines × 100). Grade: A≥90 B≥80 C≥70 D≥60 F&lt;60.
          </div>
        </div>
        <div style={{ textAlign: "center", marginTop: 24, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
          <span style={{ fontSize: 10, color: C.dim }}>Generated {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })} • Supply Chain Scorecard</span>
        </div>
      </div>
    </div>
  );
}
