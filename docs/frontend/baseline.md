# Frontend performance baseline ("Before")

Issue: #34 · Branch: `AITU-34-frontend-tooling` · Measured: 2026-12-24 (fetch times 08:56–08:57 UTC)

This is the reference point for later frontend optimisation work. Every number below is
copied from the build output or from the Lighthouse JSON reports in
[`lighthouse/before/`](lighthouse/before/). Nothing is estimated.

## Lab conditions

| Item | Value |
|---|---|
| Code | `AITU-34-frontend-tooling` at `0bab758` plus this commit (no runtime code changed) |
| OS | Windows 11 Pro (NT 10.0.26300) |
| Node.js | 26.15.1 |
| Browser | Google Chrome 159.0.8154.113, headless (`--headless=new`) |
| Lighthouse | 13.9.1 (`frontend/node_modules`), CPU benchmark index 3014–3322 |
| Server | `vite preview` serving the production build at `http://127.0.0.1:4173` |
| Backend | **Off**: nothing listens on `127.0.0.1:8000` |
| Runs | 3 per page and form factor; the median run (Lighthouse `computeMedianRun`) is reported and kept |
| Mobile | Lighthouse default (simulated Moto G Power, slow 4G, 4× CPU throttling) |
| Desktop | `--preset=desktop` |

**Backend-off note.** On startup the app restores the session with `POST /api/auth/refresh`.
With the backend off, the Vite proxy cannot connect (`ECONNREFUSED 127.0.0.1:8000`) and answers
**500**. The browser logs this as a console error, so the Best Practices audit
`errors-in-console` fails on every page. The UI handles it (signed-out state) and both pages
render. The "After" runs must use the same backend-off setup to be comparable.

## Reproduce

```powershell
cd frontend
npm ci
npm run build
Start-Process node -ArgumentList 'node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort' -WindowStyle Hidden
# repeat 3 times per URL; add --preset=desktop for desktop runs
node node_modules/lighthouse/cli/index.js http://127.0.0.1:4173/ --output=json --output-path=landing-mobile-1.json `
  --chrome-path="C:\Program Files\Google\Chrome\Application\chrome.exe" --chrome-flags="--headless=new" --quiet
```

## Production build (`npm run build`, Vite 6.4.3)

| File | Size | Gzip |
|---|---:|---:|
| `dist/index.html` | 0.69 kB | 0.41 kB |
| `dist/assets/index-*.css` | 42.42 kB | 9.64 kB |
| `dist/assets/HHImportDialog-*.js` | 2.90 kB | 1.11 kB |
| `dist/assets/index-*.js` (main) | **501.14 kB** | **149.97 kB** |

Vite warns that the main chunk is larger than 500 kB. All 10 pages are in the main chunk.
Only the admin hh.kz import dialog is split out.

## Lighthouse scores (median run)

| Page | Form factor | Performance | Accessibility | Best Practices | SEO | Agentic Browsing |
|---|---|---:|---:|---:|---:|---:|
| `/` | Mobile | 94 | 95 | 96 | 91 | 50 |
| `/` | Desktop | 97 | 95 | 96 | 91 | 50 |
| `/login` | Mobile | 98 | 94 | 96 | 91 | 50 |
| `/login` | Desktop | 100 | 94 | 96 | 91 | 50 |

## Lab metrics (median run)

| Page | Form factor | FCP | LCP | TBT | CLS | Speed Index |
|---|---|---:|---:|---:|---:|---:|
| `/` | Mobile | 1.77 s | 2.96 s | 0 ms | 0 | 1.77 s |
| `/` | Desktop | 0.66 s | 1.19 s | 0 ms | 0.0006 | 0.66 s |
| `/login` | Mobile | 1.76 s | 2.26 s | 0 ms | 0 | 1.76 s |
| `/login` | Desktop | 0.66 s | 0.66 s | 0 ms | 0.00003 | 0.66 s |

INP is not measured: it needs real user interactions (field data). TBT is the lab proxy.
Run-to-run spread was small (FCP within 13 ms). Exception: `/login` mobile LCP was
1.77 s in one of three runs because a different element was picked as LCP.

## Audits that failed (median runs)

| Category | Audit | Pages | Detail |
|---|---|---|---|
| Performance | `render-blocking-insight` | all | Google Fonts CSS (`@import` in `styles.css`, 5 Manrope weights) blocks rendering for ~1.0 s on mobile. Lighthouse estimates 1,160 ms saving on `/` |
| Performance | `network-dependency-tree-insight` | all | Chain HTML → CSS → `fonts.googleapis.com` CSS → font files |
| Performance | `unused-javascript` | all | ~65 KiB of the 140 KiB main chunk (transfer) is unused on first load (46%) |
| Performance | `largest-contentful-paint` | `/` mobile | 2.96 s (score 0.79). The LCP element is the hero `h1`, with 652 ms render delay |
| Accessibility | `color-contrast` | all | `/`: 9 elements (e.g. `#8e949c` at 3.05:1, `#5e7f9f` at 4.18:1, `#587795` at 4.11:1). `/login`: 1 element (`#5c7e9f` at 3.69:1) |
| Best Practices | `errors-in-console` | all | The `/api/auth/refresh` 500 described above |
| SEO | `robots-txt` | all | There is no `robots.txt`. The SPA fallback serves `index.html`, which Lighthouse parses as 16 invalid lines |
| Agentic Browsing | `llms-txt`, `ard-schema` | all | No `llms.txt`, no structured data |

Total transfer per page load is 200 KiB on both pages.

## Evidence files

The median report of each page and form factor is committed. The other 8 runs were discarded
to keep the repository small. Open a report in the
[Lighthouse viewer](https://googlechrome.github.io/lighthouse/viewer/) to inspect it.

- [`lighthouse/before/landing-mobile.json`](lighthouse/before/landing-mobile.json): `/`, mobile
- [`lighthouse/before/landing-desktop.json`](lighthouse/before/landing-desktop.json): `/`, desktop
- [`lighthouse/before/login-mobile.json`](lighthouse/before/login-mobile.json): `/login`, mobile
- [`lighthouse/before/login-desktop.json`](lighthouse/before/login-desktop.json): `/login`, desktop