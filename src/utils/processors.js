// Core data processing — shared by the Web Worker and (optionally) the main thread.
import { parseDate, fuzzy, extractNum } from "./parse.js";

export function processXA(rows) {
  return rows.map(r => ({
    vendor: r["Vendor"],
    vendorName: r["Vendor Name"],
    order: r["Order"],
    item: r["Item"],
    itemDesc: r["Item description"],
    dockDate: parseDate(r["Dock"]),
    lastReceipt: parseDate(r["Last "]),
    createDate: parseDate(r["Create date"]),
    quantity: Number(r["Quantity"]) || 0,
    received: Number(r["Received"]) || 0,
    openQty: Number(r["Open Qty"]) || 0,
    deviationQty: Number(r["Deviation qty "]) || 0,
    itemStatus: r["Item status"],
    orderStatus: r["Order "],
    leadTime: Number(r["Lead time vendor"]) || 0,
    orderReschedule: Number(r["Order reschedule "]) || 0,
    initialPromise: parseDate(r["Initial Promise"]),
  }));
}

export function processSievo(rows) {
  return rows.map(r => ({
    supplier: r["Normalized supplier"],
    erpNum: r["ERP vendor number"],
    vendorNum: extractNum(r["ERP vendor number"]),
    category: r["Category L3"],
    savings: Number(r["Total savings (USD)"]) || 0,
    spend: Number(r["Spend (USD)"]) || 0,
  }));
}

export function processQSM(rows) {
  return rows.map(r => ({
    supplier: r["Supplier"],
    qualityIssues: Number(r["Quality Issues"]) || 0,
    partQty: Number(r["Part Qty"]) || 0,
  }));
}

