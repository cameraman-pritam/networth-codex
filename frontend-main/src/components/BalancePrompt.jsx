import { useState } from "react";
import CurrencySelect from "./CurrencySelect";
import Icon from "./Icon";
import { useCurrency } from "../context/useCurrency";

export default function BalancePrompt({
  isFirst,
  monthLabel,
  initialUsd,
  daysLeft,
  vaultTotal,
  onSave,
  onSkip,
}) {
  const { currency, formatAmount } = useCurrency();
  const [val, setVal] = useState(() =>
    initialUsd !== null && initialUsd > 0
      ? (initialUsd * currency.rateFromUsd).toFixed(2)
      : "",
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const num = Number.parseFloat(val);
  const okNum = !Number.isNaN(num) && num >= 0;
  const usdAmt = okNum ? num / currency.rateFromUsd : 0;
  const pool = Math.max(0, usdAmt - (vaultTotal || 0));
  const daily = daysLeft > 0 ? pool / daysLeft : pool;

  async function onSubmit(e) {
    e.preventDefault();
    if (!okNum) {
      setErr("Enter a valid amount (0 or more).");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      await onSave(usdAmt);
    } catch (ex) {
      setErr(ex?.message || "Could not save balance.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bal-prompt-title"
    >
      <div className="w-full max-w-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-gutter-lg flex flex-col gap-gutter-md shadow-xl">
        <header className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-mono text-mono-sm bg-light-secondary-container dark:bg-mocha-mauve/15 text-light-on-secondary-container dark:text-mocha-mauve px-gutter-sm py-gutter-xs rounded-sm">
              {isFirst ? "First-time setup" : "Monthly check-in"}
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-mocha-sky">
              {monthLabel}
            </span>
          </div>
          <h2
            id="bal-prompt-title"
            className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface"
          >
            How much money do you have?
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isFirst
              ? "Add your current balance to calculate your safe daily pace and runway."
              : `It's a new month (${monthLabel}). Update your starting balance so your daily pace stays accurate.`}
          </p>
        </header>

        <form onSubmit={onSubmit} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              Currency
            </span>
            <CurrencySelect />
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              Current balance ({currency.symbol})
            </span>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              autoFocus
              value={val}
              onChange={(e) => setVal(e.target.value)}
              placeholder="15000.00"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-mono text-body-lg text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>

          {okNum ? (
            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-sm flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Est. daily pace ({daysLeft}d left)
              </span>
              <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-teal tabular-nums">
                {formatAmount(daily)}/day
              </span>
            </div>
          ) : null}

          {err ? (
            <p className="font-label text-label-sm text-light-error dark:text-dark-error">
              {err}
            </p>
          ) : null}

          <div className="flex items-center gap-gutter-sm pt-gutter-xs">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container cursor-pointer disabled:opacity-60"
            >
              <Icon name="check" />
              <span>{busy ? "Saving..." : "Save balance"}</span>
            </button>
            {onSkip ? (
              <button
                type="button"
                onClick={onSkip}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
              >
                Later
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
