import { useState } from "react";
import { Link, useNavigate } from "react-router";
import Icon from "../components/Icon";
import { useAuth } from "../context/useAuth";
import { useCurrency } from "../context/useCurrency";
import { useLedger } from "../context/useLedger";

export default function ProfilePage() {
  const nav = useNavigate();
  const { user, ready, logout, saveProfileName, deleteAccount } = useAuth();
  const { formatAmount } = useCurrency();
  const { entries, vaults, balance, monthLabel, openBalancePrompt } =
    useLedger();

  const [name, setName] = useState(() => user?.displayName || "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [delOpen, setDelOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delErr, setDelErr] = useState("");

  if (!ready) {
    return (
      <div className="p-gutter-lg font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Loading profile...
      </div>
    );
  }

  if (!user) {
    return (
      <article className="max-w-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Sign in to view your profile
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Your profile settings, synced entries, and account controls are
          available once you sign in.
        </p>
        <div className="flex flex-wrap gap-gutter-sm">
          <Link
            to="/auth"
            className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
          >
            Sign in
          </Link>
          <Link
            to="/signup"
            className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-lg"
          >
            Create account
          </Link>
        </div>
      </article>
    );
  }

  const raw = user.displayName || user.email || "User";
  const init = raw
    .trim()
    .split(/[\s@]+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  async function onSave(e) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setErr("Enter at least 2 characters for your name.");
      setMsg("");
      return;
    }
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await saveProfileName(name);
      setMsg("Profile updated.");
    } catch (ex) {
      setErr(ex?.message || "Could not update profile.");
    } finally {
      setBusy(false);
    }
  }

  async function onLogout() {
    await logout();
    nav("/");
  }

  async function onDelete(e) {
    e.preventDefault();
    setDelBusy(true);
    setDelErr("");
    try {
      await deleteAccount(pw);
      nav("/");
    } catch (ex) {
      const code = ex?.code || "";
      if (code === "auth/requires-recent-login") {
        setDelErr(
          "For security, enter your password below to confirm account deletion.",
        );
      } else {
        setDelErr(ex?.message || "Could not delete account.");
      }
    } finally {
      setDelBusy(false);
    }
  }

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <span className="font-mono text-mono-sm bg-light-secondary-container dark:bg-mocha-lavender/15 text-light-on-secondary-container dark:text-mocha-lavender px-gutter-sm py-gutter-xs rounded-sm inline-block mb-gutter-xs">
            Account &amp; Profile
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-background dark:text-dark-on-background">
            Your Profile
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manage your display name, check synced totals, or sign out.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low cursor-pointer self-start sm:self-auto"
        >
          <Icon name="logout" />
          <span>Log out</span>
        </button>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <article className="lg:col-span-7 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-md pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
            <div className="w-12 h-12 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-title text-title-md shrink-0">
              {init || "NW"}
            </div>
            <div className="min-w-0">
              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                {user.displayName || "No display name"}
              </p>
              <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {user.email}
              </p>
            </div>
          </div>

          <form onSubmit={onSave} className="flex flex-col gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Display name
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Email
              </span>
              <input
                type="email"
                disabled
                value={user.email || ""}
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-80"
              />
            </label>

            {err ? (
              <p className="font-label text-label-sm text-light-error dark:text-dark-error">
                {err}
              </p>
            ) : null}
            {msg ? (
              <p className="font-mono text-mono-sm text-light-primary dark:text-mocha-teal bg-light-secondary-container dark:bg-mocha-teal/15 rounded px-gutter-sm py-1.5">
                {msg}
              </p>
            ) : null}

            <div className="pt-gutter-xs">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container cursor-pointer disabled:opacity-60"
              >
                <Icon name="check" />
                <span>{busy ? "Saving..." : "Save changes"}</span>
              </button>
            </div>
          </form>
        </article>

        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Synced account summary
            </h2>
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Ledger entries
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {entries.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Savings vaults
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {vaults.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {monthLabel} balance
              </span>
              <button
                type="button"
                onClick={openBalancePrompt}
                className="font-mono text-mono-sm text-light-primary dark:text-mocha-teal hover:underline cursor-pointer tabular-nums"
              >
                {balance !== null ? formatAmount(balance) : "Set balance"}
              </button>
            </div>
            <div className="pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
              <Link
                to="/settings"
                className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
              >
                Open currency &amp; CSV settings &rarr;
              </Link>
            </div>
          </article>

          <article className="bg-light-surface dark:bg-dark-surface border border-light-error/40 dark:border-mocha-red/40 rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-error dark:text-mocha-red">
              Delete account
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Permanently deletes your Firestore ledger entries, vaults,
              preferences, and authentication account.
            </p>
            {!delOpen ? (
              <button
                type="button"
                onClick={() => setDelOpen(true)}
                className="self-start px-gutter-md py-gutter-sm rounded bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-label text-label-sm cursor-pointer"
              >
                Delete my account
              </button>
            ) : (
              <form onSubmit={onDelete} className="flex flex-col gap-gutter-xs">
                <input
                  type="password"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  placeholder="Password (if prompted to re-verify)"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm py-1.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
                {delErr ? (
                  <p className="font-label text-label-sm text-light-error dark:text-dark-error">
                    {delErr}
                  </p>
                ) : null}
                <div className="flex items-center gap-gutter-xs pt-1">
                  <button
                    type="submit"
                    disabled={delBusy}
                    className="px-gutter-md py-1.5 rounded bg-light-error dark:bg-mocha-red text-white dark:text-dark-on-error font-label text-label-sm cursor-pointer disabled:opacity-60"
                  >
                    {delBusy ? "Deleting..." : "Confirm delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDelOpen(false);
                      setDelErr("");
                      setPw("");
                    }}
                    className="px-gutter-sm py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </article>
        </div>
      </section>
    </>
  );
}
