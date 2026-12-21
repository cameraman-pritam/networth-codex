import { useEffect, useState } from "react";
import { INITIAL_TRACKER_ENTRIES, INITIAL_VAULTS } from "../data/mockData";
import { inferCategory } from "../lib/categories";
import {
  addEntryDoc,
  addVaultDoc,
  removeEntryDoc,
  removeVaultDoc,
  savePrefsDoc,
  subEntries,
  subPrefs,
  subVaults,
  updateVaultDoc,
} from "../lib/firestoreStore";
import { getWasmEngine } from "../lib/wasmEngine";
import { useAuth } from "./useAuth";
import { useCurrency } from "./useCurrency";
import { LedgerContext } from "./useLedger";

const BAL_KEY = "networth-balance";
const BAL_MONTH_KEY = "networth-balance-month";
const DEMO_ENTRIES_KEY = "networth-demo-entries";
const DEMO_VAULTS_KEY = "networth-demo-vaults";
const DEMO_DEFAULT_BAL = 435.7;

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return fallback;
}

function getCurMonthInfo() {
  const d = new Date();
  const y = d.getFullYear();
  const m = d.getMonth();
  const monthKey = `${y}-${String(m + 1).padStart(2, "0")}`;
  const monthLabel = d.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
  const totalDays = new Date(y, m + 1, 0).getDate();
  const daysLeft = Math.max(1, totalDays - d.getDate() + 1);
  return { monthKey, monthLabel, daysLeft };
}

