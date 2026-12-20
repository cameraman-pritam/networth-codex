import Icon from "./Icon";

export default function CaptchaSlot({ id = "captcha-slot" }) {
  return (
    <div
      id={id}
      className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
      role="region"
      aria-label="Security verification widget placeholder"
    >
      <div className="flex items-center gap-gutter-sm min-w-0">
        <span className="w-6 h-6 rounded border-2 border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface flex items-center justify-center shrink-0">
          <Icon
            name="shield"
            className="text-[14px] text-light-primary dark:text-dark-primary"
          />
        </span>
        <div className="min-w-0">
          <p className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
            Human Verification
          </p>
          <p className="font-body text-[11px] leading-tight text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Turnstile / App Check mounts here on live auth
          </p>
        </div>
      </div>

      <div className="flex flex-col items-end shrink-0">
        <span className="font-mono text-[10px] tracking-wide uppercase text-light-primary dark:text-dark-primary">
          Protected
        </span>
        <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Privacy &bull; Terms
        </span>
      </div>
    </div>
  );
}
