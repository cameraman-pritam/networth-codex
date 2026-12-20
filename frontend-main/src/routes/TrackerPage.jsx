import { useRef, useState } from "react";
import { Link } from "react-router";
import Icon from "../components/Icon";
import { useCurrency } from "../context/useCurrency";
import { INITIAL_TRACKER_ENTRIES } from "../data/mockData";

const FILTERS = ["All", "Digital", "Cash", "Split", "Refund"];

export default function TrackerPage() {
  const { currency, formatAmount } = useCurrency();
  const [items, setItems] = useState(INITIAL_TRACKER_ENTRIES);
  const [filt, setFilt] = useState("All");
  const [merch, setMerch] = useState("");
  const [ch, setCh] = useState("Digital");
  const [amt, setAmt] = useState("");
  const [expMsg, setExpMsg] = useState(false);
  const panelRef = useRef(null);

  const list = filt === "All" ? items : items.filter((x) => x.channel === filt);

  function onAdd(e) {
    e.preventDefault();
    const num = Number.parseFloat(amt);
    if (!merch.trim() || Number.isNaN(num) || num <= 0) return;

    const credit = ch === "Refund";
    let cls = "bg-light-surface-container-low text-light-on-surface";
    if (ch === "Digital") cls = "bg-accent-food-bg text-accent-food";
    else if (ch === "Cash")
      cls = "bg-accent-stationery-bg text-accent-stationery";
    else if (ch === "Split") cls = "bg-accent-leisure-bg text-accent-leisure";
    else if (ch === "Refund") cls = "bg-success-bg text-success";

    const row = {
      id: `t-${Date.now()}`,
      title: merch.trim(),
      meta: `${ch} • Added just now`,
      channel: ch,
      tag: credit ? "Refund" : `${ch} • Logged`,
      tagClass: cls,
      amount: num / currency.rateFromUsd,
      isCredit: credit,
    };
    setItems((prev) => [row, ...prev]);
    setMerch("");
    setAmt("");
  }

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <div className="flex flex-wrap items-center gap-gutter-xs mb-gutter-xs">
            <span className="font-mono text-mono-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs rounded-sm">
              Ledger
            </span>
            <span className="font-mono text-mono-sm bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container px-gutter-sm py-gutter-xs rounded-sm">
              Minimal data
            </span>
          </div>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background">
            Expense Ledger
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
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
            className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-primary dark:border-dark-primary font-label text-label-lg cursor-pointer"
          >
            <Icon name="compare_arrows" />
            <span>Check trade-off</span>
          </button>
        </div>
      </section>

      {expMsg ? (
        <div className="rounded border border-light-primary dark:border-dark-primary bg-light-secondary-container dark:bg-dark-secondary-container px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-secondary-container dark:text-dark-on-secondary-container">
          CSV export styling is ready — file generation will be wired up next.
        </div>
      ) : null}

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md">
        <form
          onSubmit={onAdd}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-sm items-end"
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
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container cursor-pointer"
          >
            <Icon name="add" />
            <span>Add entry</span>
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
                  ? `All (${items.length})`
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
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${
                      row.isCredit
                        ? "text-success"
                        : "text-light-on-surface dark:text-dark-on-surface"
                    }`}
                  >
                    {formatAmount(row.amount, { showSign: row.isCredit })}
                  </span>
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

        <aside className="lg:col-span-4 bg-light-surface dark:bg-dark-surface border border-dashed border-light-outline dark:border-dark-outline rounded-md p-gutter-md flex flex-col gap-gutter-sm text-center items-center">
          <Icon
            name="upload_file"
            className="text-[28px] text-light-primary dark:text-dark-primary"
          />
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Import CSV or SMS notes
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Drop a statement or paste short notes. Handles, long numbers, and
            code tokens are stripped before parsing.
          </p>
          <span className="font-mono text-mono-sm bg-light-surface-container-low dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant dark:border-dark-outline-variant">
            On-device first
          </span>
        </aside>
      </section>

      <section
        ref={panelRef}
        className="bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary rounded-md p-gutter-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md"
      >
        <div>
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Quick trade-off check
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            A {formatAmount(12)} non-essential purchase today trims your runway
            by about 0.85 days and nudges Goa Winter Trip back by 2 days.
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