export function LedgerProvider({ children }) {
  const { user, ready: authReady } = useAuth();
  const { currencyCode, setCurrencyCode } = useCurrency();
  const uid = user?.uid ?? null;
  const { monthKey, monthLabel, daysLeft } = getCurMonthInfo();

  const [localEntries, setLocalEntries] = useState(() =>
    readJson(DEMO_ENTRIES_KEY, INITIAL_TRACKER_ENTRIES),
  );
  const [localVaults, setLocalVaults] = useState(() =>
    readJson(DEMO_VAULTS_KEY, INITIAL_VAULTS),
  );
  const [remoteEntries, setRemoteEntries] = useState([]);
  const [remoteVaults, setRemoteVaults] = useState([]);
  const [localBal, setLocalBal] = useState(() => {
    try {
      const raw = localStorage.getItem(BAL_KEY);
      if (raw !== null) {
        const n = Number.parseFloat(raw);
        if (!Number.isNaN(n) && n >= 0) return n;
      }
    } catch {}
    return DEMO_DEFAULT_BAL;
  });
  const [localBalMonth, setLocalBalMonth] = useState(() => {
    try {
      return localStorage.getItem(BAL_MONTH_KEY) || monthKey;
    } catch {}
    return monthKey;
  });
  const [remoteBal, setRemoteBal] = useState(null);
  const [remoteBalMonth, setRemoteBalMonth] = useState("");
  const [prefsUid, setPrefsUid] = useState(null);
  const [balModalOpen, setBalModalOpen] = useState(false);
  const [dismissKey, setDismissKey] = useState("");
  const [mask, setMask] = useState(true);
  const [mock, setMock] = useState(true);
  const [syncErr, setSyncErr] = useState("");
  const [wasmReady, setWasmReady] = useState(false);

  const entries = !authReady ? [] : uid ? remoteEntries : localEntries;
  const vaults = !authReady ? [] : uid ? remoteVaults : localVaults;
  const balance = !authReady ? null : uid ? remoteBal : localBal;
  const balanceMonth = !authReady ? "" : uid ? remoteBalMonth : localBalMonth;
  const prefsReady = authReady && (!uid || prefsUid === uid);
  const promptKey = `${uid || "anon"}:${monthKey}`;
  const needsBalance =
    prefsReady && (balance === null || balanceMonth !== monthKey);
  const showBalancePrompt =
    balModalOpen || (needsBalance && dismissKey !== promptKey);

  const vaultTotal = vaults.reduce((s, v) => s + (v.current || 0), 0);
  const netSpend = entries.reduce(
    (s, r) => s + (r.isCredit ? -(r.amount || 0) : r.amount || 0),
    0,
  );
  const availBalance = balance !== null ? balance - netSpend : null;
  const spendablePool =
    availBalance !== null ? Math.max(0, availBalance - vaultTotal) : null;
  const dailyPace =
    spendablePool !== null
      ? daysLeft > 0
        ? spendablePool / daysLeft
        : spendablePool
      : null;

  useEffect(() => {
    let alive = true;
    getWasmEngine()
      .then(() => {
        if (alive) setWasmReady(true);
      })
      .catch(() => {
        if (alive) setWasmReady(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!uid) return undefined;

    const onErr = (e) => setSyncErr(e?.message || "Firestore sync failed.");
    const u1 = subEntries(
      uid,
      (rows) => {
        setSyncErr("");
        setRemoteEntries(rows);
      },
      onErr,
    );
    const u2 = subVaults(
      uid,
      (rows) => {
        setSyncErr("");
        setRemoteVaults(rows);
      },
      onErr,
    );
    const u3 = subPrefs(
      uid,
      (p) => {
        if (p) {
          if (typeof p.mask === "boolean") setMask(p.mask);
          if (typeof p.mock === "boolean") setMock(p.mock);
          if (p.currencyCode) setCurrencyCode(p.currencyCode);
          if (typeof p.balance === "number") setRemoteBal(p.balance);
          else setRemoteBal(null);
          if (typeof p.balanceMonth === "string")
            setRemoteBalMonth(p.balanceMonth);
          else setRemoteBalMonth("");
        } else {
          setRemoteBal(null);
          setRemoteBalMonth("");
        }
        setPrefsUid(uid);
      },
      onErr,
    );

    return () => {
      u1();
      u2();
      u3();
    };
  }, [uid, setCurrencyCode]);

  async function addEntry(raw) {
    let title = raw.title.trim();
    if (mask) {
      try {
        const eng = await getWasmEngine();
        const san = eng.sanitizeNote(title);
        if (san.clean_text) title = san.clean_text;
      } catch {
        // fallback if wasm unavailable
      }
    }

    const ch = raw.channel;
    const credit = ch === "Refund";
    const cat = credit
      ? "Refund"
      : raw.category && raw.category !== "Auto"
        ? raw.category
        : inferCategory(title, ch);

    let cls =
      "bg-light-surface-container-low text-light-on-surface dark:bg-dark-surface-container-high dark:text-dark-on-surface";
    if (cat === "Food")
      cls =
        "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach";
    else if (cat === "Study")
      cls =
        "bg-accent-stationery-bg text-accent-stationery dark:bg-mocha-blue/15 dark:text-mocha-blue";
    else if (cat === "Leisure")
      cls =
        "bg-accent-leisure-bg text-accent-leisure dark:bg-mocha-mauve/15 dark:text-mocha-mauve";
    else if (cat === "Transit")
      cls =
        "bg-accent-transport-bg text-accent-transport dark:bg-mocha-pink/15 dark:text-mocha-pink";
    else if (cat === "Refund")
      cls =
        "bg-success-bg text-success dark:bg-mocha-green/15 dark:text-mocha-green";
    else
      cls =
        "bg-light-secondary-container text-light-on-secondary-container dark:bg-mocha-teal/15 dark:text-mocha-teal";

    const row = {
      id: `t-${Date.now()}`,
      title,
      meta: `${ch} • Added just now`,
      channel: ch,
      category: cat,
      tag: credit ? "Refund" : `${cat} • ${ch}`,
      tagClass: cls,
      amount: raw.amount,
      isCredit: credit,
      dedupeKey: `k-${Date.now()}`,
    };

    if (uid) {
      await addEntryDoc(uid, row);
    } else {
      setLocalEntries((prev) => {
        const next = [row, ...prev];
        try {
          localStorage.setItem(DEMO_ENTRIES_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  }

  async function deleteEntry(id) {
    if (uid) {
      await removeEntryDoc(uid, id);
    } else {
      setLocalEntries((prev) => {
        const next = prev.filter((x) => x.id !== id);
        try {
          localStorage.setItem(DEMO_ENTRIES_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  }

  async function addVault(raw) {
    const row = {
      id: `v-${Date.now()}`,
      name: raw.name.trim(),
      subtitle: "Weekly auto-lock enabled",
      weeklyAmount: raw.weeklyAmount,
      icon: "lock",
      iconBoxClass:
        "bg-light-secondary-container text-light-on-secondary-container dark:bg-mocha-mauve/15 dark:text-mocha-mauve",
      current: 0,
      target: raw.target,
      amountClass: "text-light-primary dark:text-mocha-mauve",
      barClass:
        "bg-light-primary dark:bg-gradient-to-r dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-pink",
      footerLeft: "24-hour unlock cooldown active",
      gapAmount: raw.target,
      complete: false,
    };

    if (uid) {
      await addVaultDoc(uid, row);
    } else {
      setLocalVaults((prev) => {
        const next = [...prev, row];
        try {
          localStorage.setItem(DEMO_VAULTS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  }

  function buildVaultPatch(v, nextCur) {
    const clamped = Math.max(0, nextCur);
    const done = clamped >= v.target;
    return {
      current: clamped,
      gapAmount: Math.max(0, v.target - clamped),
      complete: done,
      icon: done ? "verified" : "lock",
      iconBoxClass: done
        ? "bg-success-bg text-success dark:bg-mocha-green/15 dark:text-mocha-green"
        : "bg-light-secondary-container text-light-on-secondary-container dark:bg-mocha-mauve/15 dark:text-mocha-mauve",
      amountClass: done
        ? "text-success dark:text-mocha-green"
        : "text-light-primary dark:text-mocha-mauve",
      barClass: done
        ? "bg-success dark:bg-mocha-green"
        : "bg-light-primary dark:bg-gradient-to-r dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-pink",
      subtitle: done
        ? "Goal reached • Unlocked"
        : v.weeklyAmount
          ? "Weekly auto-lock enabled"
          : "Savings vault active",
      footerLeft: done ? null : "24-hour unlock cooldown active",
    };
  }

  async function depositVault(id, usdAmt) {
    const v = vaults.find((x) => x.id === id);
    if (!v || usdAmt <= 0) return;
    const patch = buildVaultPatch(v, (v.current || 0) + usdAmt);
    if (uid) {
      await updateVaultDoc(uid, id, patch);
    } else {
      setLocalVaults((prev) => {
        const next = prev.map((x) => (x.id === id ? { ...x, ...patch } : x));
        try {
          localStorage.setItem(DEMO_VAULTS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  }

  async function withdrawVault(id, usdAmt) {
    const v = vaults.find((x) => x.id === id);
    if (!v || usdAmt <= 0) return;
    const patch = buildVaultPatch(v, (v.current || 0) - usdAmt);
    if (uid) {
      await updateVaultDoc(uid, id, patch);
    } else {
      setLocalVaults((prev) => {
        const next = prev.map((x) => (x.id === id ? { ...x, ...patch } : x));
        try {
          localStorage.setItem(DEMO_VAULTS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  }

  async function deleteVault(id) {
    if (uid) {
      await removeVaultDoc(uid, id);
    } else {
      setLocalVaults((prev) => {
        const next = prev.filter((x) => x.id !== id);
        try {
          localStorage.setItem(DEMO_VAULTS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  }

  function resetDemo() {
    setLocalEntries(INITIAL_TRACKER_ENTRIES);
    setLocalVaults(INITIAL_VAULTS);
    setLocalBal(DEMO_DEFAULT_BAL);
    setLocalBalMonth(monthKey);
    try {
      localStorage.removeItem(DEMO_ENTRIES_KEY);
      localStorage.removeItem(DEMO_VAULTS_KEY);
      localStorage.removeItem(BAL_KEY);
      localStorage.removeItem(BAL_MONTH_KEY);
    } catch {}
  }

  async function saveBalance(usdAmt) {
    if (uid) {
      await savePrefsDoc(uid, {
        balance: usdAmt,
        balanceMonth: monthKey,
        currencyCode,
      });
      setRemoteBal(usdAmt);
      setRemoteBalMonth(monthKey);
    } else {
      setLocalBal(usdAmt);
      setLocalBalMonth(monthKey);
      try {
        localStorage.setItem(BAL_KEY, String(usdAmt));
        localStorage.setItem(BAL_MONTH_KEY, monthKey);
      } catch {}
    }
    setBalModalOpen(false);
    setDismissKey("");
  }

  function openBalancePrompt() {
    setBalModalOpen(true);
  }

  function dismissBalancePrompt() {
    setBalModalOpen(false);
    if (needsBalance) setDismissKey(promptKey);
  }

  async function updatePrefs(next) {
    if (typeof next.mask === "boolean") setMask(next.mask);
    if (typeof next.mock === "boolean") setMock(next.mock);
    if (uid) {
      await savePrefsDoc(uid, {
        mask: next.mask ?? mask,
        mock: next.mock ?? mock,
        currencyCode: next.currencyCode ?? currencyCode,
      });
    }
  }

  return (
    <LedgerContext
      value={{
        entries,
        vaults,
        vaultTotal,
        balance,
        balanceMonth,
        monthKey,
        monthLabel,
        daysLeft,
        netSpend,
        availBalance,
        spendablePool,
        dailyPace,
        needsBalance,
        showBalancePrompt,
        mask,
        mock,
        syncErr: uid ? syncErr : "",
        wasmReady,
        synced: Boolean(uid),
        addEntry,
        deleteEntry,
        addVault,
        depositVault,
        withdrawVault,
        deleteVault,
        saveBalance,
        openBalancePrompt,
        dismissBalancePrompt,
        resetDemo,
        updatePrefs,
      }}
    >
      {children}
    </LedgerContext>
  );
}
