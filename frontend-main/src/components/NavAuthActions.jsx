import { Link } from "react-router";
import { useAuth } from "../context/useAuth";

export default function NavAuthActions({ showGuest = true }) {
  const { user, ready } = useAuth();

  if (!ready) {
    return (
      <div className="h-9 w-24 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high animate-pulse" />
    );
  }

  if (user) {
    const raw = user.displayName || user.email || "User";
    const init = raw
      .trim()
      .split(/[\s@]+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");
    const short = raw.includes("@") ? raw.split("@")[0] : raw.split(/\s+/)[0];

    return (
      <Link
        to="/profile"
        className="inline-flex items-center gap-gutter-xs pl-1.5 pr-gutter-sm py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-mocha-mauve transition-colors"
      >
        <span className="w-7 h-7 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-title text-[11px] shrink-0">
          {init || "NW"}
        </span>
        <span className="font-label text-label-sm max-w-[96px] truncate">
          {short}
        </span>
      </Link>
    );
  }

  if (!showGuest) {
    return (
      <Link
        to="/auth"
        className="inline-flex items-center justify-center px-gutter-sm py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:bg-light-primary-container"
      >
        Sign in
      </Link>
    );
  }

  return (
    <>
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
    </>
  );
}
