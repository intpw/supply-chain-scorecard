# Supply Chain Scorecard

A fast, browser-based vendor performance dashboard. Upload your MRP, spend, and quality exports — get instant scorecards, trends, and exportable reports with no server required.

## Quick Start

```bash
git clone <your-repo-url>
cd supply-chain-scorecard
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Build for production

```bash
npm run build
npm run preview   # optional local preview of the build
```

The `dist/` folder can be deployed to any static host (Netlify, Vercel, GitHub Pages, S3, etc.).

## Data File Formats

| File | Required Columns |
|------|-----------------|
| **MRP / Delivery** (XA export) | `Vendor`, `Vendor Name`, `Dock`, `Last `, `Create date`, `Quantity`, `Received`, `Open Qty`, `Item status`, `Lead time vendor`, `Order reschedule `, `Initial Promise` |
| **Cost / Spend** (Sievo export) | `Normalized supplier`, `ERP vendor number`, `Category L3`, `Total savings (USD)`, `Spend (USD)` |
| **Quality** (QSM export) | `Supplier`, `Quality Issues`, `Part Qty` |

Accepted formats: `.xlsx`, `.xls`, `.csv`

## Performance Architecture

Heavy work runs in a **Web Worker** so the UI stays responsive even with large files:

- XLSX parsing (zero-copy `ArrayBuffer` transfer to worker)
- `buildVendors` — fuzzy vendor name matching across all three data sources
- `computeCard` — all metrics computed for every vendor up front

The main thread only handles UI state and does an O(1) lookup into the pre-computed results when you select a vendor.

Additional optimizations:
- `React.memo` on all pure display components
- `useDeferredValue` for search inputs (non-blocking)
- `@tanstack/react-virtual` virtualizes the rankings table (handles 500+ vendors)
- XLSX library lazy-loaded only on export click (~1 MB saved from initial bundle)
- Vite code splits recharts into its own chunk

## Scoring

| Dimension | Weight | Formula |
|-----------|--------|---------|
| Delivery | 40% | ROTD % (on-time receipts vs dock date) |
| Cost | 30% | `50 + savings_rate × 5` (capped at 100) |
| Quality | 30% | `100 − (issues / PO_lines × 100)` |

**Grades:** A ≥ 90 · B ≥ 80 · C ≥ 70 · D ≥ 60 · F < 60

## Tech Stack

- [Vite](https://vitejs.dev/) — build tool
- [React 18](https://react.dev/) — UI
- [Recharts](https://recharts.org/) — charts
- [SheetJS (xlsx)](https://sheetjs.com/) — Excel parsing & export
- [@tanstack/react-virtual](https://tanstack.com/virtual) — virtual table rows
