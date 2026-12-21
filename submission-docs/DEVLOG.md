# Engineering Devlog — `networth-codex`

First-person engineering log covering architecture pivots, runtime bugs, manual fixes, and verification beyond what is already attributed in [ai-log.md](./ai-log.md).

---

## 1. Beyond `ai-log.md`: What Changed & Why

[ai-log.md](./ai-log.md) covers the initial C++20/Emscripten core (`engine.cpp`, `ai_bridge.cpp`, `wasm_bindings.cpp`, `server.cpp`), the React 19/Vite 8/Router v8 scaffold, early `oxlint`/WASM path fixes, and secret hygiene setup. Everything below tracks the subsequent production hardening, Cloudflare Worker pivot, UI/UX fixes, and judge-ready demo workspace.

### Sprint A — Moving Off the Docker Socket Proxy to Cloudflare Workers
*Commits: `c6077b2`, `65e9092`, `08a4711`*

- **Why I pivoted away from `backend/src/server.cpp` in production:**
  - Firebase Spark (free tier) does not include Cloud Functions or Cloud Run without upgrading to Blaze (billing required).
  - I checked whether Cloudflare Turnstile `siteverify` could move straight into React: `OPTIONS https://challenges.cloudflare.com/turnstile/v0/siteverify` with `Origin: http://localhost:5173` returned `HTTP/2 404` with no `Access-Control-Allow-Origin` header, so browser `fetch()` is blocked by CORS.
- **Worker + C++ WASM integration (`worker/src/index.js`, `backend/CMakeLists.txt`, `backend/Dockerfile`, `backend/compose.yaml`):**
  - Added a dedicated `networth_wasm_worker` CMake target (`-sENVIRONMENT=web,worker -sDYNAMIC_EXECUTION=0`) and mounted `../worker/src/wasm:/worker_out` in `compose.yaml` so one Docker run exports both browser and Worker WASM artifacts.
  - Hit and resolved four `workerd` runtime failures before `wasm_loaded: true` succeeded:
    1. `Could not resolve "module"` when using the Node-enabled `networth_wasm.js` glue.
    2. `TypeError: Cannot read properties of undefined (reading 'href')` from Emscripten's worker `self.location.href` lookup (fixed by initializing `globalThis.location` in `getEngine()`).
    3. Cross-request promise cancellation (`handle_cross_request_promise_resolution`) when caching an async `WebAssembly.instantiate` promise globally (fixed by instantiating `new WebAssembly.Instance(wasmMod, imports)` synchronously per request).
    4. `EvalError: Code generation from strings disallowed` from Embind's `new Function(...)` wrapper (fixed by compiling with `-sDYNAMIC_EXECUTION=0`).
  - Hit `HTTP 502` on `/api/networth/chat` and `/api/networth/ai-propose` even though `backend/.env` returned `HTTP 200` directly from Gemini; fixed by `.trim()`-ing Worker env bindings and re-uploading `AI_API_KEY` cleanly via `wrangler secret put`.

### Sprint B — Live E2E Fixes, Firestore Setup & UI Bug Squashing
*Commits: `75594ce`, `b8c1fef`, `b599005`*

- **Firestore `(default)` DB & Rules:** Browser E2E testing created a real account (`Alex Rivera`) via Turnstile + Firebase Auth, then caught `"Saving..."` hangs and missing persistence across reloads. Checking `https://firestore.googleapis.com/v1/projects/networth-codex/databases/(default)/documents/users` returned `404 NOT_FOUND` — the `(default)` database hadn't been created in Firebase Console yet, and once created in production mode threw `missing or insufficient permissions` until `frontend-main/firestore.rules` was published.
- **Partial-merge bug in `savePrefsDoc` (`frontend-main/src/lib/firestoreStore.js`):** Saving `balance`/`balanceMonth` originally risked resetting `mask`/`mock` via `Boolean(undefined)`. Rewrote `savePrefsDoc` to patch only defined fields and changed `subPrefs` to invoke its callback even when `!snap.exists()` so new accounts trigger onboarding immediately.
- **Resolved watchlist bugs from `ai-log.md`:**
  - Fixed `CaptchaSlot.jsx` stale iframe theme on rapid theme toggle using `key={`${id}-${theme}`}`.
  - Fixed `CurrencySelect.jsx` double arrow and top-aligned text on Linux Chromium via `.no-native-arrow` (`appearance: none`, `::picker-icon { display: none; }`) and `leading-none py-0`.
  - Fixed `LedgerContext.jsx` auth-restore flash by gating workspace reads on `authReady`.

