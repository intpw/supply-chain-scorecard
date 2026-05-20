import { memo } from "react";
import { C, MONO } from "../constants.js";

function Gauge({ score, label, size = 120 }) {
  const r = (size - 16) / 2;
  const circ = 2 * Math.PI * r;
  const p = score != null ? Math.min(score, 100) / 100 : 0;
  const off = circ * (1 - p);
  const color = score == null ? C.dim : score >= 80 ? C.green : score >= 60 ? C.amber : C.red;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.border} strokeWidth={6} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={6}
          strokeDasharray={circ} strokeDashoffset={off}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div style={{ position: "relative", marginTop: -size + 6, height: size - 12, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: size * 0.28, fontWeight: 700, color, ...MONO }}>
          {score != null ? score.toFixed(0) : "—"}
        </span>
      </div>
      <span style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 600, marginTop: 2 }}>
        {label}
      </span>
    </div>
  );
}

export default memo(Gauge);
