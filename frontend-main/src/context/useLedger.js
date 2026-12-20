import { createContext, useContext } from "react";

export const LedgerContext = createContext(null);

export function useLedger() {
  const cur = useContext(LedgerContext);
  if (!cur) throw new Error("useLedger must be used inside LedgerProvider");
  return cur;
}
