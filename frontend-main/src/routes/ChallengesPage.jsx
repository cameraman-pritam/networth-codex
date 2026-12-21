import { useState } from "react";
import { Link } from "react-router";
import Icon from "../components/Icon";
import { useCurrency } from "../context/useCurrency";
import { useLedger } from "../context/useLedger";
import { OPT_DOWN_SCRIPTS } from "../data/mockData";
import { entryCategory } from "../lib/categories";

const SUB_RE =
  /(sub|spotify|netflix|prime|youtube|cloud|bundle|plan|membership|wifi|pass)/i;

export default function ChallengesPage() {
  const { currency, formatAmount } = useCurrency();
  const { entries, vaults, dailyPace, daysLeft, depositVault } = useLedger();

  const [copied, setCopied] = useState(null);
  const [candAmt, setCandAmt] = useState("");
  const [candNote, setCandNote] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  const debits = entries.filter((e) => !e.isCredit && (e.amount || 0) > 0);
  const totalDebit = debits.reduce((s, e) => s + (e.amount || 0), 0);
  const leisureRows = debits.filter((e) => entryCategory(e) === "Leisure");
  const leisureSpend = leisureRows.reduce((s, e) => s + (e.amount || 0), 0);
  const leisurePct =
    totalDebit > 0 ? Math.round((leisureSpend / totalDebit) * 100) : 0;

  const splitRows = debits.filter((e) => e.channel === "Split");
  const splitSpend = splitRows.reduce((s, e) => s + (e.amount || 0), 0);
  const splitCap = dailyPace && dailyPace > 0 ? dailyPace * 2 : 15;
  const splitPct = Math.min(100, Math.round((splitSpend / splitCap) * 100));
  const splitOver = splitSpend > splitCap;

  const subRows = debits.filter((e) => SUB_RE.test(e.title || ""));
  const subSpend = subRows.reduce((s, e) => s + (e.amount || 0), 0);

  const topDebit = debits.reduce(
    (best, e) => ((e.amount || 0) > (best?.amount || 0) ? e : best),
    null,
  );
  const topVault = vaults.find((v) => !v.complete) || vaults[0] || null;
  const targetName = topVault?.name || "your top vault";

  const scripts = OPT_DOWN_SCRIPTS.map((s) =>
    s.id === "s1"
      ? {
          ...s,
          quote: `"Keeping things light this month for ${targetName}—happy to grab chai near campus instead."`,
        }
      : s,
  );

  const parsedCand = Number.parseFloat(candAmt);
  const candUsd =
    !Number.isNaN(parsedCand) && parsedCand > 0
      ? parsedCand / currency.rateFromUsd
      : 0;
  const paceRatio =
    candUsd > 0 && dailyPace && dailyPace > 0 ? candUsd / dailyPace : 0;
  let verdict = null;
  if (candUsd > 0) {
    if (!dailyPace || dailyPace <= 0) {
      verdict = {
        label: "SET BALANCE",
        cls: "bg-light-surface-container text-light-on-surface dark:bg-mocha-lavender/15 dark:text-mocha-lavender",
        msg: "Set your monthly balance on Overview to evaluate this purchase against your daily pace.",
      };
    } else if (paceRatio <= 0.6) {
      verdict = {
        label: "ALLOW",
        cls: "bg-success-bg text-success dark:bg-mocha-green/15 dark:text-mocha-green",
        msg: `Uses ${(paceRatio * 100).toFixed(0)}% of today's ${formatAmount(dailyPace)} safe pace — comfortable.`,
      };
    } else if (paceRatio <= 1.2) {
      verdict = {
        label: "WARN",
        cls: "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach",
        msg: `Uses ${(paceRatio * 100).toFixed(0)}% of today's pace (${paceRatio.toFixed(1)} days). Consider sleeping on it.`,
      };
    } else {
      verdict = {
        label: "HOLD",
        cls: "bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container",
        msg: `Equals ${paceRatio.toFixed(1)} days of your daily ceiling across ${daysLeft} days left.`,
      };
    }
  }

  async function onCopy(item) {
    try {
      await navigator.clipboard.writeText(item.quote);
      setCopied(item.id);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  }

  async function onRedirect(usd) {
    if (!topVault || !(usd > 0)) return;
    await depositVault(topVault.id, usd);
    setSavedMsg(`Added ${formatAmount(usd)} to ${topVault.name}.`);
    setTimeout(() => setSavedMsg(""), 2500);
  }

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <span className="font-mono text-mono-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant dark:text-mocha-lavender px-gutter-sm py-gutter-xs rounded-sm inline-block mb-gutter-xs">
            Guardrails
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background">
            Live Spending Guardrails
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Rules computed directly from your {debits.length} recorded{" "}
            {debits.length === 1 ? "expense" : "expenses"} and daily pace.
          </p>
        </div>
        <Link
          to="/tracker"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low self-start sm:self-auto"
        >
          <Icon name="receipt_long" />
          <span>Review ledger</span>
        </Link>
      </section>

      {savedMsg ? (
        <div className="rounded border border-light-primary dark:border-mocha-green bg-light-secondary-container dark:bg-mocha-green/15 px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-secondary-container dark:text-mocha-green">
          {savedMsg}
        </div>
      ) : null}

      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span
                className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm ${
                  leisurePct > 30
                    ? "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach"
                    : "bg-success-bg text-success dark:bg-mocha-green/15 dark:text-mocha-green"
                }`}
              >
                LEISURE SHARE: {leisurePct}%
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {leisureRows.length}{" "}
                {leisureRows.length === 1 ? "entry" : "entries"}
              </span>
            </div>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Discretionary spend: {formatAmount(leisureSpend)}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {leisurePct > 30
                ? `Leisure is ${leisurePct}% of your outflows (above 30% guardrail). Redirecting ${formatAmount(leisureSpend / 2)} helps ${targetName}.`
                : debits.length === 0
                  ? "Log expenses in your ledger to monitor leisure vs. essential spending."
                  : `Healthy balance — leisure stays at ${leisurePct}% of total outflows.`}
            </p>
          </div>
          <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div
              className="h-full bg-light-primary dark:bg-gradient-to-r dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-pink rounded-full"
              style={{ width: `${Math.min(100, leisurePct)}%` }}
            />
          </div>
        </article>

        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span
                className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm ${
                  splitOver
                    ? "bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container"
                    : "bg-light-secondary-container text-light-on-secondary-container dark:bg-mocha-teal/15 dark:text-mocha-teal"
                }`}
              >
                GROUP SPLITS: {splitOver ? "OVER CAP" : "WITHIN CAP"}
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Cap {formatAmount(splitCap, { decimals: 0 })}
              </span>
            </div>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Split outings: {formatAmount(splitSpend)}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {splitRows.length > 0
                ? `${splitRows.length} group ${splitRows.length === 1 ? "split" : "splits"} recorded (${splitPct}% of your ${formatAmount(splitCap, { decimals: 0 })} split cap).`
                : "No group splits recorded yet — FOMO drift is at 0%."}
            </p>
          </div>
          <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div
              className="h-full bg-accent-food dark:bg-mocha-peach rounded-full"
              style={{ width: `${splitPct}%` }}
            />
          </div>
        </article>

        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-accent-food bg-accent-food-bg dark:bg-mocha-peach/15 dark:text-mocha-peach px-gutter-sm py-gutter-xs rounded-sm self-start">
              TOP OUTFLOW WATCH
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {topDebit
                ? `${topDebit.title} (${formatAmount(topDebit.amount)})`
                : "No outflows yet"}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {topDebit && dailyPace && dailyPace > 0
                ? `Equals ${(topDebit.amount / dailyPace).toFixed(1)} days of your ${formatAmount(dailyPace)}/day pace.`
                : "Your largest single expense will appear here once logged."}
            </p>
          </div>
          {topDebit && topVault ? (
            <button
              type="button"
              onClick={() => onRedirect(topDebit.amount)}
              className="self-start inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded border border-light-primary dark:border-mocha-mauve text-light-primary dark:text-mocha-mauve font-label text-label-sm cursor-pointer hover:bg-light-secondary-container/50 dark:hover:bg-mocha-mauve/10"
            >
              <Icon name="lock" className="text-[15px]" />
              <span>
                Match {formatAmount(topDebit.amount)} to {topVault.name}
              </span>
            </button>
          ) : null}
        </article>

        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-accent-stationery bg-accent-stationery-bg dark:bg-mocha-sky/15 dark:text-mocha-sky px-gutter-sm py-gutter-xs rounded-sm self-start">
              SUBSCRIPTION RADAR
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {subSpend > 0
                ? `${formatAmount(subSpend)}/mo recurring`
                : "No recurring drains spotted"}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {subRows.length > 0
                ? `Detected ${subRows.length} subscription-like ${subRows.length === 1 ? "entry" : "entries"} (~${formatAmount(subSpend * 12, { decimals: 0 })}/yr).`
                : "Entries matching streaming, cloud, or membership keywords are flagged here automatically."}
            </p>
          </div>
          {subRows.length > 0 ? (
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-mocha-lavender truncate">
              Flagged: {subRows.map((r) => r.title).join(", ")}
            </span>
          ) : null}
        </article>
      </section>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-primary/40 dark:border-mocha-mauve/40 rounded-md p-gutter-md flex flex-col gap-gutter-md">
        <div>
          <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-teal">
            INTENT FIREWALL CHECK
          </span>
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Should I make this purchase right now?
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
          <input
            type="text"
            value={candNote}
            onChange={(e) => setCandNote(e.target.value)}
            placeholder="What are you buying? (e.g., Headphones)"
            className="sm:col-span-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
          />
          <input
            type="number"
            min="0"
            step="0.01"
            value={candAmt}
            onChange={(e) => setCandAmt(e.target.value)}
            placeholder={`Amount (${currency.symbol})`}
            className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
          />
        </div>
        {verdict ? (
          <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className={`font-mono text-mono-sm px-gutter-sm py-0.5 rounded-sm shrink-0 ${verdict.cls}`}
              >
                {verdict.label}
              </span>
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                {candNote ? `${candNote}: ` : ""}
                {verdict.msg}
              </span>
            </div>
            {topVault ? (
              <button
                type="button"
                onClick={() => onRedirect(candUsd)}
                className="shrink-0 font-mono text-mono-sm text-light-primary dark:text-mocha-mauve hover:underline cursor-pointer"
              >
                Save to {topVault.name} instead &rarr;
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          Easy ways to say no
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {scripts.map((s) => {
            const flag = copied === s.id;
            return (
              <div
                key={s.id}
                className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-gutter-xs justify-between"
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <span className="font-label text-label-sm text-light-primary dark:text-mocha-lavender">
                    {s.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onCopy(s)}
                    className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer shrink-0"
                  >
                    <Icon
                      name={flag ? "check" : "content_copy"}
                      className="text-[15px]"
                    />
                    <span>{flag ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {s.quote}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
