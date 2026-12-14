# Pocket Tracker

A simple, offline-first daily pocket money & expense tracker. React + Vite,
Recharts for charts, XLSX for spreadsheet export, lucide-react for icons.
All data lives in your browser's `localStorage` — no login, no backend, no
cloud sync.

## Run it

```bash
npm install
npm run dev       # local dev server
npm run build     # production build -> dist/
npm run preview   # preview the production build
npm run lint      # oxlint
```

## What changed from the previous version

- **Storage**: `window.storage` is gone. All persistence now goes through
  `src/lib/storage.js`, a small localStorage abstraction that safely handles
  missing/corrupted data and never throws.
- **Pages**: Today, Week, Month, Calendar, More (previously a single Trends
  tab). Week and Month are full reviews with stat cards, charts, category
  breakdowns, and insights.
- **Categories, timestamps, edit/delete**: expenses now carry a category and
  a real timestamp, and can be edited or deleted (with a confirmation dialog
  before delete).
- **Dark mode**: Light / Dark / System, persisted, driven by CSS variables
  in `src/index.css` so every surface (cards, charts, dialogs, inputs)
  themes correctly.
- **Backup/restore**: JSON export + import under More, with a confirmation
  before an import overwrites existing data.
- **Excel/CSV export**: three-sheet workbook (Summary / Expenses /
  Categories) for the current month, plus a flat CSV option.
- **PWA**: installable, works offline after first load (`vite-plugin-pwa`).

## Project structure

```
src/
├── components/        UI building blocks (SummaryCard, ExpenseForm, charts, ...)
├── pages/              Today / Week / Month / Calendar / More
├── lib/
│   ├── storage.js      localStorage load/save/backup, never throws
│   ├── useAppData.js   single source of truth for all data + mutations
│   ├── useTheme.js     light/dark/system theme
│   ├── calculations.js received/spent/saved/rate math, insights
│   ├── dates.js         local-timezone-safe date helpers, Mon-Sun weeks
│   ├── export.js        Excel/CSV/JSON export
│   └── format.js         currency/percent formatting
├── types/index.js       data shapes + category list (JSDoc, not TS -
│                         kept the project in plain JS to match the
│                         original codebase)
├── App.jsx
└── main.jsx
```

## Data model

```js
{
  version: 1,
  days: {
    "2026-08-09": {
      received: 200,
      expenses: [
        { id, amount, note, category, timestamp }
      ]
    }
  }
}
```

Dates are always local `YYYY-MM-DD` strings, never derived from
`toISOString()`, so an expense logged near midnight can't drift onto the
wrong day.

## Verified

- `npm run build` completes cleanly (no compile errors).
- `npm run lint` (oxlint) reports 0 errors.
- Core calculation logic (spent/saved/savings-rate, week boundaries,
  month day coverage, category totals, zero-received edge case) and the
  storage layer (refresh/restart persistence round-trip, corrupted-JSON
  fallback, invalid-backup handling) were exercised with standalone Node
  test scripts during development - all assertions passed.

What wasn't possible in this environment: clicking through the actual
running UI in a browser (add money, add expenses, edit/delete, refresh,
check calendar/week/month, export, dark mode) the way you would during
manual QA. Please run `npm run dev` and click through those flows once
before treating this as final. If anything looks off, tell me what you're
seeing and I'll fix it directly in the project.
