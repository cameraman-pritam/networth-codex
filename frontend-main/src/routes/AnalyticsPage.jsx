import { Link } from "react-router";
import Icon from "../components/Icon";
import { useCurrency } from "../context/useCurrency";
import { useLedger } from "../context/useLedger";
import { ANALYTICS_CARDS, EVAL_STRIP_ITEMS } from "../data/mockData";
import { CATEGORY_STYLE, entryCategory } from "../lib/categories";

const CH_STYLE = {
  Digital: {
    bar: "bg-accent-food dark:bg-mocha-peach",
    text: "text-accent-food dark:text-mocha-peach",
  },
  Split: {
    bar: "bg-accent-leisure dark:bg-mocha-mauve",
    text: "text-accent-leisure dark:text-mocha-mauve",
  },
  Cash: {
    bar: "bg-accent-stationery dark:bg-mocha-blue",
    text: "text-accent-stationery dark:text-mocha-blue",
  },
  Refund: {
    bar: "bg-success dark:bg-mocha-green",
    text: "text-success dark:text-mocha-green",
  },
};

export default function AnalyticsPage() {
  const { formatAmount } = useCurrency();
  const {
    entries,
    vaults,
    vaultTotal,
    balance,
    availBalance,
    spendablePool,
    netSpend,
    dailyPace,
    daysLeft,
    monthLabel,
    mask,
    wasmReady,
    openBalancePrompt,
    synced,
  } = useLedger();

  const debits = entries.filter((e) => !e.isCredit && (e.amount || 0) > 0);
  const credits = entries.filter((e) => e.isCredit && (e.amount || 0) > 0);
  const totalDebit = debits.reduce((s, e) => s + (e.amount || 0), 0);
  const totalCredit = credits.reduce((s, e) => s + (e.amount || 0), 0);
  const avgDebit = debits.length > 0 ? totalDebit / debits.length : 0;
  const topDebit = debits.reduce(
    (best, e) => ((e.amount || 0) > (best?.amount || 0) ? e : best),
    null,
  );

  const byCh = ["Digital", "Cash", "Split", "Refund"]
    .map((ch) => {
      const list = entries.filter((e) => e.channel === ch);
      const sum = list.reduce((s, e) => s + (e.amount || 0), 0);
      return { ch, count: list.length, sum };
    })
    .filter((x) => x.count > 0);
  const chTotal = byCh.reduce((s, x) => s + x.sum, 0);

  const byCat = ["Food", "Study", "Transit", "Essentials", "Leisure"]
    .map((cat) => {
      const list = debits.filter((e) => entryCategory(e) === cat);
      const sum = list.reduce((s, e) => s + (e.amount || 0), 0);
      return { cat, count: list.length, sum };
    })
    .filter((x) => x.count > 0);
  const leisureUsd = byCat.find((x) => x.cat === "Leisure")?.sum || 0;
  const goodsUsd = Math.max(0, totalDebit - leisureUsd);
  const goodsPct =
    totalDebit > 0 ? Math.round((goodsUsd / totalDebit) * 100) : 0;
  const leisurePct = totalDebit > 0 ? 100 - goodsPct : 0;

  const basePool =
    balance && balance > 0
      ? balance
      : Math.max(1, totalDebit + vaultTotal + (spendablePool || 0));
  const spendPct = Math.min(100, Math.round((totalDebit / basePool) * 100));
  const vaultPct = Math.min(
    100 - spendPct,
    Math.round((vaultTotal / basePool) * 100),
  );
  const freePct = Math.max(0, 100 - spendPct - vaultPct);

  const stripItems = synced
    ? [
        {
          id: "e1",
          label: "Cloud records",
          value: `${entries.length} entries • ${vaults.length} vaults`,
          valueClass: "text-success dark:text-mocha-green",
        },
        {
          id: "e2",
          label: "Local PII guard",
          value: mask ? "Active (on-device)" : "Paused",
          valueClass: "text-success dark:text-mocha-teal",
        },
        {
          id: "e3",
          label: "WASM engine",
          value: wasmReady ? "Ready (C++20)" : "Loading",
          valueClass: "text-light-on-surface dark:text-mocha-lavender",
        },
      ]
    : EVAL_STRIP_ITEMS;

  const cards = synced
    ? [
        {
          id: "a1",
          kicker: "RECORDED OUTFLOWS",
          kickerClass: "text-accent-food dark:text-mocha-peach",
          valueText: formatAmount(Math.max(0, netSpend)),
          desc:
            totalCredit > 0
              ? `${formatAmount(totalDebit)} spent minus ${formatAmount(totalCredit)} refunded.`
              : `Across ${debits.length} debit ${debits.length === 1 ? "entry" : "entries"} this month.`,
        },
        {
          id: "a2",
          kicker: "PROTECTED VAULTS",
          kickerClass: "text-accent-leisure dark:text-mocha-mauve",
          valueText: formatAmount(vaultTotal),
          desc: `${vaults.length} active ${vaults.length === 1 ? "vault" : "vaults"} ring-fenced from daily spend.`,
        },
        {
          id: "a3",
          kicker: "SAFE DAILY PACE",
          kickerClass: "text-accent-stationery dark:text-mocha-sky",
          valueText:
            dailyPace !== null ? `${formatAmount(dailyPace)}/d` : "Not set",
          desc:
            dailyPace !== null
              ? `${formatAmount(spendablePool || 0)} spendable across ${daysLeft} days left.`
              : "Set your monthly starting balance to compute your daily ceiling.",
        },
      ]
    : ANALYTICS_CARDS;

  const tips = [];
  if (synced && balance === null) {
    tips.push(
      "Set your starting balance for " +
        monthLabel +
        " to unlock daily pace and allocation insights.",
    );
  }
  if (synced && debits.length === 0) {
    tips.push(
      "Log your first expense in Ledger or ask Manny to start tracking channel trends.",
    );
  }
  if (topDebit) {
    tips.push(
      `Largest outflow so far: "${topDebit.title}" at ${formatAmount(topDebit.amount)} (${topDebit.channel}).`,
    );
  }
  if (synced && vaults.length === 0) {
    tips.push(
      "No vaults created yet—ring-fence upcoming trip or gear costs in Vaults so they stay untouched.",
    );
  } else if (vaults.length > 0) {
    const doneCount = vaults.filter((v) => v.complete).length;
    tips.push(
      `${doneCount} of ${vaults.length} ${vaults.length === 1 ? "vault" : "vaults"} funded to target.`,
    );
  }

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <div className="flex flex-wrap items-center gap-gutter-xs mb-gutter-xs">
            <span className="font-mono text-mono-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant dark:text-mocha-lavender px-gutter-sm py-gutter-xs rounded-sm">
              Insights
            </span>
            <span className="font-mono text-mono-sm bg-light-secondary-container dark:bg-mocha-teal/15 text-light-on-secondary-container dark:text-mocha-teal px-gutter-sm py-gutter-xs rounded-sm">
              {monthLabel}
            </span>
          </div>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background">
            Trends, Allocation &amp; Pacing
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            A clear breakdown of where your money is going and how much
            breathing room remains.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          {synced && balance === null ? (
            <button
              type="button"
              onClick={openBalancePrompt}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
            >
              <Icon name="account_balance_wallet" />
              <span>Set balance</span>
            </button>
          ) : null}
          <Link
            to="/tracker"
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
          >
            <Icon name="receipt_long" />
            <span>Open ledger</span>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
        {cards.map((c) => {
          const val = c.valueText
            ? c.valueText
            : `${formatAmount(c.amount, { showSign: c.showSign })}${c.suffix}`;
          return (
            <article
              key={c.id}
              className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs h-full"
            >
              <span className={`font-label text-label-sm ${c.kickerClass}`}>
                {c.kicker}
              </span>
              <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {val}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {c.desc}
              </p>
            </article>
          );
        })}
      </section>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Actual goods &amp; needs vs. Leisure
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Essential spending (Food, Study, Transit, Essentials) compared to
              discretionary Leisure.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md font-mono text-mono-sm tabular-nums shrink-0">
            <span className="text-light-primary dark:text-mocha-teal">
              Goods &amp; needs: {formatAmount(goodsUsd)} ({goodsPct}%)
            </span>
            <span className="text-accent-leisure dark:text-mocha-mauve">
              Leisure: {formatAmount(leisureUsd)} ({leisurePct}%)
            </span>
          </div>
        </header>

        {debits.length === 0 ? (
          <div className="py-gutter-md text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant border border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded">
            Log expenses to see your Goods vs. Leisure split.
          </div>
        ) : (
          <>
            <div className="w-full h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden flex">
              {goodsPct > 0 ? (
                <div
                  className="h-full bg-light-primary dark:bg-mocha-teal"
                  style={{ width: `${goodsPct}%` }}
                />
              ) : null}
              {leisurePct > 0 ? (
                <div
                  className="h-full bg-accent-leisure dark:bg-mocha-mauve"
                  style={{ width: `${leisurePct}%` }}
                />
              ) : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-sm">
              {byCat.map((row) => {
                const pct =
                  totalDebit > 0 ? Math.round((row.sum / totalDebit) * 100) : 0;
                const st = CATEGORY_STYLE[row.cat] || CATEGORY_STYLE.Essentials;
                return (
                  <div
                    key={row.cat}
                    className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-gutter-xs">
                      <span className={`font-label text-label-sm ${st.text}`}>
                        {row.cat} ({row.count})
                      </span>
                      <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {formatAmount(row.sum)}
                    </p>
                    <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                      <div
                        className={`h-full rounded-full ${st.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Breakdown by payment method
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Volume and share across Digital, Cash, Split, and Refunds.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-mocha-lavender tabular-nums">
              {entries.length} total
            </span>
          </header>

          {byCh.length === 0 ? (
            <div className="py-gutter-lg text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant border border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded">
              No entries recorded yet.
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {byCh.map((row) => {
                const pct =
                  chTotal > 0 ? Math.round((row.sum / chTotal) * 100) : 0;
                const st = CH_STYLE[row.ch] || CH_STYLE.Digital;
                return (
                  <div key={row.ch} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className={`font-label text-label-sm ${st.text}`}>
                        {row.ch} ({row.count})
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {formatAmount(row.sum)} &bull; {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                      <div
                        className={`h-full rounded-full ${st.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Pool allocation &amp; averages
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              How your funds divide between spending, locked vaults, and free
              runway.
            </p>

            <div className="w-full h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden flex">
              {spendPct > 0 ? (
                <div
                  className="h-full bg-accent-food dark:bg-mocha-peach"
                  style={{ width: `${spendPct}%` }}
                  title={`Spent ${spendPct}%`}
                />
              ) : null}
              {vaultPct > 0 ? (
                <div
                  className="h-full bg-accent-leisure dark:bg-mocha-mauve"
                  style={{ width: `${vaultPct}%` }}
                  title={`Vaults ${vaultPct}%`}
                />
              ) : null}
              {freePct > 0 ? (
                <div
                  className="h-full bg-light-primary dark:bg-mocha-teal"
                  style={{ width: `${freePct}%` }}
                  title={`Free runway ${freePct}%`}
                />
              ) : null}
            </div>

            <div className="flex flex-wrap gap-gutter-md font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent-food dark:bg-mocha-peach inline-block" />
                Spent ({spendPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent-leisure dark:bg-mocha-mauve inline-block" />
                Vaults ({vaultPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-light-primary dark:bg-mocha-teal inline-block" />
                Spendable ({freePct}%)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Avg expense
              </span>
              <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {formatAmount(avgDebit)}
              </p>
            </div>
            <div>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Available now
              </span>
              <p className="font-mono text-mono-sm text-light-primary dark:text-mocha-teal tabular-nums">
                {availBalance !== null
                  ? formatAmount(availBalance)
                  : synced
                    ? "Not set"
                    : formatAmount(420)}
              </p>
            </div>
          </div>
        </article>
      </section>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
        <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-xs">
          <Icon
            name="lightbulb"
            className="text-[18px] text-light-primary dark:text-mocha-yellow"
          />
          <span>Quick takeaways</span>
        </h2>
        <ul className="flex flex-col gap-1.5">
          {tips.map((t) => (
            <li
              key={t}
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-start gap-gutter-xs"
            >
              <span className="text-light-primary dark:text-mocha-teal">
                &bull;
              </span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        {stripItems.map((x) => (
          <div key={x.id}>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {x.label}
            </span>
            <p
              className={`font-mono text-mono-sm tabular-nums ${x.valueClass}`}
            >
              {x.value}
            </p>
          </div>
        ))}
      </section>
    </>
  );
}