export function buildVendors(xa, sievo, qsm) {
  const vm = new Map();

  xa.forEach(r => {
    if (!r.vendorName) return;
    const k = String(r.vendor);
    if (!vm.has(k)) vm.set(k, { id: k, name: r.vendorName, vendorNum: r.vendor, src: new Set(["MRP"]) });
    else vm.get(k).src.add("MRP");
  });

  sievo.forEach(r => {
    if (!r.supplier) return;
    const nk = r.vendorNum ? String(r.vendorNum) : null;
    if (nk && vm.has(nk)) { vm.get(nk).src.add("Cost"); vm.get(nk).sievoName = r.supplier; return; }
    let matched = false;
    for (const [, v] of vm) {
      if (fuzzy(v.name, r.supplier)) { v.src.add("Cost"); v.sievoName = r.supplier; matched = true; break; }
    }
    if (!matched) {
      const fk = "S_" + r.supplier;
      if (!vm.has(fk)) vm.set(fk, { id: fk, name: r.supplier, vendorNum: r.vendorNum, src: new Set(["Cost"]), sievoName: r.supplier });
      else vm.get(fk).src.add("Cost");
    }
  });

  qsm.forEach(r => {
    if (!r.supplier) return;
    let matched = false;
    for (const [, v] of vm) {
      if (fuzzy(v.name, r.supplier) || (v.sievoName && fuzzy(v.sievoName, r.supplier))) {
        v.src.add("Quality"); v.qsmName = r.supplier; matched = true; break;
      }
    }
    if (!matched) {
      const fk = "Q_" + r.supplier;
      if (!vm.has(fk)) vm.set(fk, { id: fk, name: r.supplier, vendorNum: null, src: new Set(["Quality"]), qsmName: r.supplier });
    }
  });

  return Array.from(vm.values())
    .map(v => ({ ...v, src: Array.from(v.src) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function computeCard(vendor, xa, sievo, qsm, sd, ed) {
  const xaF = xa.filter(r => {
    const ok = String(r.vendor) === String(vendor.vendorNum) || fuzzy(r.vendorName, vendor.name);
    if (!ok) return false;
    const d = r.dockDate || r.createDate;
    if (sd && d && d < sd) return false;
    if (ed && d && d > ed) return false;
    return true;
  });
  const siF = sievo.filter(r =>
    (r.vendorNum && String(r.vendorNum) === String(vendor.vendorNum)) ||
    fuzzy(r.supplier, vendor.name) ||
    (vendor.sievoName && fuzzy(r.supplier, vendor.sievoName))
  );
  const qF = qsm.filter(r =>
    fuzzy(r.supplier, vendor.name) || (vendor.qsmName && fuzzy(r.supplier, vendor.qsmName))
  );

  const tl = xaF.length;
  const cl = xaF.filter(r => r.itemStatus === "50 = Complete").length;
  const ol = xaF.filter(r => r.itemStatus === "10 = Accepted").length;
  const wd = xaF.filter(r => r.dockDate && r.lastReceipt);
  const otl = wd.filter(r => r.lastReceipt <= r.dockDate).length;
  const otr = wd.length > 0 ? (otl / wd.length) * 100 : null;
  const tqo = xaF.reduce((s, r) => s + r.quantity, 0);
  const tqr = xaF.reduce((s, r) => s + r.received, 0);
  const toq = xaF.reduce((s, r) => s + r.openQty, 0);
  const fr = tqo > 0 ? (tqr / tqo) * 100 : null;
  const lts = xaF.filter(r => r.leadTime > 0).map(r => r.leadTime);
  const alt = lts.length > 0 ? lts.reduce((a, b) => a + b, 0) / lts.length : null;
  const rsc = xaF.filter(r => r.orderReschedule > 0).length;
  const rr = tl > 0 ? (rsc / tl) * 100 : null;

  const ltLines = xaF
    .filter(r => r.dockDate && r.createDate && r.lastReceipt && r.leadTime > 0)
    .map(r => {
      const actualLT = Math.round((r.dockDate - r.createDate) / 86400000);
      const onTime = r.lastReceipt <= r.dockDate;
      const fullLT = actualLT >= r.leadTime;
      return { actualLT, vendorLT: r.leadTime, onTime, fullLT, month: r.dockDate.toISOString().slice(0, 7) };
    });
  const fullLTLines = ltLines.filter(r => r.fullLT);
  const shortLTLines = ltLines.filter(r => !r.fullLT);
  const fullLTOT = fullLTLines.length > 0 ? fullLTLines.filter(r => r.onTime).length : 0;
  const fullLTRate = fullLTLines.length > 0 ? (fullLTOT / fullLTLines.length) * 100 : null;
  const shortLTOT = shortLTLines.length > 0 ? shortLTLines.filter(r => r.onTime).length : 0;
  const shortLTRate = shortLTLines.length > 0 ? (shortLTOT / shortLTLines.length) * 100 : null;
  const avgActualLT = ltLines.length > 0 ? ltLines.reduce((s, r) => s + r.actualLT, 0) / ltLines.length : null;
  const avgVendorLT = ltLines.length > 0 ? ltLines.reduce((s, r) => s + r.vendorLT, 0) / ltLines.length : null;
  const ltDelta = avgActualLT != null && avgVendorLT != null ? avgActualLT - avgVendorLT : null;

  const cwd = xaF.filter(r => r.initialPromise && r.lastReceipt);
  const cotl = cwd.filter(r => r.lastReceipt <= r.initialPromise).length;
  const cotr = cwd.length > 0 ? (cotl / cwd.length) * 100 : null;
  const cltLines = xaF
    .filter(r => r.initialPromise && r.createDate && r.lastReceipt && r.leadTime > 0)
    .map(r => {
      const actualLT = Math.round((r.initialPromise - r.createDate) / 86400000);
      const onTime = r.lastReceipt <= r.initialPromise;
      const fullLT = actualLT >= r.leadTime;
      return { actualLT, vendorLT: r.leadTime, onTime, fullLT, month: r.initialPromise.toISOString().slice(0, 7) };
    });
  const cFullLTLines = cltLines.filter(r => r.fullLT);
  const cShortLTLines = cltLines.filter(r => !r.fullLT);
  const cFullLTOT = cFullLTLines.length > 0 ? cFullLTLines.filter(r => r.onTime).length : 0;
  const cFullLTRate = cFullLTLines.length > 0 ? (cFullLTOT / cFullLTLines.length) * 100 : null;
  const cShortLTOT = cShortLTLines.length > 0 ? cShortLTLines.filter(r => r.onTime).length : 0;
  const cShortLTRate = cShortLTLines.length > 0 ? (cShortLTOT / cShortLTLines.length) * 100 : null;

  const md = {};
  wd.forEach(r => {
    const k = r.dockDate.toISOString().slice(0, 7);
    if (!md[k]) md[k] = { month: k, total: 0, onTime: 0, fullT: 0, fullOT: 0, shortT: 0, shortOT: 0, cTotal: 0, cOT: 0, cFullT: 0, cFullOT: 0, cShortT: 0, cShortOT: 0 };
    md[k].total++;
    if (r.lastReceipt <= r.dockDate) md[k].onTime++;
  });
  ltLines.forEach(r => {
    if (md[r.month]) {
      if (r.fullLT) { md[r.month].fullT++; if (r.onTime) md[r.month].fullOT++; }
      else { md[r.month].shortT++; if (r.onTime) md[r.month].shortOT++; }
    }
  });
  cwd.forEach(r => {
    const k = r.initialPromise.toISOString().slice(0, 7);
    if (md[k]) { md[k].cTotal++; if (r.lastReceipt <= r.initialPromise) md[k].cOT++; }
  });
  cltLines.forEach(r => {
    if (md[r.month]) {
      if (r.fullLT) { md[r.month].cFullT++; if (r.onTime) md[r.month].cFullOT++; }
      else { md[r.month].cShortT++; if (r.onTime) md[r.month].cShortOT++; }
    }
  });
  const trend = Object.values(md)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map(m => ({
      ...m,
      rate: m.total > 0 ? (m.onTime / m.total) * 100 : 0,
      fullRate: m.fullT > 0 ? (m.fullOT / m.fullT) * 100 : null,
      shortRate: m.shortT > 0 ? (m.shortOT / m.shortT) * 100 : null,
      cRate: m.cTotal > 0 ? (m.cOT / m.cTotal) * 100 : null,
    }));

  const ts = siF.reduce((s, r) => s + r.spend, 0);
  const tv = siF.reduce((s, r) => s + r.savings, 0);
  const sr = ts > 0 ? (tv / ts) * 100 : null;
  const cb = {};
  siF.forEach(r => {
    if (!cb[r.category]) cb[r.category] = { category: r.category, spend: 0, savings: 0 };
    cb[r.category].spend += r.spend;
    cb[r.category].savings += r.savings;
  });
  const cats = Object.values(cb).sort((a, b) => b.spend - a.spend);

  const tqi = qF.reduce((s, r) => s + r.qualityIssues, 0);
  const tdp = qF.reduce((s, r) => s + r.partQty, 0);
  const dr = tqr > 0 ? (tdp / tqr) * 100 : null;

  let ds = 0, cs = 0, qs = 0, cnt = 0;
  if (otr != null) { ds = Math.min(otr, 100); cnt++; }
  if (sr != null) { cs = Math.min(50 + sr * 5, 100); cnt++; }
  if (tqi >= 0 && tl > 0) { qs = Math.max(0, 100 - (tqi / tl) * 100); cnt++; } else if (tqi === 0) { qs = 100; cnt++; }
  const os = cnt > 0 ? ds * 0.4 + cs * 0.3 + qs * 0.3 : null;

  return {
    vendor,
    del: {
      tl, cl, ol, otr, otl, wd: wd.length, tqo, tqr, toq, fr, alt, rr, trend,
      fullLTRate, fullLTLines: fullLTLines.length, fullLTOT,
      shortLTRate, shortLTLines: shortLTLines.length, shortLTOT,
      avgActualLT, avgVendorLT, ltDelta, ltTotal: ltLines.length,
      cotr, cotl, cwd: cwd.length,
      cFullLTRate, cFullLTLines: cFullLTLines.length, cFullLTOT,
      cShortLTRate, cShortLTLines: cShortLTLines.length, cShortLTOT,
    },
    cost: { ts, tv, sr, cats, lc: siF.length },
    qual: { tqi, tdp, dr, items: qF },
    scores: { d: ds, c: cs, q: qs, o: os },
    hasDel: xaF.length > 0,
    hasCost: siF.length > 0,
    hasQual: qF.length > 0,
  };
}
