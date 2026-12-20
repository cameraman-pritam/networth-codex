import { createContext, useContext } from "react";

export const ThemeContext = createContext(null);

export function useTheme() {
  const cur = useContext(ThemeContext);
  if (!cur) throw new Error("useTheme must be used inside ThemeProvider");
  return cur;
}
