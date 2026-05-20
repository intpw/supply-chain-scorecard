import { useState, useDeferredValue, useMemo } from "react";
import { C, FONT, MONO } from "../constants.js";
import Pill from "../components/Pill.jsx";
import DateBar from "../components/DateBar.jsx";

function Btn({ onClick, children, primary }) {
  return (
    <button
      onClick={onClick}
      style={{ background: primary ? "linear-gradient(135deg,#4f8cff,#34d399)" : C.card, border: primary ? "none" : `1px solid ${C.border}`, color: primary ? "#fff" : C.muted, padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: primary ? 700 : 600, ...FONT }}
    >
      {children}
    </button>
  );
}

export default function SelectView({ vendors, fileStatus, onSelectVendor, onAggregate, onUpload, sd, setSd, ed, setEd }) {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const filtered = useMemo(() => {
    if (!deferredSearch) return vendors;
    const s = deferredSearch.toLowerCase();
    return vendors.filter(v => v.name.toLowerCase().includes(s) || (v.vendorNum && String(v.vendorNum).includes(s)));
  }, [vendors, deferredSearch]);

  const sources = [fileStatus.xa && "MRP", fileStatus.sievo && "Cost", fileStatus.qsm && "Quality"].filter(Boolean);

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, ...FONT }}>
      <div style={{ maxWidth: 800, margin: "0 auto", padding: "40px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>Select Vendor</h2>
            <p style={{ margin: "4px 0 0", color: C.muted, fontSize: 13 }}>
              {vendors.length} vendors across {sources.join(", ")}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Btn onClick={onAggregate} primary>☰ All Suppliers Overview</Btn>
            <Btn onClick={onUpload}>← Upload</Btn>
          </div>
        </div>

        <DateBar sd={sd} setSd={setSd} ed={ed} setEd={setEd} />

        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search vendors…"
          style={{ width: "100%", boxSizing: "border-box", background: C.card, border: `1px solid ${C.border}`, color: C.text, padding: "11px 16px", borderRadius: 8, fontSize: 14, marginBottom: 16, ...FONT, outline: "none" }}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: "60vh", overflowY: "auto" }}>
          {filtered.map(v => (
            <div
              key={v.id}
              onClick={() => onSelectVendor(v)}
              style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "12px 16px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}
              onMouseEnter={e => { e.currentTarget.style.background = C.cardH; }}
              onMouseLeave={e => { e.currentTarget.style.background = C.card; }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 3 }}>{v.name}</div>
                {v.vendorNum && <span style={{ fontSize: 11, color: C.dim, ...MONO }}>#{v.vendorNum}</span>}
              </div>
              <Pill src={v.src} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
