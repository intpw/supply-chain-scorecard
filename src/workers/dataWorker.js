// Runs off the main thread — handles all XLSX parsing + heavy data computation
// so the UI never freezes, even with large files.
import * as XLSX from "xlsx";
import { processXA, processSievo, processQSM, buildVendors, computeCard } from "../utils/processors.js";

const state = { xa: null, sievo: null, qsm: null };

function computeAndSend(sdMs, edMs) {
  const xa = state.xa || [];
  const sievo = state.sievo || [];
  const qsm = state.qsm || [];
  const sd = sdMs ? new Date(sdMs) : null;
  const ed = edMs ? new Date(edMs) : null;

  const vendors = buildVendors(xa, sievo, qsm);
  // Compute cards for ALL vendors (filter happens in main thread per view)
  const allCards = vendors.map(v => computeCard(v, xa, sievo, qsm, sd, ed));

  self.postMessage({ type: "COMPUTED", payload: { vendors, allCards } });
}

self.onmessage = ({ data }) => {
  const { type, payload } = data;

  if (type === "PARSE_FILE") {
    const { fileKey, fileName, arrayBuffer, sdMs, edMs } = payload;
    try {
      const wb = XLSX.read(arrayBuffer, { type: "array", cellDates: true });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws);

      if (fileKey === "xa") state.xa = processXA(rows);
      else if (fileKey === "sievo") state.sievo = processSievo(rows);
      else if (fileKey === "qsm") state.qsm = processQSM(rows);

      self.postMessage({ type: "FILE_READY", payload: { fileKey, fileName, rowCount: rows.length } });
      computeAndSend(sdMs, edMs);
    } catch (err) {
      self.postMessage({ type: "ERROR", payload: { fileKey, message: err.message } });
    }
  }

  if (type === "COMPUTE") {
    const { sdMs, edMs } = payload;
    computeAndSend(sdMs, edMs);
  }
};
