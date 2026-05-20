import { C, FONT } from "../constants.js";
import FileUp from "../components/FileUp.jsx";

export default function UploadView({ fileStatus, onFile, onContinue, sd, ed }) {
  const any = fileStatus.xa || fileStatus.sievo || fileStatus.qsm;
  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, ...FONT }}>
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "60px 24px" }}>
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>⬡</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0, letterSpacing: -0.5, background: "linear-gradient(135deg,#4f8cff,#34d399)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Supply Chain Scorecard
          </h1>
          <p style={{ color: C.muted, fontSize: 14, marginTop: 8 }}>Upload your data files to generate vendor performance reports</p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 32 }}>
          <FileUp label="MRP / Delivery Data" fk="xa" fileStatus={fileStatus} onFile={(fk, name, buf) => onFile(fk, name, buf, sd, ed)} desc="XA export — PO lines, dock dates, receipts" />
          <FileUp label="Cost / Spend Data" fk="sievo" fileStatus={fileStatus} onFile={(fk, name, buf) => onFile(fk, name, buf, sd, ed)} desc="Sievo export — spend, savings by category" />
          <FileUp label="Quality Data" fk="qsm" fileStatus={fileStatus} onFile={(fk, name, buf) => onFile(fk, name, buf, sd, ed)} desc="QSM export — quality issues, defect parts" />
        </div>

        {any && (
          <button
            onClick={onContinue}
            style={{ width: "100%", padding: "14px 0", background: "linear-gradient(135deg,#4f8cff,#34d399)", color: "#fff", border: "none", borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: "pointer", letterSpacing: 0.5, ...FONT }}
          >
            Continue →
          </button>
        )}

        <div style={{ marginTop: 32, padding: "16px 18px", background: C.card, borderRadius: 10, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.muted, marginBottom: 8 }}>Expected Column Formats</div>
          <div style={{ fontSize: 11, color: C.dim, lineHeight: 1.8 }}>
            <strong style={{ color: C.accent }}>MRP:</strong> Vendor Name, Vendor, Dock, Last, Quantity, Received, Open Qty, Item status, Lead time vendor<br />
            <strong style={{ color: C.green }}>Cost:</strong> Normalized supplier, ERP vendor number, Category L3, Total savings (USD), Spend (USD)<br />
            <strong style={{ color: C.amber }}>Quality:</strong> Supplier, Quality Issues, Part Qty
          </div>
        </div>
      </div>
    </div>
  );
}
