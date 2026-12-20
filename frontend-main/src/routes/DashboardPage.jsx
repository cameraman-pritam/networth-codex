import { Link } from "react-router";
import OutflowsDonut from "../components/charts/OutflowsDonut";
import RunwayBurnChart from "../components/charts/RunwayBurnChart";
import Icon from "../components/Icon";
import { useAuth } from "../context/useAuth";
import { useCurrency } from "../context/useCurrency";
import { useLedger } from "../context/useLedger";
import {
  DASHBOARD_FIELD_SPEND,
  DASHBOARD_KPIS,
  DASHBOARD_RECENT_ENTRIES,
  STUDENT_PROFILE,
} from "../data/mockData";

export default function DashboardPage() {
  const { user } = useAuth();
  const { formatAmount } = useCurrency();
  const {
    entries,
    vaultTotal,
    balance,
    monthLabel,
    daysLeft,
    netSpend,
    availBalance,
    dailyPace,
    openBalancePrompt,
    synced,
  } = useLedger();

  const greetName = user?.displayName
    ? user.displayName.split(/\s+/)[0]
    : STUDENT_PROFILE.firstName;
  const recentRows = synced
    ? entries.slice(0, 5).map((r) => ({
        id: r.id,
        item: r.title,
        field: r.tag,
        badgeClass: r.tagClass,
        date: r.meta,
        amount: r.amount,
        isCredit: r.isCredit,
      }))
    : DASHBOARD_RECENT_ENTRIES;

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <div className="flex flex-wrap items-center gap-gutter-xs mb-gutter-xs">
            <span className="font-mono text-mono-sm bg-light-secondary-container dark:bg-mocha-lavender/15 text-light-on-secondary-container dark:text-mocha-lavender px-gutter-sm py-gutter-xs rounded-sm">
              Overview
            </span>
            <span className="font-mono text-mono-sm bg-light-surface dark:bg-mocha-teal/15 border border-light-outline-variant dark:border-mocha-teal/30 px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant dark:text-mocha-teal">
              {synced ? "Cloud synced" : "Sample data"}
            </span>
          </div>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background">
            Good morning, {greetName}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Here is where your runway and savings vaults stand for {monthLabel}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={openBalancePrompt}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low font-label text-label-lg cursor-pointer"
          >
            <Icon name="account_balance_wallet" />
            <span>{balance === null ? "Set balance" : "Update balance"}</span>
          </button>
          <Link
            to="/tracker"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
          >
            <Icon name="add" />
            <span className="font-label text-label-lg">Log expense</span>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
        {DASHBOARD_KPIS.map((k) => {
          const hasBal = availBalance !== null;
          let b = k.badgeText
            ? k.badgeText
            : `${formatAmount(k.badgeAmount, { showSign: k.badgeShowSign })}${k.badgeSuffix ?? ""}`;
          let v = k.valueText
            ? k.valueText
            : formatAmount(k.id === "vaults" ? vaultTotal : k.amount);
          let sub = k.subtitle;

          if (k.id === "balance") {
            if (hasBal) {
              v = formatAmount(availBalance);
              b = `${daysLeft}d left`;
              sub = `From ${formatAmount(balance)} start`;
            } else if (synced) {
              v = "Not set";
              b = "Setup";
              sub = "Add starting balance";
            }
          } else if (k.id === "outflows" && (synced || hasBal)) {
            v = formatAmount(Math.max(0, netSpend));
            if (dailyPace !== null) b = `${formatAmount(dailyPace)}/d`;
            sub = `${entries.length} recorded ${entries.length === 1 ? "entry" : "entries"}`;
          }

          return (
            <article
              key={k.id}
              className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm h-full"
            >
              <header className="flex items-center justify-between gap-gutter-sm">
                <div
                  className={`w-9 h-9 rounded flex items-center justify-center ${k.iconBoxClass}`}
                >
                  <Icon name={k.icon} className="text-[20px]" />
                </div>
                <span
                  className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-sm ${k.badgeClass}`}
                >
                  {b}
                </span>
              </header>
              <div>
                <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {v}
                </p>
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {k.title}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {sub}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-stretch">
        <article className="lg:col-span-2 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Spending pace vs. daily ceiling
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Stayed under {formatAmount(14.06)}/day in 11 of the last 14
                days.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-green bg-light-secondary-container dark:bg-mocha-green/15 px-gutter-sm py-gutter-xs rounded-sm tabular-nums shrink-0">
              {formatAmount(24.5, { showSign: true })} saved
            </span>
          </header>
          <RunwayBurnChart />
        </article>

        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Spend by category
            </h2>
            <Link
              to="/tracker"
              className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
            >
              View ledger
            </Link>
          </header>

          <OutflowsDonut segments={DASHBOARD_FIELD_SPEND} />

          <div className="flex flex-col gap-gutter-sm">
            {DASHBOARD_FIELD_SPEND.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-body-md"
              >
                <span className="flex items-center gap-gutter-sm font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  <span
                    className={`w-3 h-3 rounded-sm inline-block ${item.dotClass}`}
                  />
                  {item.name}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {formatAmount(item.amount)}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-light-on-background dark:text-dark-on-background">
            Recent activity
          </h2>
          <Link
            to="/tracker"
            className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
          >
            Open ledger
          </Link>
        </div>
        <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  Description
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  Category
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  Date
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface dark:text-dark-on-surface text-right"
                >
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {recentRows.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                >
                  <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {row.item}
                  </td>
                  <td className="px-gutter-md py-gutter-sm">
                    <span
                      className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm whitespace-nowrap ${row.badgeClass}`}
                    >
                      {row.field}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                    {row.date}
                  </td>
                  <td
                    className={`px-gutter-md py-gutter-sm font-mono text-mono-sm text-right tabular-nums whitespace-nowrap ${
                      row.isCredit
                        ? "text-success dark:text-mocha-green"
                        : "text-light-on-surface dark:text-dark-on-surface"
                    }`}
                  >
                    {formatAmount(row.amount, { showSign: row.isCredit })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
