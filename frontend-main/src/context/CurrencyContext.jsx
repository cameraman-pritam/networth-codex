import { useEffect, useState } from "react";
import { CURRENCIES, CurrencyContext } from "./useCurrency";

const KEY = "networth-currency";

export function CurrencyProvider({ children }) {
  const [currencyCode, setCurrencyCode] = useState(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && CURRENCIES.some((c) => c.code === saved)) return saved;
    } catch {}
    return "INR";
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, currencyCode);
    } catch {}
  }, [currencyCode]);

  const currency =
    CURRENCIES.find((c) => c.code === currencyCode) ?? CURRENCIES[0];

  function formatAmount(amt, opts = {}) {
    const { showSign = false, decimals = 2 } = opts;
    const val = amt * currency.rateFromUsd;
    const txt = Math.abs(val).toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    const sign = val < 0 ? "−" : showSign && val > 0 ? "+" : "";
    return `${sign}${currency.symbol}${txt}`;
  }

  return (
    <CurrencyContext
      value={{
        currency,
        currencyCode,
        setCurrencyCode,
        currencies: CURRENCIES,
        formatAmount,
      }}
    >
      {children}
    </CurrencyContext>
  );
}
