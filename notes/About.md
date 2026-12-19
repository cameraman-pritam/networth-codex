# NetWorth — Student Budget Coach (Basic Overview)

> **Subtitle:** *No-Ask Runway & Trip Vaults*
> **Who it's for:** College students who want to fund trips, fests, outings, and hobbies without asking parents for extra money.

---

## What It Does (In Simple Terms)

**NetWorth** is a student budget coach that helps you **before** you overspend, tracks how many days you can live independently on your own cash, locks savings away for trips/events, and learns your personal spending habits over time.

Instead of letting an AI guess your math, **plain code handles all money, limits, and balances**, while **AI only handles messy text** (like reading slangy UPI/SMS messages) and writing helpful suggestions.

---

## Core Features

### 1. Ledger & Balance Tracker (`/tracker`)

* Tracks **UPI, cash, card, split bills, and refunds** cleanly.
* Lets you paste quick SMS/receipt text or import CSV files.
* Keeps linked refunds separate from actual income so your stats stay accurate.
* Shows exact **liquid spendable cash** (total cash minus money locked in savings vaults).

### 2. Pre-Spend Friction Lock — *Intent Firewall*

* Intercepts non-essential ("Want") spending **before** it goes through if you're over your daily pace, ordering late at night, or spending too rapidly.
* Gives you a quick reality check with options to **Snooze**, **Redirect to a Vault**, or **Proceed**.
* Shows the cost in ways students actually feel:
* **Goal impact:** e.g., *"7.9% of your Goa Trip gap"*
* **Effort-Price:** e.g., *"1.3 hours of tutoring"*



### 3. Parent-Independence Runway & Micro-Earn Bridge (`/goals`)

* Shows a live **"No-Ask" Runway** timer (how many days your cash lasts based on daily burn rate and scheduled vault transfers).
* If you're short of your target days, the **Micro-Earn Bridge** translates the gap into practical campus income (tutoring hours, gigs, or reselling).

### 4. Trip & Event Sinking-Fund Vaults (`/goals`)

* Ring-fenced savings vaults for trips, fests, or gear.
* Automatically calculates the weekly amount needed to hit your deadline.
* **Anti-Raid Lock:** Adds a cooldown timer, term raid limit, and optional **Vault Witness** (accountability buddy) to stop impulse withdrawals.

### 5. Exam & Timetable-Aware Cashflow (`/analytics`)

* Adjusts expected spending during **exam weeks, labs, fests, or trips** so late-night study coffee doesn't look like a bad spending spike.

### 6. Social FOMO & Split Guardrail (`/challenges`)

* Spots when you're quietly overpaying or over-subsidizing group hangouts on weekends.
* Offers polite, low-pressure **opt-down scripts** so you can say no without sounding broke.

### 7. Zombie Subscription Radar (`/analytics`)

* Flags recurring micro-charges you haven't used in 30+ days, catches silent price hikes, and shows what they cost over a full year.

### 8. Learns & Grows With You (Zero-LLM Self-Calibration)

* **Regret-Replay Check:** 14 days after a non-essential purchase, asks a quick *"Worth it? / Regret?"* and remembers your personal regret rate by merchant and time of day.
* **Adaptive Alerts:** Loosens alerts you repeatedly override as *"Worth it"* and tightens the ones you later mark *"Regret"*.
* **Smart Framing:** Learns which warning motivates *you* most (hours of effort, trip delay, past regret, or runway days).
* **Semester Shift Detection:** Notices when your baseline changes permanently (new stipend, new hostel) and recalibrates.

### 9. Privacy & Trust Controls (`/analytics`, `/settings`)

* **Pre-Call PII Scrubber:** Masks phone numbers, emails, UPI IDs, and card numbers *before* any text reaches an AI model.
* **Honest Labels & Inspect Math:** Marks data clearly as `LIVE`, `CSV`, or `MOCKED`, with a clickable **Inspect Math** toggle showing the exact formula and inputs behind any number.

---

## App Pages (MVP Focus Marked)

* **`/tracker` *(Core Demo)*** — Quick SMS/UPI paste, PII scrubber preview, ledger, Intent Firewall modal.
* **`/goals` *(Core Demo)*** — Trip Vaults, anti-raid locks, Micro-Earn Bridge, runway pill.
* **`/analytics` *(Core Demo)*** — Eval & redaction status, zombie subscriptions, exam-adjusted spending, regret view.
* **`/`** — Landing page.
* **`/auth`** — College email/OTP, allowance setup, demo-data button.
* **`/dashboard`** — KPI overview and AI coach drawer.
* **`/challenges`** — Savings streaks and weekend FOMO guardrails.
* **`/settings`** — Scrubber rules, live/mocked toggles, CSV/JSON export.

---

## Design Style

* Default **Dark Mode** (with Light toggle), high contrast (WCAG AA), aligned `tabular-nums` for money.
* Sticky top bar with the **NetWorth** brand and live **Runway Pill**.