import { useRef } from "react";
import { C, FONT } from "../constants.js";

// Reads the file as an ArrayBuffer and calls onFile(fileKey, fileName, arrayBuffer).
// The ArrayBuffer is transferred (zero-copy) to the Web Worker by the parent.
export default function FileUp({ label, fk, fileStatus, onFile, desc }) {
  const ref = useRef();
  const ok = fileStatus[fk];

  return (
    <div
      style={{ background: ok ? C.greenD : C.card, border: `1px solid ${ok ? C.green + "44" : C.border}`, borderRadius: 10, padding: "14px 16px", cursor: "pointer", transition: "all 0.2s" }}
      onClick={() => ref.current?.click()}
    >
      <input
        ref={ref}
        type="file"
        accept=".xlsx,.xls,.csv"
        style={{ display: "none" }}
        onChange={e => {
          const f = e.target.files[0];
          if (!f) return;
          const rd = new FileReader();
          rd.onload = ev => onFile(fk, f.name, ev.target.result);
          rd.readAsArrayBuffer(f);
        }}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 22 }}>{ok ? "✓" : "📎"}</span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.text, ...FONT }}>{label}</div>
          <div style={{ fontSize: 11, color: C.muted, ...FONT }}>
            {ok ? `${ok.name} (${ok.rowCount.toLocaleString()} rows)` : desc}
          </div>
        </div>
      </div>
    </div>
  );
}
