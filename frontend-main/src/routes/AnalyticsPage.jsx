import { useCurrency } from "../context/useCurrency";
import { ANALYTICS_CARDS, EVAL_STRIP_ITEMS } from "../data/mockData";

export default function AnalyticsPage() {
  const { formatAmount } = useCurrency();

  return (
    <>
      <section>
        <span className="font-mono text-mono-sm bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant dark:text-mocha-lavender px-gutter-sm py-gutter-xs rounded-sm inline-block mb-gutter-xs">
          Insights
        </span>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background">
          Trends, Subscriptions &amp; Pacing
        </h1>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
        {ANALYTICS_CARDS.map((c) => {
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

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        {EVAL_STRIP_ITEMS.map((x) => (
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
