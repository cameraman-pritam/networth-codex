import { Link, ScrollRestoration } from "react-router";
import BrandLogo from "../components/BrandLogo";
import CurrencySelect from "../components/CurrencySelect";
import Icon from "../components/Icon";
import ThemeToggle from "../components/ThemeToggle";

const STACK = [
  {
    icon: "web",
    badge: "UI & Routing",
    cls: "bg-accent-leisure-bg text-accent-leisure dark:bg-mocha-mauve/15 dark:text-mocha-mauve",
    title: "React 19, Vite & Tailwind CSS",
    body: "Lazy-loaded routes with React Router, React Compiler optimizations, multi-currency formatting, and dual Light / Catppuccin Mocha dark themes.",
  },
  {
    icon: "memory",
    badge: "On-Device WASM",
    cls: "bg-accent-stationery-bg text-accent-stationery dark:bg-mocha-sky/15 dark:text-mocha-sky",
    title: "C++20 & Emscripten WebAssembly",
    body: "Runway math, vault cooldowns, and local PII scrubbing compiled to a compact .wasm module that runs directly inside your browser.",
  },
  {
    icon: "cloud",
    badge: "Edge API",
    cls: "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach",
    title: "Cloudflare Workers, Turnstile & Gemini",
    body: "A serverless edge worker verifies Turnstile challenges, re-runs C++ WASM sanitization, and parses expense notes with Gemini.",
  },
  {
    icon: "verified_user",
    badge: "Auth & Sync",
    cls: "bg-success-bg text-success dark:bg-mocha-green/15 dark:text-mocha-green",
    title: "Firebase Auth & Cloud Firestore",
    body: "Password and passwordless email-link sign-in paired with per-user Firestore rules so balances, entries, and vaults stay private.",
  },
];

const TEAM = [
  {
    init: "AS",
    name: "Ayush Sharma",
    role: "Frontend Developer",
    cls: "bg-light-secondary-container text-light-on-secondary-container dark:bg-mocha-lavender/15 dark:text-mocha-lavender",
    note: "Built the React workspace, routing, interactive charts, currency switching, and client integrations.",
  },
  {
    init: "AM",
    name: "Ankan Mandal",
    role: "Designer",
    cls: "bg-accent-transport-bg text-accent-transport dark:bg-mocha-pink/15 dark:text-mocha-pink",
    note: "Crafted the visual language, typography scale, spacing system, and calm student-first UX flows.",
  },
  {
    init: "PS",
    name: "Pritam Santra",
    role: "Backend Developer",
    cls: "bg-accent-stationery-bg text-accent-stationery dark:bg-mocha-teal/15 dark:text-mocha-teal",
    note: "Engineered the C++20 financial/PII engine, Emscripten WASM pipeline, and Cloudflare Worker API.",
    url: "https://cameraman-pritam.web.app",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      <header className="sticky top-0 z-30 bg-light-surface dark:bg-dark-surface border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
          <BrandLogo subtitle="Runway & Vaults" />

          <nav
            aria-label="About navigation"
            className="hidden md:flex items-center gap-gutter-md"
          >
            <Link
              to="/"
              className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary"
            >
              Home
            </Link>
            <Link
              to="/dashboard"
              className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary"
            >
              Preview
            </Link>
            <Link
              to="/about"
              className="font-label text-label-lg text-light-primary dark:text-dark-primary"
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
        <section className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
          <div className="max-w-5xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-md">
            <span className="font-mono text-mono-sm self-start bg-light-secondary-container dark:bg-mocha-mauve/15 text-light-on-secondary-container dark:text-mocha-mauve px-gutter-sm py-gutter-xs rounded-sm">
              Team Codex &bull; About NetWorth
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-[48px] md:leading-[1.1] tracking-[-0.025em] text-light-on-surface dark:text-dark-on-surface text-balance">
              Calm money math,{" "}
              <span className="text-light-primary dark:text-mocha-mauve">
                built privacy-first.
              </span>
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl text-pretty">
              NetWorth helps students track their daily pace, protect upcoming
              trip or event funds in cooldown vaults, and scrub sensitive
              handles or digits on-device before anything hits the network.
            </p>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
          <div>
            <h2 className="font-headline text-headline-lg text-light-on-background dark:text-dark-on-background">
              Tech behind NetWorth
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Deterministic C++20 logic compiled to WebAssembly, paired with a
              fast React UI and serverless edge verification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
            {STACK.map((s) => (
              <article
                key={s.title}
                className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm h-full"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span
                    className={`w-9 h-9 rounded flex items-center justify-center ${s.cls}`}
                  >
                    <Icon name={s.icon} className="text-[20px]" />
                  </span>
                  <span
                    className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm ${s.cls}`}
                  >
                    {s.badge}
                  </span>
                </div>
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {s.title}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {s.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
            <div>
              <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-teal">
                THE CREW
              </span>
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                Team Codex
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Three builders crafting a quieter, cleaner way to manage student
                runway.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
              {TEAM.map((m) => (
                <article
                  key={m.name}
                  className="bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md h-full"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-title text-title-md shrink-0 ${m.cls}`}
                      >
                        {m.init}
                      </span>
                      <div>
                        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {m.name}
                        </h3>
                        <p className="font-label text-label-sm text-light-primary dark:text-mocha-lavender">
                          {m.role}
                        </p>
                      </div>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {m.note}
                    </p>
                  </div>

                  {m.url ? (
                    <a
                      href={m.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-primary dark:text-mocha-teal hover:underline self-start"
                    >
                      <span>Portfolio</span>
                      <Icon name="open_in_new" className="text-[15px]" />
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface py-gutter-md">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            NetWorth by Team Codex &bull; Calm student finance
          </p>
          <Link
            to="/"
            className="font-mono text-mono-sm text-light-primary dark:text-dark-primary hover:underline"
          >
            Back to home
          </Link>
        </div>
      </footer>

      <ScrollRestoration />
    </div>
  );
}
