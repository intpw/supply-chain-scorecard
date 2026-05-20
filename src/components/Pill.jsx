import { memo } from "react";
import { C } from "../constants.js";

const MAP = {
  MRP: { bg: C.accentD, fg: C.accent },
  Cost: { bg: C.greenD, fg: C.green },
  Quality: { bg: C.amberD, fg: C.amber },
};

function Pill({ src }) {
  return (
    <div style={{ display: "flex", gap: 4 }}>
      {src.map(s => (
        <span key={s} style={{ background: MAP[s]?.bg, color: MAP[s]?.fg, fontSize: 10, padding: "2px 7px", borderRadius: 4, fontWeight: 600 }}>
          {s.toUpperCase()}
        </span>
      ))}
    </div>
  );
}

export default memo(Pill);
