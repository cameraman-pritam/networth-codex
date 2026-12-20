import { useCurrency } from "../context/useCurrency";
import Icon from "./Icon";

export default function CurrencySelect({ compact = false }) {
  const { currencyCode, setCurrencyCode, currencies } = useCurrency();

  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Select display currency</span>
      <select
        value={currencyCode}
        onChange={(e) => setCurrencyCode(e.target.value)}
        aria-label="Select display currency"
        className={`no-native-arrow rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-mono text-mono-sm leading-none py-0 cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary transition-colors duration-state-change ${
          compact ? "h-9 pl-gutter-sm pr-8" : "h-10 pl-gutter-md pr-9 w-full"
        }`}
      >
        {currencies.map((c) => (
          <option key={c.code} value={c.code}>
            {c.label}
          </option>
        ))}
      </select>
      <Icon
        name="expand_more"
        className="pointer-events-none absolute right-2 text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
      />
    </label>
  );
}
