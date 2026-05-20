import { C, FONT } from "../constants.js";

export default function DownloadBanner({ dlData, onDismiss }) {
  if (!dlData) return null;
  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 9999, background: "linear-gradient(135deg,#1a3a2a,#1e2130)", borderBottom: "2px solid #34d399", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "center", gap: 16, flexWrap: "wrap" }}>
      <span style={{ fontSize: 13, color: C.text, ...FONT }}>Your file is ready:</span>
      <a
        href={dlData.href}
        download={dlData.name}
        style={{ background: "#34d399", color: "#0f1117", padding: "8px 20px", borderRadius: 8, fontSize: 13, fontWeight: 700, textDecoration: "none", ...FONT }}
        onClick={() => setTimeout(onDismiss, 1000)}
      >
        ⬇ Download {dlData.name}
      </a>
      <button
        onClick={onDismiss}
        style={{ background: "transparent", border: `1px solid ${C.border}`, color: C.muted, padding: "6px 14px", borderRadius: 8, cursor: "pointer", fontSize: 12, ...FONT }}
      >
        Dismiss
      </button>
    </div>
  );
}
