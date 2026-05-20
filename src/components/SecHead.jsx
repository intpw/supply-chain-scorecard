import { memo } from "react";
import { C, FONT } from "../constants.js";

function SecHead({ title, icon }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, marginTop: 8 }}>
      <span style={{ fontSize: 18 }}>{icon}</span>
      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: C.text, letterSpacing: 0.5, textTransform: "uppercase", ...FONT }}>{title}</h3>
      <div style={{ flex: 1, height: 1, background: C.border }} />
    </div>
  );
}

export default memo(SecHead);
