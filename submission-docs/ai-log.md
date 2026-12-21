# AI Development Log. `Networth-codex`

- **Repository:** `cameraman-pritam/networth-codex` *(not publicly listed on GitHub when this log was written; file paths and modules match the workspace and session notes we had)*

- **AI Assistant:** Gemini (plus **Google Stitch** for help with frontend UI scaffolding and design)

- **Rough AI-Assisted Code Share:** about 30–40% of the codebase (some configs, the Cloudflare Turnstile auth wiring and the modules and fixes listed below); the whole frontend was built with help from online templates and Google Stitch

- **Human Ownership:** The core architecture, the math spec (`./notes/algorithm.md`, `/notes/api.md`), the diffs, checking the work and managing secrets and deployment all stay with Pritam Santra.

---

## 1. Hardest Parts of the Code

- **Integer- ledger and refund capping** (`backend/src/engine.cpp`): A two-pass refund netting so a linked refund that shows up *before* its parent debit still caps at `min(refund_amount, remaining_unrefunded(parent))`, plus deduplication with an opaque `dedupe_key`.

- **Drift-free weekly vault allocation in the runway simulation** (`backend/src/engine.cpp`): A Bresenham-style split (`((d + 1) * wk_vault) / 7. (D * wk_vault) / 7`) so 7 days add up to the exact integer weekly allocation with no rounding drift, capped at `3650` days so it never loops forever.

- **Midnight wrap-around and closed-loop calibration** (`backend/src/engine.cpp`): hours that cross midnight (`23 -> 6`), bounded hysteresis thresholds, Beta-Binomial regret updates with decay, UCB1 bandit exploration (it pulls arms first) and dual-speed EWMA drift detection.

- **Zero-dependency strict JSON. Action-Gate** (`backend/src/ai_bridge.cpp`): Built without `nlohmann/json` or `std::regex` to keep the WASM binary small (`104K`). It uses `std::from_chars` to reject floats and exponents on `amount_paise`, duplicate keys, unknown fields, negative values and low confidence, cleans the output strings again.

- **Emscripten WASM. Async `emscripten_fetch` lifetime** (`backend/src/wasm_bindings.cpp`): Converting `std::int64_t` <-> JS `so `BigInt` does not break `JSON.stringify` and keeping `FetchJob::body` alive on the heap until `fetch_ok` / `fetch_err` fires (because `emscripten_fetch` does not copy `requestData`).

- **Raw POSIX socket HTTP proxy and `libcurl` HTTPS** (`backend/src/server.cpp`, `backend/src/http_client.cpp`): Hand-rolled HTTP/1.1 framing, form URL-encoding for the Cloudflare Turnstile `siteverify` call and wrapping and pulling apart Gemini `generateContent` JSON responses.

---

## 2. Edge Cases. Remaining Possible Bugs

### Fixed During Development

- **Vite 8 dev import rejection** (`frontend-/src/lib/wasmEngine.js`): Importing `"/networth_wasm.js"` directly failed with HTTP 500 even with `/* @vite-ignore */`; fixed by building `${window.location.origin}/wasm/networth_wasm.js` at runtime.

- **React Compiler lint on `LedgerProvider`** (`frontend-main/src/context/LedgerContext.jsx`): Synchronous `setEntries` / `setVaults` inside `useEffect` tripped `oxlint`s `react(set-state-in-effect)`; split local and remote state and derived from `uid`.

- **Deprecated Gemini model:** `models/gemini-2.5-flash` returned `404` for new users; switched to `models/gemini-3.5-flash-lite`.

- **Node 20 ESM smoke test:** The Docker `wasm_smoke.mjs` needed `{"type":"module"}` written into `/build-wasm/package.json`.

- **Minified WASM lint noise:** Scoped lint to `oxlint src` to ignore 76 warnings on the generated `/wasm/networth_wasm.js`.

### Known Limits and Watchlist

- ** JSON parser and Unicode escapes** (`backend/src/ai_bridge.cpp`): It rejects `\uXXXX` escapes (for example `\u20b9`), which makes the proxy return `422`.

- **threaded blocking proxy and `pick_jstr`** (`backend/src/server.cpp`): Sequential `accept()`, substring-based `pick_jstr` (`"token"`, `"text"`), case-sensitive `Content-Length` handling and a wildcard `Access-Control-Allow-Origin: *` that needs origin restriction before production.

- **Manual Embind memory cleanup** (`backend/src/wasm_bindings.cpp`): Callers who create ` eng.Vector*()` must call `.delete()` before they hit the 16 MB linear memory cap.

- **React. Email link race** (`frontend-main/src/routes/AuthPage.jsx`): The double `useEffect` in dev mode can race `completeEmailLink()`.

- **Float FX conversion in UI state** (`frontend-/src/context/useCurrency.js`, `frontend-main/src/routes/TrackerPage.jsx`): `num / currency.rateFromUsd` is fine for a preview, but production Firestore writes should store integer minor units (`amountMinor`) plus the currency code.

- **Browser UI quirks:** The Turnstile iframe theme lags after light/dark toggles (`frontend-main/src/components/CaptchaSlot.jsx`. A candidate fix is `key={theme}`) and there are double native/custom arrows on `<select>` in Linux Chromium (`frontend-main/src/components/CurrencySelect.jsx`).

---

## 3. Hardest. Manual Developer Steps

1. **Docker + CMake + Emscripten toolchain** (`backend/Dockerfile`, `backend/CMakeLists.txt`, `backend/compose.yaml`): Keeping both the `clang`, `libcurl`, `ctest`) and WASM (`emcmake`, `-Oz -flto -fno-exceptions --bind -sFETCH=1 -sFILESYSTEM=0 -sINITIAL_MEMORY=1048576 -sMAXIMUM_MEMORY=16777216 -sEXPORT_ES6=1`) outputs mounted to `../frontend-main/public/wasm:/out`.

2. **React Router. Vite 8 + React Compiler** (`frontend-main/package.json`, `frontend-main/vite.config.js`, `frontend-main/src/router.jsx`): Moving off `react-router-dom` to `react-router` / `react-router/dom` along with `@rolldown/plugin-babel` (`reactCompilerPreset()`) and route `splitting.

