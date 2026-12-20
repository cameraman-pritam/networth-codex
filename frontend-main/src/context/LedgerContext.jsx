import { useEffect, useState } from "react";
import { INITIAL_TRACKER_ENTRIES, INITIAL_VAULTS } from "../data/mockData";
import {
  addEntryDoc,
  addVaultDoc,
  removeEntryDoc,
  savePrefsDoc,
  subEntries,
  subPrefs,
  subVaults,
} from "../lib/firestoreStore";
import { getWasmEngine } from "../lib/wasmEngine";
import { useAuth } from "./useAuth";
import { useCurrency } from "./useCurrency";
import { LedgerContext } from "./useLedger";

export function LedgerProvider({ children }) {
  const { user } = useAuth();
  const { currencyCode, setCurrencyCode } = useCurrency();
  const uid = user?.uid ?? null;

  const [localEntries, setLocalEntries] = useState(INITIAL_TRACKER_ENTRIES);
  const [localVaults, setLocalVaults] = useState(INITIAL_VAULTS);
  const [remoteEntries, setRemoteEntries] = useState([]);
  const [remoteVaults, setRemoteVaults] = useState([]);
  const [mask, setMask] = useState(true);
  const [mock, setMock] = useState(true);
  const [syncErr, setSyncErr] = useState("");
  const [wasmReady, setWasmReady] = useState(false);

  const entries = uid ? remoteEntries : localEntries;
  const vaults = uid ? remoteVaults : localVaults;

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
        if (typeof p.mask === "boolean") setMask(p.mask);
        if (typeof p.mock === "boolean") setMock(p.mock);
        if (p.currencyCode) setCurrencyCode(p.currencyCode);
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
    let cls =
      "bg-light-surface-container-low text-light-on-surface dark:bg-dark-surface-container-high dark:text-dark-on-surface";
    if (ch === "Digital")
      cls =
        "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach";
    else if (ch === "Cash")
      cls =
        "bg-accent-stationery-bg text-accent-stationery dark:bg-mocha-blue/15 dark:text-mocha-blue";
    else if (ch === "Split")
      cls =
        "bg-accent-leisure-bg text-accent-leisure dark:bg-mocha-mauve/15 dark:text-mocha-mauve";
    else if (ch === "Refund")
      cls =
        "bg-success-bg text-success dark:bg-mocha-green/15 dark:text-mocha-green";

    const row = {
      id: `t-${Date.now()}`,
      title,
      meta: `${ch} • Added just now`,
      channel: ch,
      tag: credit ? "Refund" : `${ch} • Logged`,
      tagClass: cls,
      amount: raw.amount,
      isCredit: credit,
      dedupeKey: `k-${Date.now()}`,
    };

    if (uid) {
      await addEntryDoc(uid, row);
    } else {
      setLocalEntries((prev) => [row, ...prev]);
    }
  }

  async function deleteEntry(id) {
    if (uid) {
      await removeEntryDoc(uid, id);
    } else {
      setLocalEntries((prev) => prev.filter((x) => x.id !== id));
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
      setLocalVaults((prev) => [...prev, row]);
    }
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
        mask,
        mock,
        syncErr: uid ? syncErr : "",
        wasmReady,
        synced: Boolean(uid),
        addEntry,
        deleteEntry,
        addVault,
        updatePrefs,
      }}
    >
      {children}
    </LedgerContext>
  );
}
