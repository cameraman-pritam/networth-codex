import { Link, ScrollRestoration } from "react-router";
import BrandLogo from "../components/BrandLogo";
import CurrencySelect from "../components/CurrencySelect";
import Icon from "../components/Icon";
import NavAuthActions from "../components/NavAuthActions";
import {
  HeroRunwayIllustration,
  PrivacyWasmIllustration,
  RunwayMathIllustration,
} from "../components/LandingIllustrations";
import ThemeToggle from "../components/ThemeToggle";
import { useCurrency } from "../context/useCurrency";

const CAPABILITIES = [
  {
    icon: "shield",
    cls: "bg-accent-leisure-bg text-accent-leisure dark:bg-mocha-mauve/15 dark:text-mocha-mauve",
    title: "Clear Runway",
    body: "Know exactly how many days your liquid balance covers and your safe daily spending ceiling.",
  },
  {
    icon: "lock",
    cls: "bg-accent-stationery-bg text-accent-stationery dark:bg-mocha-blue/15 dark:text-mocha-blue",
    title: "Protected Vaults",
    body: "Ring-fence funds for trips, gear, and plans with cooldown locks and instant top-ups.",
  },
  {
    icon: "memory",
    cls: "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach",
    title: "On-Device PII Guard",
    body: "C++20 WebAssembly strips handles, long numbers, and codes locally before parsing.",
  },
  {
    icon: "graphic_eq",
    cls: "bg-success-bg text-success dark:bg-mocha-teal/15 dark:text-mocha-teal",
    title: "Meet Manny",
    body: "Ask by voice or text to check your pace, log an expense, or fund a vault in seconds.",
  },
];

const TRUST_ITEMS = [
  "C++20 WebAssembly",
  "Cloudflare Workers",
  "Firebase Firestore",
  "Turnstile Verified",
  "Manny AI Copilot",
];

