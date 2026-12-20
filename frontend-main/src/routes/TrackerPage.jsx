import { useRef, useState } from "react";
import { Link } from "react-router";
import Icon from "../components/Icon";
import { useCurrency } from "../context/useCurrency";
import { useLedger } from "../context/useLedger";
import { downloadEntriesCsv } from "../lib/csvExport";
import { proposeFromNote } from "../lib/firebase";
import { getWasmEngine } from "../lib/wasmEngine";

const FILTERS = ["All", "Digital", "Cash", "Split", "Refund"];

export default function TrackerPage() {
  const { currency, formatAmount } = useCurrency();
  const {
    entries,
    vaults,
    dailyPace,
    addEntry,
    deleteEntry,
    synced,
    wasmReady,
    syncErr,
  } = useLedger();
  const [filt, setFilt] = useState("All");
  const [merch, setMerch] = useState("");
  const [ch, setCh] = useState("Digital");
  const [cat, setCat] = useState("Auto");
  const [amt, setAmt] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [parsing, setParsing] = useState(false);
  const [noteMsg, setNoteMsg] = useState("");
  const [expMsg, setExpMsg] = useState(false);
  const [err, setErr] = useState("");
  const panelRef = useRef(null);

  const list =
    filt === "All" ? entries : entries.filter((x) => x.channel === filt);

  async function onParseNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    setParsing(true);
    setNoteMsg("");
    setErr("");
    try {
      let clean = note.trim();
      try {
        const eng = await getWasmEngine();
        const san = eng.sanitizeNote(clean);
        if (san.clean_text) clean = san.clean_text;
      } catch {}
      const res = await proposeFromNote(clean);
      setMerch(res.merchant_hint || clean);
      if (
        ["Food", "Leisure", "Study", "Transit", "Essentials"].includes(
          res.suggested_category,
        )
      ) {
        setCat(res.suggested_category);
      }
      if (res.intent === "log_refund") setCh("Refund");
      else if (res.intent === "flag_split") setCh("Split");
      else setCh("Digital");
      if (typeof res.amount_paise === "number" && res.amount_paise > 0) {
        const inr = res.amount_paise / 100;
        const disp = (inr / 84) * currency.rateFromUsd;
        setAmt(disp.toFixed(2));
      }
      setNoteMsg("Draft filled above — review and click Add entry.");
    } catch (ex) {
      setErr(ex?.message || "Could not parse note.");
    } finally {
      setParsing(false);
    }
  }

  async function onAdd(e) {
    e.preventDefault();
    const num = Number.parseFloat(amt);
    if (!merch.trim() || Number.isNaN(num) || num <= 0) return;

    setBusy(true);
    setErr("");
    try {
      await addEntry({
        title: merch,
        channel: ch,
        category: cat,
        amount: num / currency.rateFromUsd,
      });
      setMerch("");
      setCat("Auto");
      setAmt("");
    } catch (ex) {
      setErr(ex?.message || "Could not save entry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <div className="flex flex-wrap items-center gap-gutter-xs mb-gutter-xs">
            <span className="font-mono text-mono-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs rounded-sm">
              Ledger
            </span>
            <span className="font-mono text-mono-sm bg-light-secondary-container dark:bg-mocha-lavender/15 text-light-on-secondary-container dark:text-mocha-lavender px-gutter-sm py-gutter-xs rounded-sm">
              {synced ? "Cloud synced" : "Sample preview"}
            </span>
            {wasmReady ? (
              <span className="font-mono text-mono-sm bg-success-bg text-success dark:bg-mocha-teal/15 dark:text-mocha-teal px-gutter-sm py-gutter-xs rounded-sm">
                WASM ready
              </span>
            ) : null}
          </div>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background">
            Expense Ledger
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              downloadEntriesCsv(list, currency);
              setExpMsg(true);
              setTimeout(() => setExpMsg(false), 2400);
            }}
            className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low cursor-pointer"
          >
            <Icon name="download" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              panelRef.current?.scrollIntoView({ behavior: "smooth" })
            }
            className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-primary dark:border-mocha-mauve font-label text-label-lg cursor-pointer"
          >
            <Icon name="compare_arrows" />
            <span>Check trade-off</span>
          </button>
        </div>
      </section>

      {expMsg ? (
        <div className="rounded border border-light-primary dark:border-dark-primary bg-light-secondary-container dark:bg-dark-secondary-container px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-secondary-container dark:text-dark-on-secondary-container">
          Exported {list.length} {list.length === 1 ? "entry" : "entries"} to
          CSV.
        </div>
      ) : null}

      {err || syncErr ? (
        <div className="rounded border border-light-error dark:border-dark-error bg-light-error-container dark:bg-dark-error-container px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-error-container dark:text-dark-on-error-container">
          {err || syncErr}
        </div>
      ) : null}

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md">
        <form
          onSubmit={onAdd}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-gutter-sm items-end"
        >
          <label className="flex flex-col gap-gutter-xs lg:col-span-2">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              Merchant or note
            </span>
            <input
              type="text"
              required
              value={merch}
              onChange={(e) => setMerch(e.target.value)}
              placeholder="e.g., Campus coffee split"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              Category
            </span>
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            >
              <option value="Auto">Auto</option>
              <option value="Food">Food</option>
              <option value="Study">Study</option>
              <option value="Transit">Transit</option>
              <option value="Essentials">Essentials</option>
              <option value="Leisure">Leisure</option>
            </select>
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              Method
            </span>
            <select
              value={ch}
              onChange={(e) => setCh(e.target.value)}
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            >
              <option value="Digital">Digital</option>
              <option value="Cash">Cash</option>
              <option value="Split">Split</option>
              <option value="Refund">Refund</option>
            </select>
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              Amount ({currency.symbol})
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amt}
              onChange={(e) => setAmt(e.target.value)}
              placeholder="250.00"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container cursor-pointer disabled:opacity-60"
          >
            <Icon name="add" />
            <span>{busy ? "Saving..." : "Add entry"}</span>
          </button>
        </form>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-8 flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {FILTERS.map((f) => {
              const on = filt === f;
              const lbl =
                f === "All"
                  ? `All (${entries.length})`
                  : f === "Split"
                    ? "Splits"
                    : f === "Refund"
                      ? "Refunds"
                      : f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilt(f)}
                  className={
                    on
                      ? "px-gutter-sm py-gutter-xs rounded-sm border border-light-primary dark:border-dark-primary bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm cursor-pointer"
                      : "px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-sm cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                  }
                >
                  {lbl}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {list.map((row) => (
              <article
                key={row.id}
                className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span
                    className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm ${row.tagClass}`}
                  >
                    {row.tag}
                  </span>
                  <div className="flex items-center gap-gutter-xs">
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        row.isCredit
                          ? "text-success dark:text-mocha-green"
                          : "text-light-on-surface dark:text-dark-on-surface"
                      }`}
                    >
                      {formatAmount(row.amount, { showSign: row.isCredit })}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete ${row.title}`}
                      onClick={() => deleteEntry(row.id)}
                      className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error cursor-pointer"
                    >
                      <Icon name="close" className="text-[16px]" />
                    </button>
                  </div>
                </div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {row.title}
                </h2>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {row.meta}
                </p>
              </article>
            ))}
          </div>
        </div>

        <aside className="lg:col-span-4 bg-light-surface dark:bg-dark-surface border border-dashed border-light-outline dark:border-dark-outline rounded-md p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <Icon
                name="upload_file"
                className="text-[22px] text-light-primary dark:text-mocha-mauve"
              />
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Quick note parser
              </h2>
            </div>
            <span className="font-mono text-[11px] bg-light-surface-container-low dark:bg-mocha-sky/15 px-gutter-xs py-0.5 rounded-sm border border-light-outline-variant dark:border-mocha-sky/30 dark:text-mocha-sky">
              On-device first
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Paste an SMS or short note. Handles, long numbers, and codes are
            stripped in WASM before AI parsing.
          </p>
          <form onSubmit={onParseNote} className="flex flex-col gap-gutter-xs">
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Paid Rs 180 at Campus Chai ref 9876543210"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm py-gutter-xs font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
            <button
              type="submit"
              disabled={parsing || !note.trim()}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-primary dark:border-mocha-mauve bg-light-secondary-container dark:bg-mocha-mauve/15 text-light-on-secondary-container dark:text-mocha-mauve font-label text-label-sm cursor-pointer disabled:opacity-50"
            >
              <Icon name="auto_awesome" className="text-[16px]" />
              <span>{parsing ? "Parsing..." : "Parse into form"}</span>
            </button>
          </form>
          {noteMsg ? (
            <p className="font-label text-label-sm text-light-primary dark:text-mocha-teal">
              {noteMsg}
            </p>
          ) : null}
        </aside>
      </section>

      <section
        ref={panelRef}
        className="bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-mocha-mauve rounded-md p-gutter-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md"
      >
        <div>
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Quick trade-off check
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {synced
              ? dailyPace && dailyPace > 0
                ? `A ${formatAmount(12)} non-essential purchase today uses about ${(12 / dailyPace).toFixed(2)} days of your daily pace${vaults[0] ? ` and could fund ${vaults[0].name}` : ""}.`
                : "Set your starting balance on Overview to see how purchases affect your daily pace."
              : `A ${formatAmount(12)} non-essential purchase today trims your runway by about 0.85 days and nudges Goa Winter Trip back by 2 days.`}
          </p>
        </div>
        <Link
          to="/goals"
          className="shrink-0 inline-flex items-center px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:bg-light-primary-container"
        >
          Move {formatAmount(12, { decimals: 0 })} to vault
        </Link>
      </section>
    </>
  );
}
