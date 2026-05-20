import { C, FONT, MONO } from "../constants.js";

export default function DateBar({ sd, setSd, ed, setEd }) {
  return (
    <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
      <span style={{ fontSize: 12, color: C.muted, fontWeight: 600, ...FONT }}>DATE RANGE:</span>
      <input
        type="date" value={sd}
        onChange={e => setSd(e.target.value)}
        style={{ background: C.card, border: `1px solid ${C.border}`, color: C.text, padding: "7px 12px", borderRadius: 6, fontSize: 12, ...MONO, colorScheme: "dark" }}
      />
      <span style={{ color: C.dim, fontSize: 12 }}>to</span>
      <input
        type="date" value={ed}
        onChange={e => setEd(e.target.value)}
        style={{ background: C.card, border: `1px solid ${C.border}`, color: C.text, padding: "7px 12px", borderRadius: 6, fontSize: 12, ...MONO, colorScheme: "dark" }}
      />
      {(sd || ed) && (
        <button
          onClick={() => { setSd(""); setEd(""); }}
          style={{ background: "transparent", border: "none", color: C.red, cursor: "pointer", fontSize: 12, fontWeight: 600, ...FONT }}
        >
          Clear
        </button>
      )}
    </div>
  );
}
