import { createContext, useContext } from "react";

export const AuthContext = createContext(null);

export function useAuth() {
  const cur = useContext(AuthContext);
  if (!cur) throw new Error("useAuth must be used inside AuthProvider");
  return cur;
}
