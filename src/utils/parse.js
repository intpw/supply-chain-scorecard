export function parseDate(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  if (typeof v === "number") {
    const d = new Date((v - 25569) * 86400000);
    return isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

export function extractNum(s) {
  if (!s) return null;
  const m = String(s).match(/^(\d+)/);
  return m ? parseInt(m[1]) : null;
}

// Pre-normalizes both sides once; faster than calling toUpperCase/replace twice per comparison.
export function fuzzy(a, b) {
  if (!a || !b) return false;
  const na = a.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const nb = b.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return na === nb || na.includes(nb) || nb.includes(na);
}
