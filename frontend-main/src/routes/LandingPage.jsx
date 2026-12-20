import { Link, ScrollRestoration } from "react-router";
import BrandLogo from "../components/BrandLogo";
import CurrencySelect from "../components/CurrencySelect";
import Icon from "../components/Icon";
import ThemeToggle from "../components/ThemeToggle";
import { useCurrency } from "../context/useCurrency";

const WEDGE_CARDS = [
  {
    icon: "shield",
    iconClass:
      "bg-accent-leisure-bg text-accent-leisure dark:bg-mocha-mauve/15 dark:text-mocha-mauve",
    title: "Clear Runway",
    body: "See how many days your liquid balance comfortably covers before your next allowance or paycheck, with a calm daily pace calculated for you.",
  },
  {
    icon: "lock",
    iconClass:
      "bg-accent-stationery-bg text-accent-stationery dark:bg-mocha-blue/15 dark:text-mocha-blue",
    title: "Protected Vaults",
    body: "Set aside funds for trips, gear, and plans with gentle cooldown locks so everyday impulse spending never eats into what matters later.",
  },
  {
    icon: "compare_arrows",
    iconClass:
      "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach",
    title: "Honest Trade-Offs",
    body: "Before committing to a non-essential purchase, see what it means in plain terms—runway days, hours of effort, or progress toward a goal.",
  },
];

