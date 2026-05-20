import { memo } from "react";
import { C, FONT, MONO } from "../constants.js";

function Metric({ label, value, sub, color, icon }) {
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 18px", display: "flex", flexDirection: "column", gap: 4, minWidth: 140 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {icon && <span style={{ fontSize: 14, opacity: 0.7 }}>{icon}</span>}
        <span style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1.2, fontWeight: 600, ...FONT }}>{label}</span>
      </div>
      <span style={{ fontSize: 22, fontWeight: 700, color: color || C.text, ...MONO }}>{value}</span>
      {sub && <span style={{ fontSize: 11, color: C.dim, ...FONT }}>{sub}</span>}
    </div>
  );
}

export default memo(Metric);
