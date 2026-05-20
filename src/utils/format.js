import { C } from "../constants.js";

export function fmt(n, dec = 0) {
  return n == null || isNaN(n)
    ? "—"
    : Number(n).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

export function fmtUSD(n) {
  return n == null || isNaN(n)
    ? "—"
    : "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtUSDk(n) {
  if (n == null || isNaN(n)) return "—";
  const a = Math.abs(n);
  if (a >= 1e6) return (n < 0 ? "-" : "") + "$" + fmt(a / 1e6, 1) + "M";
  if (a >= 1e3) return (n < 0 ? "-" : "") + "$" + fmt(a / 1e3, 1) + "K";
  return fmtUSD(n);
}

export function pctF(n) {
  return n == null || isNaN(n) ? "—" : Number(n).toFixed(1) + "%";
}

export function gc(s) {
  return s >= 80 ? C.green : s >= 60 ? C.amber : C.red;
}

export function gl(s) {
  return s >= 90 ? "A" : s >= 80 ? "B" : s >= 70 ? "C" : s >= 60 ? "D" : "F";
}