export default function LandingPage() {
  const { formatAmount } = useCurrency();

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      <header className="sticky top-0 z-30 bg-light-surface dark:bg-dark-surface border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
          <BrandLogo subtitle="Runway & Vaults" />

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-gutter-md"
          >
            <a
              href="#features"
              className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary"
            >
              How it works
            </a>
            <a
              href="#runway"
              className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary"
            >
              Runway math
            </a>
            <Link
              to="/dashboard"
              className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary"
            >
              Preview
            </Link>
            <Link
              to="/about"
              className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary"
            >
              About
            </Link>
          </nav>

          <div className="flex items-center gap-gutter-sm">
            <CurrencySelect compact />
            <ThemeToggle />
            <Link
              to="/auth"
              className="hidden sm:inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,95,56,0.10),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(147,114,238,0.16),transparent_60%),radial-gradient(circle_at_20%_25%,rgba(105,151,224,0.08),transparent_42%),radial-gradient(circle_at_80%_20%,rgba(216,156,199,0.08),transparent_42%)]"
          />
          <div className="relative max-w-5xl mx-auto px-gutter-md sm:px-gutter-lg py-16 sm:py-24 text-center flex flex-col items-center gap-gutter-lg">
            <div className="inline-flex items-center gap-gutter-xs rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 px-gutter-md py-1.5">
              <span className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary" />
              <span className="font-mono text-mono-sm text-light-on-secondary-container dark:text-dark-on-secondary-container">
                NetWorth &bull; Smart Runway &amp; Vaults
              </span>
            </div>

            <h1 className="font-display text-[40px] leading-[1.08] sm:text-[56px] lg:text-[64px] tracking-[-0.03em] font-bold text-light-on-surface dark:text-dark-on-surface text-balance max-w-4xl">
              Know your runway.{" "}
              <span className="text-light-primary dark:bg-gradient-to-r dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-pink dark:bg-clip-text dark:text-transparent">
                Protect what matters.
              </span>
            </h1>

            <p className="font-body text-body-lg sm:text-[17px] sm:leading-[1.6] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl text-pretty">
              A calm, privacy-first money workspace built for student life. See
              how far your balance stretches, lock funds for upcoming plans, and
              spend with clarity.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
              <Link
                to="/signup"
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
              >
                <span>Create free account</span>
                <Icon name="arrow_forward" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
              >
                Explore preview
              </Link>
            </div>

            <div className="w-full max-w-2xl pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-3 gap-gutter-md">
              <div className="flex flex-col items-center gap-0.5">
                <span className="font-headline text-headline-md text-light-on-surface dark:text-mocha-lavender tabular-nums">
                  28 Days
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Sample runway
                </span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <span className="font-headline text-headline-md text-light-primary dark:text-mocha-mauve tabular-nums">
                  {formatAmount(14.2)}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Daily pace
                </span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <span className="font-headline text-headline-md text-light-on-surface dark:text-mocha-teal">
                  5+
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Currencies
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
            <div className="lg:col-span-7 flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <span className="font-mono text-mono-sm bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container px-gutter-sm py-gutter-xs rounded-sm">
                  Student Personal Finance
                </span>
                <span className="font-mono text-mono-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Privacy-first &bull; Multi-currency
                </span>
              </div>

              <h2 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                Calm money tracking for students.
              </h2>

              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
                Keep an effortless eye on your runway, ring-fence savings for
                trips and plans, and catch quiet spending drift before it
                becomes a surprise—no bloated spreadsheets required.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container"
                >
                  <span>Create free account</span>
                  <Icon name="arrow_forward" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                >
                  Explore preview
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <article className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background p-gutter-md flex flex-col gap-gutter-md">
                <header className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
                  <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Monthly Snapshot
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-teal bg-light-secondary-container dark:bg-mocha-teal/15 px-gutter-sm py-gutter-xs rounded-sm tabular-nums">
                    Local PII Guard
                  </span>
                </header>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <div className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Current Runway
                    </p>
                    <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      28 Days
                    </p>
                  </div>
                  <div className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Daily Pace
                    </p>
                    <p className="font-headline text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
                      {formatAmount(14.2)}
                    </p>
                  </div>
                </div>
                <div className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-xs">
                      <Icon
                        name="lock"
                        className="text-[16px] text-light-primary dark:text-dark-primary"
                      />
                      Goa Winter Trip
                    </span>
                    <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                      {formatAmount(195, { decimals: 0 })} /{" "}
                      {formatAmount(250, { decimals: 0 })}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-light-primary dark:bg-gradient-to-r dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-pink rounded-full"
                      style={{ width: "78%" }}
                    />
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section
          id="features"
          className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg"
        >
          <div>
            <h2 className="font-headline text-headline-lg text-light-on-background dark:text-dark-on-background">
              Built to keep spending intentional
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Straightforward math handles your balances, while smart nudges
              help you stay ahead without guilt.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
            {WEDGE_CARDS.map((card) => (
              <article
                key={card.title}
                className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm h-full"
              >
                <div
                  className={`w-10 h-10 rounded flex items-center justify-center ${card.iconClass}`}
                >
                  <Icon name={card.icon} className="text-[20px]" />
                </div>
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {card.title}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {card.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          id="runway"
          className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface"
        >
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
            <div className="lg:col-span-6 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background p-gutter-lg flex flex-col gap-gutter-md">
              <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-sky">
                TRANSPARENT MATH
              </span>
              <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                (Available Balance − Locked Vaults) ÷ Days Left = Safe Daily
                Pace
              </p>
              <div className="flex flex-col gap-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Liquid balance
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatAmount(420)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Protected vaults
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    −{formatAmount(195)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Spendable pool (16 days)
                  </span>
                  <span className="font-mono text-mono-sm text-success dark:text-mocha-green tabular-nums">
                    {formatAmount(225)} ({formatAmount(14.06)}/day)
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                Designed around real campus life
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Supports digital payments, cash, splits, and refunds in your
                preferred currency. No bank refs, handles, or contact info are
                ever stored.
              </p>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container"
                >
                  Open workspace
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface py-gutter-md">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            NetWorth &bull; Calm student finance &bull; Multi-currency ready
          </p>
          <div className="flex items-center gap-gutter-md">
            <Link
              to="/about"
              className="font-mono text-mono-sm text-light-primary dark:text-dark-primary hover:underline"
            >
              About Team Codex
            </Link>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Privacy-first ledger
            </span>
          </div>
        </div>
      </footer>

      <ScrollRestoration />
    </div>
  );
}
