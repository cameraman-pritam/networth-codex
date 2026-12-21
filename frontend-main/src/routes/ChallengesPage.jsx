import { useState } from "react";
import Icon from "../components/Icon";
import { useCurrency } from "../context/useCurrency";
import { useLedger } from "../context/useLedger";
import { OPT_DOWN_SCRIPTS } from "../data/mockData";

export default function ChallengesPage() {
  const { formatAmount } = useCurrency();
  const { vaults, balance, availBalance, dailyPace, synced } = useLedger();
  const [copied, setCopied] = useState(null);
  const targetVault = synced
    ? vaults[0]?.name || "your top vault"
    : "your Goa Winter Trip vault";
  const pctLeft =
    synced && balance && balance > 0 && availBalance !== null
      ? Math.max(0, Math.min(100, Math.round((availBalance / balance) * 100)))
      : 80;
  const scripts = synced
    ? OPT_DOWN_SCRIPTS.map((s) =>
        s.id === "s1"
          ? {
              ...s,
              quote: `"Keeping things light this month for ${vaults[0]?.name || "my savings goal"}—happy to grab chai near campus instead."`,
            }
          : s,
      )
    : OPT_DOWN_SCRIPTS;

  async function onCopy(item) {
    try {
      await navigator.clipboard.writeText(item.quote);
      setCopied(item.id);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  }

  return (
    <>
      <section>
        <span className="font-mono text-mono-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant dark:text-mocha-lavender px-gutter-sm py-gutter-xs rounded-sm inline-block mb-gutter-xs">
          Guardrails
        </span>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background">
          Streaks &amp; Spending Guardrails
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Low-pressure reminders and simple replies that help you stay within
          your weekly pace.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
        <article className="bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-mocha-green/50 rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-green bg-light-secondary-container dark:bg-mocha-green/15 px-gutter-sm py-gutter-xs rounded-sm self-start">
              {synced
                ? dailyPace !== null
                  ? `DAILY PACE: ${formatAmount(dailyPace)}/D`
                  : "BUDGET GUARDRAIL"
                : "ACTIVE STREAK: 12 DAYS"}
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Quiet delivery weekend
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Skip delivery apps Friday to Sunday and redirect roughly{" "}
              {formatAmount(18, { showSign: true, decimals: 0 })} into{" "}
              {targetVault}.
            </p>
          </div>
          <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div
              className="h-full bg-light-primary dark:bg-gradient-to-r dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-teal rounded-full"
              style={{ width: `${pctLeft}%` }}
            />
          </div>
        </article>

        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-accent-food bg-accent-food-bg dark:bg-mocha-peach/15 dark:text-mocha-peach px-gutter-sm py-gutter-xs rounded-sm self-start">
              WEEKEND CAP
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Weekly limit:{" "}
              {formatAmount(synced && dailyPace !== null ? dailyPace * 2 : 15, {
                decimals: 0,
              })}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Gentle heads-up if group splits pass{" "}
              {formatAmount(synced && dailyPace !== null ? dailyPace * 2 : 15, {
                decimals: 0,
              })}{" "}
              so next week&apos;s daily pace stays comfortable.
            </p>
          </div>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Check-ins: Fri 6:00 PM &amp; Sat 7:00 PM
          </span>
        </article>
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
