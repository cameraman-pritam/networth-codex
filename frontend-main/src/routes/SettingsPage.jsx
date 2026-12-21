import { useState } from "react";
import CurrencySelect from "../components/CurrencySelect";
import Icon from "../components/Icon";
import { useCurrency } from "../context/useCurrency";
import { useLedger } from "../context/useLedger";
import { CSV_EXPORT_COLUMNS } from "../data/mockData";
import { downloadEntriesCsv } from "../lib/csvExport";

export default function SettingsPage() {
  const { currency, formatAmount } = useCurrency();
  const {
    entries,
    mask,
    mock,
    balance,
    monthLabel,
    openBalancePrompt,
    resetDemo,
    synced,
    updatePrefs,
  } = useLedger();
  const [range, setRange] = useState("30d");
  const [msg, setMsg] = useState("");

  return (
    <>
      <section>
        <div className="flex flex-wrap items-center gap-gutter-xs mb-gutter-xs">
          <span className="font-mono text-mono-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs rounded-sm">
            Settings
          </span>
          <span className="font-mono text-mono-sm bg-light-secondary-container dark:bg-mocha-lavender/15 text-light-on-secondary-container dark:text-mocha-lavender px-gutter-sm py-gutter-xs rounded-sm">
            {synced ? "Saved to Firestore" : "Local preview"}
          </span>
        </div>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background">
          Preferences &amp; Data
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Manage display currency, privacy defaults, and ledger exports.
        </p>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Currency &amp; privacy
          </h2>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              Display currency
            </span>
            <CurrencySelect />
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Updates amounts across your overview, ledger, vaults, and
              insights.
            </p>
          </div>

          <div className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-sm">
            <div>
              <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Starting balance ({monthLabel})
              </p>
              <p className="font-mono text-mono-sm text-light-primary dark:text-mocha-teal tabular-nums">
                {balance !== null ? formatAmount(balance) : "Not set yet"}
              </p>
            </div>
            <button
              type="button"
              onClick={openBalancePrompt}
              className="px-gutter-sm py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-sm cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high shrink-0"
            >
              {balance !== null ? "Edit" : "Set"}
            </button>
          </div>

          <label className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-sm cursor-pointer">
            <div>
              <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Strip handles, numbers &amp; codes
              </p>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Drops contact handles, 8+ digit runs, and code tokens before
                optional parsing
              </p>
            </div>
            <input
              type="checkbox"
              checked={mask}
              onChange={(e) => updatePrefs({ mask: e.target.checked })}
              className="h-5 w-5 rounded border-light-outline-variant accent-light-primary dark:accent-dark-primary cursor-pointer"
            />
          </label>

          {!synced ? (
            <label className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-sm cursor-pointer">
              <div>
                <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Use sample dataset
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Preview the workspace before signing in
                </p>
              </div>
              <input
                type="checkbox"
                checked={mock}
                onChange={(e) => updatePrefs({ mock: e.target.checked })}
                className="h-5 w-5 rounded border-light-outline-variant accent-light-primary dark:accent-dark-primary cursor-pointer"
              />
            </label>
          ) : null}
        </article>

        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Export data (CSV)
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Take your ledger anywhere in a clean spreadsheet-ready format.
              </p>
            </div>
            <span className="font-mono text-mono-sm bg-light-secondary-container dark:bg-mocha-sky/15 text-light-on-secondary-container dark:text-mocha-sky px-gutter-sm py-gutter-xs rounded-sm shrink-0">
              .CSV
            </span>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              Date range
            </span>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="w-full h-10 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            >
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="semester">Current semester</option>
              <option value="all">All recorded entries</option>
            </select>
          </label>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Included columns
            </span>
            <div className="flex flex-wrap gap-gutter-xs">
              {CSV_EXPORT_COLUMNS.map((col) => (
                <span
                  key={col}
                  className="font-mono text-[11px] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  {col}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => {
                downloadEntriesCsv(entries, currency);
                setMsg(
                  `Exported ${entries.length} ${entries.length === 1 ? "entry" : "entries"} (${range}, ${currency.code}).`,
                );
              }}
              className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container cursor-pointer"
            >
              <Icon name="download" />
              <span>Export CSV</span>
            </button>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Format: UTF-8 &bull; {currency.code}
            </span>
          </div>
        </article>

        <article className="lg:col-span-2 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Reset &amp; local storage
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Restore default preview values or clear saved theme and currency
              preferences.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            {!synced ? (
              <button
                type="button"
                onClick={() => {
                  resetDemo();
                  setMsg("Demo workspace reset to initial sample state.");
                }}
                className="px-gutter-md py-gutter-sm rounded bg-light-secondary-container dark:bg-mocha-mauve/15 text-light-on-secondary-container dark:text-mocha-mauve font-label text-label-lg cursor-pointer"
              >
                Reset demo data
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                updatePrefs({ mask: true, mock: true });
                setMsg("Preferences restored.");
              }}
              className="px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
            >
              Reset preferences
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem("networth-theme");
                  localStorage.removeItem("networth-currency");
                } catch {}
                setMsg("Local preferences cleared.");
              }}
              className="px-gutter-md py-gutter-sm rounded bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-label text-label-lg cursor-pointer"
            >
              Clear local cache
            </button>
          </div>
        </article>
      </section>

      {msg ? (
        <p className="font-mono text-mono-sm text-light-primary dark:text-mocha-teal bg-light-secondary-container dark:bg-mocha-teal/15 rounded px-gutter-md py-gutter-sm">
          {msg}
        </p>
      ) : null}
    </>
  );
}