3. **Tailwind v4 CSS- migration** (`frontend-main/src/index.css`): Swapping the v3 JS config for `-variant dark (&:where(.dark,.dark *));` and `@theme` tokens.

4. **Firebase Console and Security Rules** (`frontend-/firebase.json`, `frontend-main/firestore.rules`): Turning on Email/Password and Email Link auth, authorized domains, `request.auth.uid == userId` rules and a manual `firebase deploy --only firestore:rules`.

5. **Cloudflare Turnstile and Secret Hygiene** (`.gitignore`, `frontend-main`, `backend/.env`, `backend/compose.yaml`):  keeping only `.env.example` in git, rotating any exposed keys and injecting `AI_API_KEY`, `TURNSTILE_SECRET_KEY` and `VITE_API_BASE_URL` at deploy time.

---

## 4. Prompt-to-Artifact Traceability (Gemini, Google Stitch and Templates)

| Workstream | Key Prompt Trigger / Source | AI and Template Role | Verification / Human Gate |

| :--- | :--- | :--- | :---

| Entire Frontend (`frontend-main/`) Free online templates + Google Stitch UI generation | Gave layout starters, component structures and visual scaffolding | Adapted to app state, routing, a11y and `oxlint src` |

| Docker + C++20 + Emscripten Engine | Docker-only backend from `./notes/algorithm.md`, browser-friendly WASM | Drafted build and engine scaffolding (Gemini) | Checked against the algorithm spec and memory cap |

| HTTPS Proxy. AI Bridge | Modular API calls per `/notes/api.md` Drafted `libcurl` and bridge integration (Gemini) | Audited input. Response parsing |

| React 19 + Vite 8 + Router v8 | Edge 2026 React Router and compiler/lint setup Proposed migration and config edits (Gemini) | Verified dev/build routing and `oxlint src` |

| Theme, Currencies, Auth and Turnstile | Purple palette, CSV export, email-link/passwordless auth, Turnstile widget | Generated UI, auth and Turnstile wiring (Gemini + Stitch/templates) | Checked hostnames, secret split and theme state |

| Data Minimization and Recreate | Strip UPI and confidential fields, recreate logic with identical behavior | Rewrote notes, sanitizers and handlers (Gemini) | Confirmed parity and field removal |

| Secret Hygiene and Model Discovery | Commit `.env.example` find the Gemini model, wire Turnstile | Helped find the working model ID (Gemini) | Rotated secrets and checked env boundaries |

| WASM Output Wiring Direct WASM artifact path via `compose.yaml` | Updated volume and output mapping (Gemini) | Confirmed runtime load from `/wasm/`

| Final Persistence and Rules Audit | End-to-end check including Firestore storage | Summed up risks and manual steps (Gemini) | Manual rules deploy and live test pass |