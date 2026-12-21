import { useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  ScrollRestoration,
  useLocation,
} from "react-router";
import { useAuth } from "../context/useAuth";
import { useCurrency } from "../context/useCurrency";
import { useLedger } from "../context/useLedger";
import { NAV_ITEMS, STUDENT_PROFILE } from "../data/mockData";
import BalancePrompt from "./BalancePrompt";
import BrandLogo from "./BrandLogo";
import CurrencySelect from "./CurrencySelect";
import Icon from "./Icon";
import MannyWidget from "./MannyWidget";
import NavAuthActions from "./NavAuthActions";
import ThemeToggle from "./ThemeToggle";

export default function AppShell() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const { user, logout } = useAuth();
  const { formatAmount } = useCurrency();
  const {
    vaults,
    balance,
    monthLabel,
    daysLeft,
    vaultTotal,
    showBalancePrompt,
    synced,
    saveBalance,
    dismissBalancePrompt,
    resetDemo,
  } = useLedger();

  const label = user?.displayName || user?.email || STUDENT_PROFILE.name;
  const srcName = user?.displayName || user?.email || "";
  const init = srcName
    ? srcName
        .trim()
        .split(/[\s@]+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || "")
        .join("")
    : STUDENT_PROFILE.initials;
  const topVault = vaults[0] || null;
  const topPct = topVault
    ? Math.min(
        100,
        Math.round((topVault.current / Math.max(1, topVault.target)) * 100),
      )
    : 0;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      <aside className="w-full md:w-60 shrink-0 bg-light-surface dark:bg-dark-surface border-b md:border-b-0 md:border-r border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between p-gutter-md md:sticky md:top-0 md:h-screen md:overflow-y-auto gap-gutter-lg">
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-sm px-gutter-xs">
            <BrandLogo subtitle="Runway & Vaults" />
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={open}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              <Icon name={open ? "close" : "menu"} />
            </button>
          </div>

          <nav
            aria-label="Main navigation"
            className={`${open ? "flex" : "hidden"} md:flex flex-col gap-gutter-xs`}
          >
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant px-gutter-sm mb-gutter-xs">
              Workspace
            </span>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  isActive
                    ? "flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border border-light-primary dark:border-dark-primary"
                    : "flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change border border-transparent"
                }
              >
                <Icon name={item.icon} />
                <span className="font-label text-label-lg">{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden md:flex flex-col gap-gutter-sm">
          <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-gutter-sm flex items-center gap-gutter-sm">
            <Link
              to="/profile"
              className="flex items-center gap-gutter-sm min-w-0 flex-1 hover:opacity-90"
            >
              <div
                className="w-9 h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0 font-title text-title-md"
                aria-hidden="true"
              >
                {init}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
                  {label}
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {user ? "Signed in" : "Demo workspace"}
                </p>
              </div>
            </Link>
            {user ? (
              <button
                type="button"
                aria-label="Sign out"
                title="Sign out"
                onClick={() => logout()}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer shrink-0"
              >
                <Icon name="logout" className="text-[18px]" />
              </button>
            ) : null}
          </div>

          <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                Active Vault
              </span>
              <span className="font-mono text-mono-sm text-light-primary dark:text-mocha-mauve tabular-nums">
                {topPct}%
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
              {topVault ? topVault.name : "No vaults yet"}
            </p>
            <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full bg-light-primary dark:bg-gradient-to-r dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-pink rounded-full"
                style={{ width: `${topPct}%` }}
              />
            </div>
            <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {topVault
                ? `${formatAmount(topVault.current)} / ${formatAmount(topVault.target)}`
                : "Create one in Vaults"}
            </p>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-light-surface dark:bg-dark-surface border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-md md:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              NetWorth
            </span>
            <span
              className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
              aria-hidden="true"
            >
              /
            </span>
            <span className="font-mono text-mono-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-gutter-xs rounded-sm text-light-on-surface dark:text-mocha-lavender truncate">
              {loc.pathname}
            </span>
          </div>
          <div className="flex items-center gap-gutter-sm shrink-0">
            {!synced ? (
              <button
                type="button"
                onClick={resetDemo}
                title="Reset demo data to defaults"
                className="hidden sm:inline-flex items-center gap-1 font-mono text-[11px] bg-light-surface-container-low dark:bg-mocha-mauve/15 border border-light-outline-variant dark:border-mocha-mauve/35 text-light-on-surface-variant dark:text-mocha-mauve px-gutter-sm py-gutter-xs rounded-sm cursor-pointer hover:opacity-90"
              >
                <Icon name="restart_alt" className="text-[14px]" />
                <span>Reset demo</span>
              </button>
            ) : null}
            <span className="hidden lg:inline-flex items-center font-mono text-mono-sm bg-light-secondary-container dark:bg-mocha-teal/15 text-light-on-secondary-container dark:text-mocha-teal px-gutter-sm py-gutter-xs rounded-sm tabular-nums">
              Runway: {balance !== null ? `${daysLeft}d` : "--"}
            </span>
            <CurrencySelect compact />
            <ThemeToggle />
            <NavAuthActions showGuest={false} />
          </div>
        </header>

        <main className="p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-lg max-w-6xl w-full">
          <Outlet />
        </main>
      </div>

      {showBalancePrompt ? (
        <BalancePrompt
          key={`bal-${balance ?? "new"}`}
          isFirst={balance === null}
          monthLabel={monthLabel}
          initialUsd={balance}
          daysLeft={daysLeft}
          vaultTotal={vaultTotal}
          onSave={saveBalance}
          onSkip={dismissBalancePrompt}
        />
      ) : null}

      <MannyWidget />
      <ScrollRestoration />
    </div>
  );
}