export default function LandingPage() {
  const { formatAmount } = useCurrency();

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      <header className="sticky top-0 z-30 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
          <BrandLogo subtitle="Runway & Vaults" />

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-gutter-lg"
          >
            <a
              href="#features"
              className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary"
            >
              Features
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
              Dashboard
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
            <NavAuthActions />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(64,160,43,0.10),transparent_60%),radial-gradient(circle_at_15%_80%,rgba(23,146,153,0.08),transparent_45%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(147,114,238,0.16),transparent_58%),radial-gradient(circle_at_15%_80%,rgba(111,196,182,0.08),transparent_45%)]"
          />
          <div className="relative max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-6 flex flex-col items-start gap-gutter-md">
              <div className="inline-flex items-center gap-gutter-xs rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-secondary-container/70 dark:bg-dark-secondary-container/70 px-gutter-md py-1">
                <span className="w-2 h-2 rounded-full bg-light-primary dark:bg-mocha-teal" />
                <span className="font-mono text-mono-sm text-light-on-secondary-container dark:text-dark-on-secondary-container">
                  Student Personal Finance &bull; Privacy-first
                </span>
              </div>

              <h1 className="font-display text-[38px] leading-[1.08] sm:text-[52px] lg:text-[58px] tracking-[-0.03em] font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
                Student finances run on{" "}
                <span className="text-light-primary dark:bg-gradient-to-r dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-teal dark:bg-clip-text dark:text-transparent">
                  NetWorth.
                </span>
              </h1>

              <p className="font-body text-body-lg sm:text-[17px] sm:leading-[1.6] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl text-pretty">
                See how far your balance stretches, lock funds in cooldown
                vaults, scrub sensitive notes on-device in WebAssembly, and ask
                Manny anytime.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
                >
                  <span>Get started free</span>
                  <Icon name="arrow_forward" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
                >
                  Try live demo (no login)
                </Link>
              </div>

              <div className="w-full pt-gutter-md mt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-3 gap-gutter-md">
                <div>
                  <span className="font-headline text-headline-md text-light-on-surface dark:text-mocha-lavender tabular-nums block">
                    5+
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Currencies
                  </span>
                </div>
                <div>
                  <span className="font-headline text-headline-md text-light-primary dark:text-mocha-mauve tabular-nums block">
                    {formatAmount(14.2)}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Sample pace/day
                  </span>
                </div>
                <div>
                  <span className="font-headline text-headline-md text-light-on-surface dark:text-mocha-teal block">
                    100%
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    On-device guard
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroRunwayIllustration />
            </div>
          </div>
        </section>

        <section className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-center sm:justify-between gap-gutter-md">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
              Powered by
            </span>
            <div className="flex flex-wrap items-center justify-center gap-gutter-md sm:gap-gutter-xl">
              {TRUST_ITEMS.map((item) => (
                <span
                  key={item}
                  className="font-mono text-mono-sm text-light-on-surface dark:text-mocha-lavender"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section
          id="features"
          className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-16 flex flex-col gap-gutter-lg"
        >
          <div className="max-w-2xl">
            <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-mauve">
              EVERYTHING IN ONE WORKSPACE
            </span>
            <h2 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background mt-gutter-xs">
              Built to keep spending intentional
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              Straightforward math handles your balances, while vaults and Manny
              help you stay ahead without bloated spreadsheets.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
            {CAPABILITIES.map((card) => (
              <article
                key={card.title}
                className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm h-full"
              >
                <div
                  className={`w-10 h-10 rounded flex items-center justify-center ${card.cls}`}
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
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-16 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-6">
              <RunwayMathIllustration />
            </div>

            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-sky">
                TRANSPARENT RUNWAY MATH
              </span>
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                (Available Balance &minus; Locked Vaults) &divide; Days Left =
                Safe Daily Pace
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Every month starts with a simple check-in. Money locked inside
                your vaults is excluded automatically so your daily ceiling
                stays honest.
              </p>

              <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background p-gutter-md flex flex-col gap-gutter-xs">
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
                    &minus;{formatAmount(195)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-xs">
                  <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Spendable pool (16 days)
                  </span>
                  <span className="font-mono text-mono-sm text-success dark:text-mocha-green tabular-nums">
                    {formatAmount(225)} ({formatAmount(14.06)}/day)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background">
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-16 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-gutter-md order-2 lg:order-1">
              <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-teal">
                ON-DEVICE FIRST
              </span>
              <h2 className="font-headline text-headline-lg text-light-on-background dark:text-dark-on-background text-balance">
                Private notes stay private—scrubbed in C++20 WebAssembly
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Supports digital payments, cash, splits, and refunds in your
                preferred currency. Handles, long digit sequences, and reference
                codes are dropped right in your browser before AI parsing or
                cloud sync.
              </p>
              <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container"
                >
                  <span>Open Dashboard</span>
                  <Icon name="arrow_forward" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                >
                  Meet Team Codex
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2">
              <PrivacyWasmIllustration />
            </div>
          </div>
        </section>

        <section className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
          <div className="max-w-5xl mx-auto px-gutter-md sm:px-gutter-lg py-16 text-center flex flex-col items-center gap-gutter-lg">
            <blockquote className="font-display text-[26px] sm:text-[34px] leading-[1.2] tracking-[-0.02em] text-light-on-surface dark:text-dark-on-surface text-balance">
              &ldquo;Budgeting shouldn&apos;t feel like accounting. It should
              feel like{" "}
              <span className="text-light-primary dark:text-mocha-mauve">
                breathing room.
              </span>
              &rdquo;
            </blockquote>

            <div className="w-full max-w-2xl grid grid-cols-3 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <p className="font-headline text-headline-lg text-light-primary dark:text-mocha-teal">
                  &lt; 5 ms
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  WASM sanitize
                </p>
              </div>
              <div>
                <p className="font-headline text-headline-lg text-light-on-surface dark:text-mocha-lavender">
                  24 hr
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Vault cooldown
                </p>
              </div>
              <div>
                <p className="font-headline text-headline-lg text-light-primary dark:text-mocha-peach">
                  5+
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Currencies
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-14">
          <div className="rounded-lg border border-light-primary/30 dark:border-mocha-mauve/35 bg-light-secondary-container/50 dark:bg-dark-surface-container p-gutter-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs max-w-xl">
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                Ready to see your runway clearly?
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Create a free account in seconds or explore the workspace right
                away.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
              <Link
                to="/signup"
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container"
              >
                <span>Create free account</span>
                <Icon name="arrow_forward" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-lg"
              >
                Open Dashboard
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface py-12">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg grid grid-cols-2 md:grid-cols-4 gap-gutter-lg">
          <div className="col-span-2 md:col-span-1 flex flex-col gap-gutter-sm">
            <BrandLogo subtitle="Runway & Vaults" />
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Calm student finance powered by C++20 WebAssembly, Cloudflare
              Workers, and Firebase.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface dark:text-mocha-lavender uppercase">
              Workspace
            </span>
            <Link
              to="/dashboard"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
            >
              Dashboard
            </Link>
            <Link
              to="/tracker"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
            >
              Expense Ledger
            </Link>
            <Link
              to="/goals"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
            >
              Savings Vaults
            </Link>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface dark:text-mocha-lavender uppercase">
              Tools
            </span>
            <Link
              to="/challenges"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
            >
              Guardrails
            </Link>
            <Link
              to="/analytics"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
            >
              Insights
            </Link>
            <Link
              to="/settings"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
            >
              Settings
            </Link>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface dark:text-mocha-lavender uppercase">
              Team Codex
            </span>
            <Link
              to="/about"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
            >
              About us &amp; Tech
            </Link>
            <Link
              to="/auth"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
            >
              Create account
            </Link>
          </div>
        </div>
      </footer>

      <ScrollRestoration />
    </div>
  );
}
