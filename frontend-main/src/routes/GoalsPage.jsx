import { useState } from "react";
import Icon from "../components/Icon";
import { useCurrency } from "../context/useCurrency";
import { useLedger } from "../context/useLedger";
import { MICRO_EARN_IDEAS } from "../data/mockData";

export default function GoalsPage() {
  const { currency, formatAmount } = useCurrency();
  const { vaults, addVault, synced, syncErr } = useLedger();
  const [name, setName] = useState("");
  const [tgt, setTgt] = useState("120");
  const [wk, setWk] = useState("15");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function onCreate(e) {
    e.preventDefault();
    const t = Number.parseFloat(tgt);
    const w = Number.parseFloat(wk);
    if (!name.trim() || Number.isNaN(t) || t <= 0) return;

    setBusy(true);
    setErr("");
    try {
      await addVault({
        name,
        target: t / currency.rateFromUsd,
        weeklyAmount: Number.isNaN(w) ? 0 : w / currency.rateFromUsd,
      });
      setName("");
    } catch (ex) {
      setErr(ex?.message || "Could not create vault.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section>
        <div className="flex flex-wrap items-center gap-gutter-xs mb-gutter-xs">
          <span className="font-mono text-mono-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs rounded-sm">
            Vaults
          </span>
          <span className="font-mono text-mono-sm bg-light-secondary-container dark:bg-mocha-lavender/15 text-light-on-secondary-container dark:text-mocha-lavender px-gutter-sm py-gutter-xs rounded-sm">
            {synced ? "Cloud synced" : "Cooldown lock active"}
          </span>
        </div>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background">
          Savings Vaults
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Keep money for upcoming trips and plans safely separate from daily
          spending.
        </p>
      </section>

      {err || syncErr ? (
        <div className="rounded border border-light-error dark:border-dark-error bg-light-error-container dark:bg-dark-error-container px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-error-container dark:text-dark-on-error-container">
          {err || syncErr}
        </div>
      ) : null}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          {vaults.map((v) => {
            const pct = Math.min(
              100,
              Math.round((v.current / Math.max(1, v.target)) * 100),
            );
            return (
              <article
                key={v.id}
                className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm"
              >
                <header className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className={`w-9 h-9 rounded flex items-center justify-center shrink-0 ${v.iconBoxClass}`}
                    >
                      <Icon name={v.icon} />
                    </span>
                    <div>
                      <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {v.name}
                      </h2>
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {v.subtitle}
                        {v.weeklyAmount
                          ? ` (${formatAmount(v.weeklyAmount)}/wk)`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${v.amountClass}`}
                  >
                    {formatAmount(v.current, { decimals: 0 })} /{" "}
                    {formatAmount(v.target, { decimals: 0 })}
                  </span>
                </header>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full ${v.barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {v.footerLeft ? (
                  <footer className="flex items-center justify-between pt-gutter-xs gap-gutter-sm">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {v.footerLeft}
                    </span>
                    <span className="font-mono text-mono-sm text-warning dark:text-mocha-yellow tabular-nums">
                      {formatAmount(v.gapAmount)} left
                    </span>
                  </footer>
                ) : null}
              </article>
            );
          })}

          <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Ways to close the {formatAmount(55, { decimals: 0 })} gap
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              {MICRO_EARN_IDEAS.map((x) => (
                <div
                  key={x.id}
                  className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {x.label}
                  </span>
                  <span className="font-mono text-mono-sm text-success dark:text-mocha-green tabular-nums shrink-0">
                    {formatAmount(x.amount, { showSign: true, decimals: 0 })}
                  </span>
                </div>
              ))}
            </div>
          </article>
        </div>

        <article className="lg:col-span-5 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Create a new vault
          </h2>
          <form onSubmit={onCreate} className="flex flex-col gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Goal name
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Spring fest weekend"
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </label>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Target ({currency.symbol})
                </span>
                <input
                  type="number"
                  min="1"
                  value={tgt}
                  onChange={(e) => setTgt(e.target.value)}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Weekly ({currency.symbol})
                </span>
                <input
                  type="number"
                  min="0"
                  value={wk}
                  onChange={(e) => setWk(e.target.value)}
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container cursor-pointer disabled:opacity-60"
            >
              <Icon name="lock" />
              <span>{busy ? "Saving..." : "Create vault"}</span>
            </button>
          </form>
        </article>
      </section>
    </>
  );
}
