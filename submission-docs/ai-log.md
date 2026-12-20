# AI Development Log — `networth-codex`

- **Repository:** `cameraman-pritam/networth-codex` *(not publicly indexed on GitHub at time of log generation; file paths and modules reflect the provided workspace/session breakdown)*
- **Primary AI Assistant:** Gemini (plus **Google Stitch** for frontend UI scaffolding/design assistance)
- **Estimated AI-Assisted Code Share:** ~30–40% of codebase (covering selected configs, Cloudflare Turnstile auth wiring, and the modules/fixes documented below); the entire frontend was built with assistance from free online templates and Google Stitch
- **Human Ownership:** Core architecture, mathematical specification (`./notes/algorithm.md`, `/notes/api.md`), final diffs, verification, and secret/deployment management remain under Pritam Santra's ownership.

---

## 1. Hardest Parts of the Code

- **Integer-safe ledger & refund capping** (`backend/src/engine.cpp`): Two-pass refund netting so a linked refund arriving *before* its parent debit still caps at `min(refund_amount, remaining_unrefunded(parent))`, plus opaque `dedupe_key` deduplication.
- **Drift-free weekly vault allocation in runway simulation** (`backend/src/engine.cpp`): Bresenham-style daily split (`((d + 1) * wk_vault) / 7 - (d * wk_vault) / 7`) so 7 days sum to the exact integer weekly allocation without rounding drift, capped at `3650` days to avoid infinite loops.
- **Midnight wrap-around & closed-loop calibration** (`backend/src/engine.cpp`): Quiet hours crossing midnight (`23 -> 6`), bounded hysteresis thresholds, Beta-Binomial regret updates with decay, UCB1 bandit exploration (pulling unvisited arms first), and dual-speed EWMA drift detection.
- **Zero-dependency strict JSON parser + Action-Gate** (`backend/src/ai_bridge.cpp`): Built without `nlohmann/json` or `std::regex` to keep the WASM binary compact (`104K`). Uses `std::from_chars` to reject floats/exponents on `amount_paise`, duplicate keys, unknown fields, negative values, and low confidence, then re-sanitizes output strings.
- **Emscripten WASM boundary & async `emscripten_fetch` lifetime** (`backend/src/wasm_bindings.cpp`): Converting `std::int64_t` <-> JS `double` to avoid `BigInt` breaking `JSON.stringify`, and keeping `FetchJob::body` alive on the heap until `fetch_ok` / `fetch_err` fires (since `emscripten_fetch` does not copy `requestData`).
- **Raw POSIX socket HTTP proxy + `libcurl` HTTPS** (`backend/src/server.cpp`, `backend/src/http_client.cpp`): Manual HTTP/1.1 framing, form URL-encoding for Cloudflare Turnstile `siteverify`, and wrapping/extracting Gemini `generateContent` JSON responses.

---

## 2. Edge Cases Caught & Remaining Potential Bugs

### Fixed During Development
- **Vite 8 dev import rejection** (`frontend-main/src/lib/wasmEngine.js`): Direct import of `"/wasm/networth_wasm.js"` failed with HTTP 500 even with `/* @vite-ignore */`; resolved by constructing `${window.location.origin}/wasm/networth_wasm.js` at runtime.
- **React Compiler lint on `LedgerProvider`** (`frontend-main/src/context/LedgerContext.jsx`): Synchronous `setEntries` / `setVaults` inside `useEffect` triggered `oxlint`'s `react(set-state-in-effect)`; split local/remote state and derived from `uid`.
- **Deprecated Gemini model:** `models/gemini-2.5-flash` returned `404` for new users; switched to `models/gemini-3.5-flash-lite`.
- **Node 20 ESM smoke test:** Emscripten Docker `wasm_smoke.mjs` required emitting `{"type":"module"}` into `/build-wasm/package.json`.
- **Minified WASM lint noise:** Scoped lint execution to `oxlint src` to ignore 76 warnings on generated `public/wasm/networth_wasm.js`.