### Sprint C — Feature Completion, Themes & No-Login Judge Demo
*Commits: `e05e7d2` + current working tree (`git status`)*

- **Monthly Check-in (`BalancePrompt.jsx`):** Prompts on first run (`balance === null`) or new calendar month (`balanceMonth !== YYYY-MM`), computes `daysLeft`, `availBalance`, `spendablePool`, and `dailyPace`.
- **Vault Lifecycle (`GoalsPage.jsx`, `firestoreStore.js`, `LedgerContext.jsx`):** Added `updateVaultDoc` and `removeVaultDoc` so vaults support **+ Add**, **− Withdraw**, **+ Weekly** quick top-ups, automatic completion state, and deletion.
- **Manny AI Assistant (`MannyWidget.jsx`, `worker/src/index.js`):** Built an Alexa-style floating drawer with Web Speech API mic input, optional `speechSynthesis` replies, and structured Gemini actions (`log_expense`, `log_refund`, `deposit_vault`, `create_vault`, `navigate`) backed by C++ WASM PII scrubbing.
- **Categories, Real CSV Export & Pages:** Added `src/lib/categories.js` (`Food`, `Study`, `Transit`, `Essentials`, `Leisure` + keyword fallback), **Goods & needs vs. Leisure** breakdown in `AnalyticsPage.jsx`, real `downloadEntriesCsv` (`src/lib/csvExport.js`), `AboutPage.jsx`, `ProfilePage.jsx` (name edit, logout, Firestore+Auth deletion with recent-login re-auth), `NavAuthActions.jsx`, and custom SVG illustrations (`LandingIllustrations.jsx`) with Catppuccin Latte-on-green (light) and Catppuccin Mocha-on-purple (dark) palettes.
- **Live No-Login Judge Demo (uncommitted working tree):** Unified `DashboardPage.jsx`, `RunwayBurnChart.jsx`, `OutflowsDonut.jsx`, `AnalyticsPage.jsx`, `ChallengesPage.jsx`, and `TrackerPage.jsx` so signed-out visitors run the exact same live calculations backed by `localStorage` (`networth-demo-entries`, `networth-demo-vaults`, `networth-balance`) with a one-click **Reset demo** button.

---

## 2. Verification Log

| Check | Command | Observed Result |
| :--- | :--- | :--- |
| C++ unit tests | `cd backend && docker compose --profile test run --rm networth-test` | `1/1` passed (`networth_unit_tests`) |
| Emscripten WASM + Node smoke | `cd backend && docker compose --profile wasm run --rm networth-wasm` | Built `networth_wasm` (`63K`/`104K`) + `networth_wasm_worker` (`62K`/`104K`); `wasm_smoke.mjs` passed |
| Worker local + live health/sanitize | `curl https://networth-api.networth-codex.workers.dev/health` & `/api/networth/sanitize` | `{"status":"ok","wasm_loaded":true,"ai_configured":true,"turnstile_configured":true}`; stripped 10-digit ref token |
| Worker live Manny chat | `curl -X POST .../api/networth/chat` | Returned `{"reply":"I've logged ₹150 for your coffee.","action":{"type":"log_expense",...}}` |
| Frontend format, lint & build | `cd frontend-main && bunx prettier --check "src/**/*.{js,jsx,css}" && bun run lint && bun run build` | Prettier clean; `oxlint src`: `0 warnings, 0 errors` (40 files); `vite build` succeeded in `3.54s` |
| Live browser E2E (latest uncommitted demo-mode + `/profile` + Manny edits) | — | **unverified** (last full browser E2E ran prior to Worker migration, `/profile`, and unified demo-mode edits) |
| Firebase Hosting production deploy (`firebase deploy`) | — | **unverified** (not run in this environment) |

---

## 3. Remaining Tech Debt

- **Bundle size:** `vite build` warns on main chunk `dist/assets/index-*.js` (`958.72 kB` minified) — Firebase SDK and core modules can be split further via `rolldownOptions.output.codeSplitting`.
- **Worker CORS & rate limiting:** `worker/src/index.js` still uses `Access-Control-Allow-Origin: *` and has no per-IP rate limiting on `/api/networth/chat` or `/api/networth/ai-propose`.
- **Currency precision:** UI state still converts input amounts via `num / currency.rateFromUsd`; storing integer minor units + currency code in Firestore remains deferred.
- **Uncommitted working tree:** Current live-demo unification edits across `frontend-main/src/` (plus `submission-docs/`) are built and lint-clean locally, pending final commit and `firebase deploy`.
