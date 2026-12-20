import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import Icon from "./Icon";

export function HydrateFallback() {
  return (
    <div
      className="min-h-screen bg-light-background dark:bg-dark-background flex items-center justify-center p-gutter-lg"
      role="status"
      aria-label="Loading NetWorth"
    >
      <div className="w-full max-w-md flex flex-col gap-gutter-md animate-pulse">
        <div className="h-8 w-40 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high" />
        <div className="h-28 w-full rounded-md bg-light-surface-container dark:bg-dark-surface-container" />
        <div className="grid grid-cols-2 gap-gutter-sm">
          <div className="h-20 rounded-md bg-light-surface-container dark:bg-dark-surface-container" />
          <div className="h-20 rounded-md bg-light-surface-container dark:bg-dark-surface-container" />
        </div>
      </div>
    </div>
  );
}

export function RouteErrorBoundary() {
  const err = useRouteError();
  const stale =
    err instanceof Error &&
    /Failed to fetch dynamically imported module|Importing a module script failed/i.test(
      err.message,
    );

  let head = "Something went wrong";
  let msg =
    err instanceof Error ? err.message : "An unexpected error occurred.";

  if (isRouteErrorResponse(err)) {
    head = `${err.status} ${err.statusText}`;
    msg =
      typeof err.data === "string"
        ? err.data
        : "The requested page could not be found.";
  }

  return (
    <div className="min-h-screen bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background flex items-center justify-center p-gutter-lg">
      <div className="w-full max-w-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div className="w-10 h-10 rounded bg-light-error-container text-light-on-error-container flex items-center justify-center">
          <Icon name="error" className="text-[20px]" />
        </div>
        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          {head}
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {msg}
        </p>
        <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
          {stale ? (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
            >
              Reload App
            </button>
          ) : null}
          <Link
            to="/dashboard"
            className="px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
