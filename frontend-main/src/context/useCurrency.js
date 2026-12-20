import { createContext, useContext } from "react";

export const CURRENCIES = [
  { code: "INR", symbol: "₹", label: "INR (₹)", rateFromUsd: 84 },
  { code: "USD", symbol: "$", label: "USD ($)", rateFromUsd: 1 },
  { code: "EUR", symbol: "€", label: "EUR (€)", rateFromUsd: 0.92 },
  { code: "GBP", symbol: "£", label: "GBP (£)", rateFromUsd: 0.79 },
  { code: "SGD", symbol: "S$", label: "SGD (S$)", rateFromUsd: 1.34 },
];

export const CurrencyContext = createContext(null);

export function useCurrency() {
  const cur = useContext(CurrencyContext);
  if (!cur) throw new Error("useCurrency must be used inside CurrencyProvider");
  return cur;
}
