import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import UploadView from "./views/UploadView.jsx";
import SelectView from "./views/SelectView.jsx";
import AggregateView from "./views/AggregateView.jsx";
import ScorecardView from "./views/ScorecardView.jsx";

export default function App() {
  // Worker state
  const workerRef = useRef(null);
  const [fileStatus, setFileStatus] = useState({ xa: null, sievo: null, qsm: null });
  const [vendors, setVendors] = useState([]);
  const [allCards, setAllCards] = useState([]);
  const [computing, setComputing] = useState(false);

  // UI state
  const [view, setView] = useState("upload");
  const [selV, setSelV] = useState(null);
  const [sd, setSd] = useState("");
  const [ed, setEd] = useState("");
  const [dlData, setDlData] = useState(null);

  // Bootstrap the Web Worker once on mount
  useEffect(() => {
    const worker = new Worker(new URL("./workers/dataWorker.js", import.meta.url), { type: "module" });

    worker.onmessage = ({ data }) => {
      const { type, payload } = data;

      if (type === "FILE_READY") {
        setFileStatus(prev => ({ ...prev, [payload.fileKey]: { name: payload.fileName, rowCount: payload.rowCount } }));
        setComputing(true); // worker will follow up with COMPUTED
      }

      if (type === "COMPUTED") {
        setVendors(payload.vendors);
        setAllCards(payload.allCards);
        setComputing(false);
      }

      if (type === "ERROR") {
        console.error("Worker error for", payload.fileKey, payload.message);
        setComputing(false);
      }
    };

    workerRef.current = worker;
    return () => worker.terminate();
  }, []);

  // Re-compute when date range changes (files already in worker memory)
  useEffect(() => {
    const any = fileStatus.xa || fileStatus.sievo || fileStatus.qsm;
    if (!workerRef.current || !any) return;
    setComputing(true);
    workerRef.current.postMessage({
      type: "COMPUTE",
      payload: {
        sdMs: sd ? new Date(sd).getTime() : null,
        edMs: ed ? new Date(ed + "T23:59:59").getTime() : null,
      },
    });
  }, [sd, ed]); // intentionally omit fileStatus — files trigger compute themselves

  // Send file to worker (zero-copy ArrayBuffer transfer)
  const handleFile = useCallback((fileKey, fileName, arrayBuffer, currentSd, currentEd) => {
    if (!workerRef.current) return;
    setComputing(true);
    workerRef.current.postMessage(
      {
        type: "PARSE_FILE",
        payload: {
          fileKey,
          fileName,
          arrayBuffer,
          sdMs: currentSd ? new Date(currentSd).getTime() : null,
          edMs: currentEd ? new Date(currentEd + "T23:59:59").getTime() : null,
        },
      },
      [arrayBuffer] // transfer ownership — zero-copy, keeps UI thread free
    );
  }, []);

  const any = fileStatus.xa || fileStatus.sievo || fileStatus.qsm;

  // Individual vendor card — just a lookup, no recomputation needed
  const sc = useMemo(() => {
    if (!selV) return null;
    return allCards.find(c => c.vendor.id === selV.id) ?? null;
  }, [allCards, selV]);

  const handleSelectVendor = useCallback(vendor => {
    setSelV(vendor);
    setView("scorecard");
  }, []);

  if (view === "upload" || !any) {
    return (
      <UploadView
        fileStatus={fileStatus}
        onFile={handleFile}
        onContinue={() => setView("select")}
        sd={sd}
        ed={ed}
      />
    );
  }

  if (view === "select") {
    return (
      <SelectView
        vendors={vendors}
        fileStatus={fileStatus}
        onSelectVendor={handleSelectVendor}
        onAggregate={() => setView("aggregate")}
        onUpload={() => { setView("upload"); setSelV(null); }}
        sd={sd} setSd={setSd}
        ed={ed} setEd={setEd}
      />
    );
  }

  if (view === "aggregate") {
    return (
      <AggregateView
        allCards={allCards}
        sd={sd} setSd={setSd}
        ed={ed} setEd={setEd}
        computing={computing}
        onSelectVendor={() => setView("select")}
        onVendorSelect={handleSelectVendor}
        dlData={dlData}
        setDlData={setDlData}
      />
    );
  }

  // scorecard view — redirect to select if vendor lost (e.g. no longer in filtered set)
  if (!selV) { setView("select"); return null; }

  return (
    <ScorecardView
      sc={sc}
      selV={selV}
      sd={sd} setSd={setSd}
      ed={ed} setEd={setEd}
      onBack={() => { setView("select"); setSelV(null); }}
      onAggregate={() => setView("aggregate")}
      onNewData={() => { setView("upload"); setSelV(null); }}
      dlData={dlData}
      setDlData={setDlData}
    />
  );
}
