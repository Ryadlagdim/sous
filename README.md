# Sous - where your money goes

A private monthly salary and spending tracker. It runs in the browser, installs on your phone like an app, and works offline. **Your data never leaves your device**: no server, no account, no analytics, no external requests.

Live: https://ryadlagdim.github.io/sous/

## What it does

- **Fast entry**: the big `+` button, amount first, category chips (recent ones first), "25 café" style quick line, optional voice dictation. Installed app shortcuts: *Add expense* and *Scan receipt*.
- **Salary and months**: set your monthly salary once, it is added every month. One-off incomes too. Month navigation.
- **Where it goes**: spending by category (donut), per day (bars with your daily allowance line), budget vs actual per category, savings rate, projected month end (fixed costs are not extrapolated).
- **Day by day**: daily allowance, what is left today, a 7-day strip (green under, red over), streaks for days logged and days under allowance.
- **Budgets and alerts**: budget per category, a toast at 80% and when you go over.
- **Recurring expenses**: rent, subscriptions, added automatically on their day. A **subscription detector** suggests recurring costs it finds in your history.
- **Insights and comparison**: plain sentences ("Groceries is up 40%"), month vs previous month per category, 6-month trend, month report you can copy or print.
- **Savings**: a dedicated tab. Put money aside or withdraw (optionally for a goal), set a monthly savings target (it is reserved, so your daily allowance and "safe per day" shrink accordingly), progress for the month, total saved, 6-month bars, goals with progress, history you can undo.
- **Receipt scanner**: take or pick a photo, local OCR (Tesseract, bundled, French + English) reads amount, date and merchant, you confirm before saving. The photo is compressed and kept in an on-device **receipt vault** (or discarded, your choice).
- **Receipt vault**: gallery or list, search, filter by month and category, sort by date, amount or merchant, each receipt is linked to its expense, storage meter, one-tap recompression.
- **Backup**: JSON (data only), JSON with receipt images, CSV export, JSON/CSV import.
- French and English, MAD by default (EUR, USD, GBP, CAD, AED, SAR, CHF, XOF, TND, DZD available), light/dark theme.

## Privacy

- The live link is a demo on `ryadlagdim.github.io`, an address shared with other projects of the same owner. Browser storage is separated per address (origin), not per project folder, so any script on that address could read it. Only the owner publishes there, and this app loads no outside code, but for real salary and receipts prefer your own isolated host (own domain or separate account) or back up often. A backup (JSON) is always one tap away in Settings.
- Data is stored in `localStorage` (entries) and `IndexedDB` (receipt images) of your browser. Nothing is uploaded.
- A strict Content-Security-Policy blocks any request to other sites.
- OCR runs fully in your browser from files in `vendor/`.
- Exception: **voice dictation** uses the browser's own speech service (Chrome and Safari send audio to Google or Apple). The app says so next to the microphone button. Typing is fully local.
- Browsers can erase site data (clearing data, low storage on iOS for sites you do not use). Make backups. The app asks for persistent storage and reminds you to back up.

## Install

- **Android (Chrome)**: open the link, menu, *Install app* (or *Add to Home screen*). Long-press the icon for the *Add expense* and *Scan receipt* shortcuts.
- **iPhone/iPad (Safari)**: open the link, Share, *Add to Home Screen*. Needs iOS 16.4+ for best offline/storage behaviour. iOS has no manifest shortcuts and no voice dictation in installed web apps.
- **Desktop (Chrome/Edge)**: install icon in the address bar.
- After the first visit it works offline. In Settings, *Download the scanner (for offline use)* caches the OCR files (about 5 MB) so scanning also works without a connection.

## Develop

```
npm test                       # 22 tests on the pure logic (node:test, no dependencies)
python3 -m http.server 8080    # then open http://localhost:8080
```

No build step, no dependencies. Files: `src/logic.js` (pure logic), `src/app.js` (UI), `src/vault.js` (receipts, compression, OCR), `src/i18n.js`, `src/demo.js`, `sw.js` (offline).

## Licenses

MIT for this project. Bundled in `vendor/tesseract/`: Tesseract.js (Apache-2.0), tesseract-core (Apache-2.0), traineddata for `eng` and `fra` from `@tesseract.js-data` (Apache-2.0).
