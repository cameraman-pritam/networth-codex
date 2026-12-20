import { useEffect, useRef, useState } from "react";
import { Link, ScrollRestoration, useNavigate } from "react-router";
import BrandLogo from "../components/BrandLogo";
import CaptchaSlot from "../components/CaptchaSlot";
import Icon from "../components/Icon";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/useAuth";
import { verifyTurnstileToken } from "../lib/firebase";

export default function AuthPage() {
  const nav = useNavigate();
  const { loginWithPassword, sendEmailLink, completeEmailLink } = useAuth();
  const capRef = useRef(null);
  const [mode, setMode] = useState("password");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [tok, setTok] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    completeEmailLink()
      .then((res) => {
        if (!alive || !res) return;
        if (res.user) nav("/dashboard");
        else if (res.needsEmail) {
          setMode("email-link");
          setMsg("Enter the email you used to finish signing in.");
        }
      })
      .catch((e) => {
        if (alive) setErr(e?.message || "Email link sign-in failed.");
      });
    return () => {
      alive = false;
    };
  }, [completeEmailLink, nav]);

  async function onSubmit(e) {
    e.preventDefault();
    const em = email.trim();
    if (!em || !em.includes("@")) {
      setErr("Please enter a valid email address.");
      setMsg("");
      return;
    }

    if (mode === "email-link") {
      setBusy(true);
      setErr("");
      setMsg("");
      try {
        const done = await completeEmailLink(em);
        if (done?.user) {
          nav("/dashboard");
          return;
        }
        const check = await verifyTurnstileToken(tok);
        if (!check.ok) {
          setErr(check.error);
          capRef.current?.reset();
          setTok("");
          return;
        }
        await sendEmailLink(em, "/auth");
        setMsg(`Sign-in link sent to ${em}. Check your inbox.`);
      } catch (ex) {
        setErr(ex?.message || "Could not send sign-in link.");
        capRef.current?.reset();
        setTok("");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (pw.length < 6) {
      setErr("Please enter your password (at least 6 characters).");
      setMsg("");
      return;
    }

    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const check = await verifyTurnstileToken(tok);
      if (!check.ok) {
        setErr(check.error);
        capRef.current?.reset();
        setTok("");
        return;
      }
      await loginWithPassword(em, pw);
      nav("/dashboard");
    } catch (ex) {
      setErr(ex?.message || "Sign in failed. Check your email and password.");
      capRef.current?.reset();
      setTok("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      <header className="sticky top-0 z-30 bg-light-surface dark:bg-dark-surface border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
          <BrandLogo subtitle="Runway & Vaults" />
          <div className="flex items-center gap-gutter-sm">
            <Link
              to="/signup"
              className="hidden sm:inline-flex items-center px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
            >
              Create account
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-gutter-md sm:p-gutter-lg">
        <article className="w-full max-w-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Welcome back
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sign in to pick up where you left off.
            </p>
          </header>

          <div
            className="grid grid-cols-2 p-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant gap-1"
            role="tablist"
            aria-label="Sign-in method"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "password"}
              onClick={() => {
                setMode("password");
                setErr("");
                setMsg("");
              }}
              className={`px-gutter-sm py-1.5 rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer ${
                mode === "password"
                  ? "bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              }`}
            >
              Password
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "email-link"}
              onClick={() => {
                setMode("email-link");
                setErr("");
                setMsg("");
              }}
              className={`px-gutter-sm py-1.5 rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer ${
                mode === "email-link"
                  ? "bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              }`}
            >
              Email link
            </button>
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Email
              </span>
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </label>

            {mode === "password" ? (
              <label className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Password
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("email-link");
                      setErr("");
                      setMsg("");
                    }}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                  >
                    Use email link instead
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface pl-gutter-md pr-10 py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
                  >
                    <Icon name={showPw ? "visibility_off" : "visibility"} />
                  </button>
                </div>
              </label>
            ) : (
              <div className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-start gap-gutter-sm">
                <Icon
                  name="mail"
                  className="text-[18px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5"
                />
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  We will send a one-time Firebase sign-in link to your inbox.
                  No password required.
                </p>
              </div>
            )}

            <CaptchaSlot
              ref={capRef}
              id="login-captcha"
              onToken={setTok}
              onExpire={() => setErr("Verification expired. Please retry.")}
              onError={() => setErr("Verification widget failed to load.")}
            />

            {err ? (
              <p className="font-label text-label-sm text-light-error dark:text-dark-error">
                {err}
              </p>
            ) : null}

            {msg ? (
              <p className="font-body text-body-md text-light-primary dark:text-dark-primary bg-light-secondary-container dark:bg-dark-secondary-container rounded p-gutter-sm">
                {msg}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer disabled:opacity-60"
            >
              <span>
                {busy
                  ? "Working..."
                  : mode === "password"
                    ? "Sign in"
                    : "Send sign-in link"}
              </span>
              <Icon name="arrow_forward" />
            </button>
          </form>

          <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-md flex flex-col gap-gutter-xs text-center">
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              New here?{" "}
              <Link
                to="/signup"
                className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
              >
                Create an account
              </Link>
            </p>
            <Link
              to="/dashboard"
              className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary"
            >
              Continue with sample preview
            </Link>
          </footer>
        </article>
      </main>

      <ScrollRestoration />
    </div>
  );
}
