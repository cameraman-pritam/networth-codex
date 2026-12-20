import { Turnstile } from "@marsidev/react-turnstile";
import { useTheme } from "../context/useTheme";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export default function CaptchaSlot({
  ref,
  id = "captcha-slot",
  onToken,
  onExpire,
  onError,
}) {
  const { theme } = useTheme();

  if (!SITE_KEY) {
    return (
      <div
        id={id}
        className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
      >
        Set VITE_TURNSTILE_SITE_KEY to enable verification.
      </div>
    );
  }

  return (
    <div id={id} className="flex justify-center min-h-[65px]">
      <Turnstile
        key={`${id}-${theme}`}
        ref={ref}
        siteKey={SITE_KEY}
        options={{
          theme: theme === "dark" ? "dark" : "light",
          size: "flexible",
        }}
        onSuccess={(tok) => onToken?.(tok)}
        onExpire={() => {
          onToken?.("");
          onExpire?.();
        }}
        onError={() => {
          onToken?.("");
          onError?.();
        }}
      />
    </div>
  );
}
