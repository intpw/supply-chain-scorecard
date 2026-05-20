import { useState, useDeferredValue, useMemo, useRef, useCallback } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";
import { C, PIE_C, FONT, MONO, TT } from "../constants.js";
import { fmt, fmtUSD, fmtUSDk, pctF, gc, gl } from "../utils/format.js";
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

const GRADE_COLORS = { A: C.green, B: "#6ee7b7", C: C.amber, D: "#fb923c", F: C.red };
const TH = { fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1, fontWeight: 600, padding: "10px 12px", textAlign: "left", borderBottom: `1px solid ${C.border}`, cursor: "pointer", userSelect: "none", whiteSpace: "nowrap" };
const TD = { fontSize: 12, padding: "10px 12px", borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" };

export default function AggregateView({ allCards, sd, setSd, ed, setEd, onSelectVendor, onVendorSelect, computing, dlData, setDlData }) {
  const [sortCol, setSortCol] = useState("overall");
  const [sortDir, setSortDir] = useState("desc");
  const [aggSearch, setAggSearch] = useState("");
  const deferredSearch = useDeferredValue(aggSearch);
  const tableContainerRef = useRef(null);

  const scored = useMemo(() => allCards.filter(c => c.scores.o != null), [allCards]);
  const visibleCards = useMemo(() => allCards.filter(c => c.hasDel || c.hasCost || c.hasQual), [allCards]);

  const avgOverall = useMemo(() => scored.length > 0 ? scored.reduce((s, c) => s + c.scores.o, 0) / scored.length : null, [scored]);
  const avgDel = useMemo(() => { const d = scored.filter(c => c.hasDel); return d.length > 0 ? d.reduce((s, c) => s + c.scores.d, 0) / d.length : null; }, [scored]);
  const avgCost = useMemo(() => { const d = scored.filter(c => c.hasCost); return d.length > 0 ? d.reduce((s, c) => s + c.scores.c, 0) / d.length : null; }, [scored]);
  const avgQual = useMemo(() => { const d = scored.filter(c => c.hasQual); return d.length > 0 ? d.reduce((s, c) => s + c.scores.q, 0) / d.length : null; }, [scored]);

  const totals = useMemo(() => ({
    spend: allCards.reduce((s, c) => s + c.cost.ts, 0),
    savings: allCards.reduce((s, c) => s + c.cost.tv, 0),
    poLines: allCards.reduce((s, c) => s + c.del.tl, 0),
    qualIssues: allCards.reduce((s, c) => s + c.qual.tqi, 0),
    otdTotal: allCards.reduce((s, c) => s + c.del.wd, 0),
    otdOnTime: allCards.reduce((s, c) => s + c.del.otl, 0),
    fullLTTotal: allCards.reduce((s, c) => s + c.del.fullLTLines, 0),
    fullLTOT: allCards.reduce((s, c) => s + c.del.fullLTOT, 0),
    shortLTTotal: allCards.reduce((s, c) => s + c.del.shortLTLines, 0),
    shortLTOT: allCards.reduce((s, c) => s + c.del.shortLTOT, 0),
    cotdTotal: allCards.reduce((s, c) => s + c.del.cwd, 0),
    cotdOnTime: allCards.reduce((s, c) => s + c.del.cotl, 0),
    cFullLTTotal: allCards.reduce((s, c) => s + c.del.cFullLTLines, 0),
    cFullLTOT: allCards.reduce((s, c) => s + c.del.cFullLTOT, 0),
    cShortLTTotal: allCards.reduce((s, c) => s + c.del.cShortLTLines, 0),
    cShortLTOT: allCards.reduce((s, c) => s + c.del.cShortLTOT, 0),
  }), [allCards]);

  const gradeDist = useMemo(() => {
    const g = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    scored.forEach(c => { g[gl(c.scores.o)]++; });
    return Object.entries(g).map(([grade, count]) => ({ grade, count }));
  }, [scored]);

  const top5 = useMemo(() => [...scored].sort((a, b) => b.scores.o - a.scores.o).slice(0, 5), [scored]);
  const bot5 = useMemo(() => [...scored].sort((a, b) => a.scores.o - b.scores.o).slice(0, 5), [scored]);
  const spendTop = useMemo(() => [...allCards].filter(c => c.cost.ts > 0).sort((a, b) => b.cost.ts - a.cost.ts).slice(0, 10).map(c => ({ name: c.vendor.name.length > 20 ? c.vendor.name.slice(0, 18) + "…" : c.vendor.name, spend: c.cost.ts, savings: c.cost.tv })), [allCards]);

  const tableRows = useMemo(() => visibleCards.map(c => ({
    name: c.vendor.name, vendorNum: c.vendor.vendorNum, src: c.vendor.src,
    overall: c.scores.o, delivery: c.hasDel ? c.scores.d : null, cost: c.hasCost ? c.scores.c : null,
    quality: c.hasQual ? c.scores.q : null, otd: c.del.otr, reschRate: c.del.rr,
    cotd: c.del.cotr, cotdFull: c.del.cFullLTRate, cotdShort: c.del.cShortLTRate,
    fullOtd: c.del.fullLTRate, shortOtd: c.del.shortLTRate,
    actualLt: c.del.avgActualLT, vendorLt: c.del.avgVendorLT,
    spend: c.cost.ts, issues: c.qual.tqi, poLines: c.del.tl, vendor: c.vendor,
  })), [visibleCards]);

  const sorted = useMemo(() => {
    const filtered = deferredSearch ? tableRows.filter(r => r.name.toLowerCase().includes(deferredSearch.toLowerCase())) : tableRows;
    return [...filtered].sort((a, b) => {
      let av = a[sortCol] ?? -Infinity;
      let bv = b[sortCol] ?? -Infinity;
      return sortDir === "desc" ? bv - av : av - bv;
    });
  }, [tableRows, deferredSearch, sortCol, sortDir]);

  const rowVirtualizer = useVirtualizer({
    count: sorted.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 42,
    overscan: 8,
  });
  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalVirtualSize = rowVirtualizer.getTotalSize();
  const paddingTop = virtualRows.length > 0 ? virtualRows[0].start : 0;
  const paddingBottom = virtualRows.length > 0 ? totalVirtualSize - virtualRows[virtualRows.length - 1].end : 0;

  const doSort = useCallback(col => {
    setSortCol(c => { if (c === col) { setSortDir(d => d === "desc" ? "asc" : "desc"); return c; } setSortDir("desc"); return col; });
  }, []);
  const sortIcon = col => sortCol === col ? (sortDir === "desc" ? " ▼" : " ▲") : "";

  const exportAggregate = useCallback(async () => {
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    const rankRows = visibleCards.map(c => ({
      Vendor: c.vendor.name, "Vendor #": c.vendor.vendorNum || "",
      Grade: c.scores.o != null ? gl(c.scores.o) : "", "Overall Score": c.scores.o != null ? Math.round(c.scores.o) : "",
      "Delivery Score": c.hasDel ? Math.round(c.scores.d) : "", "Cost Score": c.hasCost ? Math.round(c.scores.c) : "",
      "Quality Score": c.hasQual ? Math.round(c.scores.q) : "",
      "ROTD %": c.del.otr != null ? +c.del.otr.toFixed(1) : "",
      "Full LT ROTD %": c.del.fullLTRate != null ? +c.del.fullLTRate.toFixed(1) : "",
      "Short LT ROTD %": c.del.shortLTRate != null ? +c.del.shortLTRate.toFixed(1) : "",
      "COTD %": c.del.cotr != null ? +c.del.cotr.toFixed(1) : "",
      "COTD Full LT %": c.del.cFullLTRate != null ? +c.del.cFullLTRate.toFixed(1) : "",
      "COTD Short LT %": c.del.cShortLTRate != null ? +c.del.cShortLTRate.toFixed(1) : "",
      "Actual LT": c.del.avgActualLT != null ? Math.round(c.del.avgActualLT) : "",
      "Vendor LT": c.del.avgVendorLT != null ? Math.round(c.del.avgVendorLT) : "",
      "Fill Rate %": c.del.fr != null ? +c.del.fr.toFixed(1) : "",
      "Avg Lead Time": c.del.alt != null ? Math.round(c.del.alt) : "",
      "PO Lines": c.del.tl || "", "Open Qty": c.del.toq || "",
      "Reschedule %": c.del.rr != null ? +c.del.rr.toFixed(1) : "",
      "Total Spend": c.cost.ts || "", "Total Savings": c.cost.tv || "",
      "Savings %": c.cost.sr != null ? +c.cost.sr.toFixed(1) : "",
      "Quality Issues": c.qual.tqi || "", "Defect Parts": c.qual.tdp || "",
      "Defect %": c.qual.dr != null ? +c.qual.dr.toFixed(2) : "",
      "Data Sources": c.vendor.src.join(", "),
    })).sort((a, b) => (b["Overall Score"] || 0) - (a["Overall Score"] || 0));
    rankRows.forEach((r, i) => { r["Rank"] = i + 1; });

    const cols = ["Rank","Vendor","Vendor #","Grade","Overall Score","Delivery Score","Cost Score","Quality Score","ROTD %","Full LT ROTD %","Short LT ROTD %","COTD %","COTD Full LT %","COTD Short LT %","Actual LT","Vendor LT","Fill Rate %","Avg Lead Time","PO Lines","Open Qty","Reschedule %","Total Spend","Total Savings","Savings %","Quality Issues","Defect Parts","Defect %","Data Sources"];
    const ws1 = XLSX.utils.json_to_sheet(rankRows, { header: cols });
    XLSX.utils.book_append_sheet(wb, ws1, "All Vendor Rankings");

    const grades = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    scored.forEach(c => { grades[gl(c.scores.o)]++; });
    const avgO = scored.length > 0 ? scored.reduce((s, c) => s + c.scores.o, 0) / scored.length : 0;
    const sumRows = [
      { Metric: "Total Vendors", Value: allCards.length },
      { Metric: "Scored Vendors", Value: scored.length },
      { Metric: "Avg Overall Score", Value: +avgO.toFixed(1) },
      { Metric: "Grade A", Value: grades.A }, { Metric: "Grade B", Value: grades.B },
      { Metric: "Grade C", Value: grades.C }, { Metric: "Grade D", Value: grades.D },
      { Metric: "Grade F", Value: grades.F },
      { Metric: "Total Spend", Value: totals.spend },
      { Metric: "Total Savings", Value: totals.savings },
      { Metric: "Total PO Lines", Value: totals.poLines },
      { Metric: "Total Quality Issues", Value: totals.qualIssues },
      { Metric: "Date Range", Value: (sd || "All") + " to " + (ed || "Present") },
      { Metric: "Generated", Value: new Date().toLocaleDateString() },
    ];
    const ws2 = XLSX.utils.json_to_sheet(sumRows);
    XLSX.utils.book_append_sheet(wb, ws2, "Summary");

    const buf = XLSX.write(wb, { bookType: "xlsx", type: "base64" });
    const dateStr = sd && ed ? `_${sd}_to_${ed}` : "";
    setDlData({ href: "data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64," + buf, name: `Supplier_Scorecard_All_Vendors${dateStr}.xlsx` });
  }, [visibleCards, scored, allCards, totals, sd, ed, setDlData]);

  const allOtdRate = totals.otdTotal > 0 ? (totals.otdOnTime / totals.otdTotal) * 100 : null;
  const allFullLTRate = totals.fullLTTotal > 0 ? (totals.fullLTOT / totals.fullLTTotal) * 100 : null;
  const allShortLTRate = totals.shortLTTotal > 0 ? (totals.shortLTOT / totals.shortLTTotal) * 100 : null;
  const allCotdRate = totals.cotdTotal > 0 ? (totals.cotdOnTime / totals.cotdTotal) * 100 : null;
  const allCFullLTRate = totals.cFullLTTotal > 0 ? (totals.cFullLTOT / totals.cFullLTTotal) * 100 : null;
  const allCShortLTRate = totals.cShortLTTotal > 0 ? (totals.cShortLTOT / totals.cShortLTTotal) * 100 : null;

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, ...FONT }}>
      <DownloadBanner dlData={dlData} onDismiss={() => setDlData(null)} />
      <div id="pa" style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 2, fontWeight: 600, marginBottom: 4 }}>Aggregate Dashboard</div>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: -0.5 }}>All Suppliers Overview</h1>
            <p style={{ margin: "4px 0 0", color: C.dim, fontSize: 13 }}>
              {visibleCards.length} suppliers with data {(sd || ed) && <span>| {sd || "…"} → {ed || "…"}</span>}
              {computing && <span style={{ color: C.amber, marginLeft: 8 }}>⟳ Computing…</span>}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Btn onClick={onSelectVendor}>← Vendor Select</Btn>
            <Btn onClick={exportAggregate}>⬇ Export Excel</Btn>
          </div>
        </div>

        <DateBar sd={sd} setSd={setSd} ed={ed} setEd={setEd} />

        {/* KPI grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(155px,1fr))", gap: 10, marginBottom: 24 }}>
          <Metric label="Avg Overall Score" value={avgOverall != null ? avgOverall.toFixed(1) : "—"} color={avgOverall != null ? gc(avgOverall) : C.dim} sub={`${scored.length} scored vendors`} />
          <Metric label="Avg Delivery" value={avgDel != null ? avgDel.toFixed(1) : "—"} color={avgDel != null ? gc(avgDel) : C.dim} />
          <Metric label="Avg Cost Score" value={avgCost != null ? avgCost.toFixed(1) : "—"} color={avgCost != null ? gc(avgCost) : C.dim} />
          <Metric label="Avg Quality" value={avgQual != null ? avgQual.toFixed(1) : "—"} color={avgQual != null ? gc(avgQual) : C.dim} />
          <Metric label="Total Spend" value={fmtUSDk(totals.spend)} color={C.text} />
          <Metric label="Total Savings" value={fmtUSDk(totals.savings)} color={totals.savings > 0 ? C.green : C.red} />
          <Metric label="Total PO Lines" value={fmt(totals.poLines)} color={C.accent} />
          <Metric label="Quality Issues" value={fmt(totals.qualIssues)} color={totals.qualIssues > 20 ? C.red : C.amber} />
          <Metric label="All Suppliers ROTD" value={pctF(allOtdRate)} color={allOtdRate != null ? gc(allOtdRate) : C.dim} sub={`${fmt(totals.otdOnTime)} of ${fmt(totals.otdTotal)} lines`} />
          <Metric label="Full LT ROTD" value={pctF(allFullLTRate)} color={allFullLTRate != null ? gc(allFullLTRate) : C.dim} sub={`${fmt(totals.fullLTOT)} of ${fmt(totals.fullLTTotal)} (≥ vendor LT)`} icon="≥" />
          <Metric label="Short LT ROTD" value={pctF(allShortLTRate)} color={allShortLTRate != null ? gc(allShortLTRate) : C.dim} sub={`${fmt(totals.shortLTOT)} of ${fmt(totals.shortLTTotal)} (< vendor LT)`} icon="<" />
          <Metric label="All Suppliers COTD" value={pctF(allCotdRate)} color={allCotdRate != null ? gc(allCotdRate) : C.dim} sub={`${fmt(totals.cotdOnTime)} of ${fmt(totals.cotdTotal)} vs Initial Promise`} />
          <Metric label="COTD Full LT" value={pctF(allCFullLTRate)} color={allCFullLTRate != null ? gc(allCFullLTRate) : C.dim} sub={`${fmt(totals.cFullLTOT)} of ${fmt(totals.cFullLTTotal)}`} icon="≥" />
          <Metric label="COTD Short LT" value={pctF(allCShortLTRate)} color={allCShortLTRate != null ? gc(allCShortLTRate) : C.dim} sub={`${fmt(totals.cShortLTOT)} of ${fmt(totals.cShortLTTotal)}`} icon="<" />
        </div>

        {/* Charts */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 24 }}>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 12px" }}>
            <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1.2, fontWeight: 600, marginBottom: 10 }}>Grade Distribution</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={gradeDist}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                <XAxis dataKey="grade" tick={{ fill: C.text, fontSize: 13, fontWeight: 700 }} stroke={C.border} />
                <YAxis tick={{ fill: C.dim, fontSize: 10 }} stroke={C.border} allowDecimals={false} />
                <Tooltip {...TT} />
                <Bar dataKey="count" name="Vendors" radius={[4, 4, 0, 0]}>
                  {gradeDist.map((d, i) => <Cell key={i} fill={GRADE_COLORS[d.grade]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 16px" }}>
            <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1.2, fontWeight: 600, marginBottom: 12 }}>
              <span style={{ color: C.green }}>▲</span> Top 5 Performers
            </div>
            {top5.map((c, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: i < 4 ? `1px solid ${C.border}` : "none" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, color: C.dim, width: 16, ...MONO }}>{i + 1}.</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 180 }} title={c.vendor.name}>{c.vendor.name}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 16, fontWeight: 800, ...MONO, color: gc(c.scores.o) }}>{gl(c.scores.o)}</span>
                  <span style={{ fontSize: 11, color: C.dim, ...MONO }}>{c.scores.o.toFixed(0)}</span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 16px" }}>
            <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1.2, fontWeight: 600, marginBottom: 12 }}>
              <span style={{ color: C.red }}>▼</span> Bottom 5 / At Risk
            </div>
            {bot5.map((c, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: i < 4 ? `1px solid ${C.border}` : "none" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, color: C.dim, width: 16, ...MONO }}>{i + 1}.</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 180 }} title={c.vendor.name}>{c.vendor.name}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 16, fontWeight: 800, ...MONO, color: gc(c.scores.o) }}>{gl(c.scores.o)}</span>
                  <span style={{ fontSize: 11, color: C.dim, ...MONO }}>{c.scores.o.toFixed(0)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {spendTop.length > 0 && (
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 12px", marginBottom: 24 }}>
            <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1.2, fontWeight: 600, marginBottom: 10 }}>Top 10 Suppliers by Spend</div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={spendTop} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                <XAxis type="number" tick={{ fill: C.dim, fontSize: 9 }} stroke={C.border} tickFormatter={v => fmtUSDk(v)} />
                <YAxis dataKey="name" type="category" width={150} tick={{ fill: C.dim, fontSize: 10 }} stroke={C.border} />
                <Tooltip {...TT} formatter={v => fmtUSD(v)} />
                <Bar dataKey="spend" fill={C.accent} radius={[0, 4, 4, 0]} name="Spend" />
                <Bar dataKey="savings" fill={C.green} radius={[0, 4, 4, 0]} name="Savings" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Virtualized rankings table */}
        <SecHead title="All Vendor Rankings" icon="📊" />
        <input
          value={aggSearch}
          onChange={e => setAggSearch(e.target.value)}
          placeholder="Filter table…"
          style={{ width: "100%", boxSizing: "border-box", background: C.card, border: `1px solid ${C.border}`, color: C.text, padding: "9px 14px", borderRadius: 8, fontSize: 13, marginBottom: 12, ...FONT, outline: "none" }}
        />
        <div style={{ borderRadius: 10, border: `1px solid ${C.border}`, overflow: "hidden" }}>
          <div ref={tableContainerRef} style={{ overflowX: "auto", maxHeight: 520, overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", background: C.card }}>
              <thead style={{ position: "sticky", top: 0, zIndex: 1, background: C.surface }}>
                <tr>
                  <th style={{ ...TH, width: 30 }}>#</th>
                  <th style={{ ...TH, minWidth: 180 }}>Vendor</th>
                  {[["overall","Overall"],["delivery","Delivery"],["cost","Cost"],["quality","Quality"],["otd","ROTD%"],["reschRate","Resch%"],["cotd","COTD%"],["cotdFull","COTD Full"],["cotdShort","COTD Short"],["fullOtd","Full LT ROTD"],["shortOtd","Short LT ROTD"],["actualLt","Actual LT"],["vendorLt","Vendor LT"],["spend","Spend"],["issues","Issues"],["poLines","PO Lines"]].map(([col, label]) => (
                    <th key={col} style={TH} onClick={() => doSort(col)}>{label}{sortIcon(col)}</th>
                  ))}
                  <th style={TH}>Data</th>
                </tr>
              </thead>
              <tbody>
                {paddingTop > 0 && <tr><td colSpan={19} style={{ height: paddingTop }} /></tr>}
                {virtualRows.map(vr => {
                  const r = sorted[vr.index];
                  return (
                    <tr
                      key={r.name + vr.index}
                      style={{ cursor: "pointer" }}
                      onClick={() => onVendorSelect(r.vendor)}
                      onMouseEnter={e => { e.currentTarget.style.background = C.cardH; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
                    >
                      <td style={{ ...TD, color: C.dim, ...MONO, fontSize: 10 }}>{vr.index + 1}</td>
                      <td style={{ ...TD, fontWeight: 600, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis" }} title={r.name}>{r.name}</td>
                      <td style={{ ...TD, ...MONO, fontWeight: 700, color: r.overall != null ? gc(r.overall) : C.dim }}>{r.overall != null ? gl(r.overall) + " " + r.overall.toFixed(0) : "—"}</td>
                      <td style={{ ...TD, ...MONO, color: r.delivery != null ? gc(r.delivery) : C.dim }}>{r.delivery != null ? r.delivery.toFixed(0) : "—"}</td>
                      <td style={{ ...TD, ...MONO, color: r.cost != null ? gc(r.cost) : C.dim }}>{r.cost != null ? r.cost.toFixed(0) : "—"}</td>
                      <td style={{ ...TD, ...MONO, color: r.quality != null ? gc(r.quality) : C.dim }}>{r.quality != null ? r.quality.toFixed(0) : "—"}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11 }}>{pctF(r.otd)}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11, color: r.reschRate > 20 ? C.red : r.reschRate > 10 ? C.amber : C.dim }}>{pctF(r.reschRate)}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11, color: r.cotd != null ? gc(r.cotd) : C.dim }}>{pctF(r.cotd)}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11, color: r.cotdFull != null ? gc(r.cotdFull) : C.dim }}>{pctF(r.cotdFull)}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11, color: r.cotdShort != null ? gc(r.cotdShort) : C.dim }}>{pctF(r.cotdShort)}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11, color: r.fullOtd != null ? gc(r.fullOtd) : C.dim }}>{pctF(r.fullOtd)}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11, color: r.shortOtd != null ? gc(r.shortOtd) : C.dim }}>{pctF(r.shortOtd)}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11, color: C.cyan }}>{r.actualLt != null ? r.actualLt.toFixed(0) + "d" : "—"}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11, color: C.purple }}>{r.vendorLt != null ? r.vendorLt.toFixed(0) + "d" : "—"}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11 }}>{r.spend > 0 ? fmtUSDk(r.spend) : "—"}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11, color: r.issues > 5 ? C.red : r.issues > 0 ? C.amber : C.dim }}>{r.issues || "—"}</td>
                      <td style={{ ...TD, ...MONO, fontSize: 11 }}>{r.poLines || "—"}</td>
                      <td style={TD}><Pill src={r.src} /></td>
                    </tr>
                  );
                })}
                {paddingBottom > 0 && <tr><td colSpan={19} style={{ height: paddingBottom }} /></tr>}
              </tbody>
            </table>
          </div>
        </div>
        <div style={{ fontSize: 11, color: C.dim, marginTop: 8, textAlign: "right" }}>{sorted.length} vendors shown | Click any row to view detailed scorecard</div>

        <div style={{ textAlign: "center", marginTop: 24, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
          <span style={{ fontSize: 10, color: C.dim }}>Generated {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })} • Supply Chain Scorecard — Aggregate</span>
        </div>
      </div>
    </div>
  );
}