### Known Limitations / Watchlist
- **Strict JSON parser & Unicode escapes** (`backend/src/ai_bridge.cpp`): Rejects `\uXXXX` escapes (e.g., `\u20b9`), returning `422` from the proxy.
- **Single-threaded blocking proxy & `pick_jstr`** (`backend/src/server.cpp`): Sequential `accept()`, substring-based `pick_jstr` (`"token"`, `"text"`), case-sensitive `Content-Length` handling, and wildcard `Access-Control-Allow-Origin: *` needing origin restriction for production.
- **Manual Embind memory cleanup** (`backend/src/wasm_bindings.cpp`): Callers instantiating `new eng.Vector*()` must call `.delete()` before hitting the 16 MB linear memory cap.
- **React StrictMode + email link race** (`frontend-main/src/routes/AuthPage.jsx`): Double `useEffect` in dev mode can race `completeEmailLink()`.
- **Float FX conversion in UI state** (`frontend-main/src/context/useCurrency.js`, `frontend-main/src/routes/TrackerPage.jsx`): `num / currency.rateFromUsd` is acceptable for preview, but production Firestore writes should persist integer minor units (`amountMinor`) plus currency code.
- **Browser UI quirks:** Turnstile iframe theme lag after rapid light/dark toggles (`frontend-main/src/components/CaptchaSlot.jsx` — candidate `key={theme}` fix) and dual native/custom arrows on `<select>` in Linux Chromium (`frontend-main/src/components/CurrencySelect.jsx`).

---

## 3. Hardest Configs & Manual Developer Steps

1. **Docker + CMake + Emscripten toolchain** (`backend/Dockerfile`, `backend/CMakeLists.txt`, `backend/compose.yaml`): Maintaining dual native (`clang`, `libcurl`, `ctest`) and WASM (`emcmake`, `-Oz -flto -fno-exceptions --bind -sFETCH=1 -sFILESYSTEM=0 -sINITIAL_MEMORY=1048576 -sMAXIMUM_MEMORY=16777216 -sEXPORT_ES6=1`) outputs mounted to `../frontend-main/public/wasm:/out`.
2. **React Router v8 + Vite 8 + React Compiler** (`frontend-main/package.json`, `frontend-main/vite.config.js`, `frontend-main/src/router.jsx`): Migrating off `react-router-dom` to `react-router` / `react-router/dom` alongside `@rolldown/plugin-babel` (`reactCompilerPreset()`) and route `lazy` splitting.
3. **Tailwind v4 CSS-first migration** (`frontend-main/src/index.css`): Replacing v3 JS config with `@custom-variant dark (&:where(.dark, .dark *));` and `@theme` tokens.
4. **Firebase Console & Security Rules** (`frontend-main/firebase.json`, `frontend-main/firestore.rules`): Enabling Email/Password + Email Link auth, authorized domains, `request.auth.uid == userId` rules, and manual `firebase deploy --only firestore:rules`.
5. **Cloudflare Turnstile & Secret Hygiene** (`.gitignore`, `frontend-main/.env.local`, `backend/.env`, `backend/compose.yaml`): Configuring hostnames for site key `0x4AAAAAAG4TwqL6_lkBP3Hp`, keeping only `.env.example` in git, rotating any exposed keys, and injecting `AI_API_KEY`, `TURNSTILE_SECRET_KEY`, and `VITE_API_BASE_URL` at deploy time.

---

## 4. Prompt-to-Artifact Traceability (Gemini, Google Stitch & Templates)

| Workstream | Key Prompt Trigger / Source | AI & Template Role | Verification / Human Gate |
| :--- | :--- | :--- | :--- |
| Entire Frontend (`frontend-main/`) | Free online templates + Google Stitch UI generation | Provided layout starters, component structures, and visual scaffolding | Adapted to app state, routing, a11y, and `oxlint src` |
| Docker + C++20 + Emscripten Engine | Docker-only backend from `./notes/algorithm.md`, browser-friendly WASM | Drafted build/engine scaffolding (Gemini) | Checked against algorithm spec & memory cap |
| HTTPS Proxy + AI Bridge | Modular API calls per `/notes/api.md` | Drafted `libcurl`/bridge integration (Gemini) | Audited input scope & response parsing |
| React 19 + Vite 8 + Router v8 | Edge 2026 React Router + compiler/lint setup | Proposed migration & config edits (Gemini) | Verified dev/build routing & `oxlint src` |
| Theme, Currencies, Auth & Turnstile | Purple palette, CSV export, email-link/passwordless auth, Turnstile widget | Generated UI/auth/Turnstile wiring (Gemini + Stitch/templates) | Checked hostnames, secret split & theme state |
| Data Minimization & Recreate | Strip UPI/confidential fields, recreate logic with identical behavior | Rewrote notes/sanitizers/handlers (Gemini) | Confirmed behavioral parity & field removal |
| Secret Hygiene & Model Discovery | Commit `.env.example` only, discover Gemini model, wire Turnstile | Helped locate working model ID (Gemini) | Rotated secrets & verified env boundaries |
| WASM Output Wiring | Direct WASM artifact path via `compose.yaml` | Updated volume/output mapping (Gemini) | Confirmed runtime load from `/wasm/` |
| Final Persistence & Rules Audit | End-to-end check including Firestore storage | Summarized risks & manual steps (Gemini) | Manual rules deploy & live test pass |s