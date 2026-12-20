import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export function subEntries(uid, onData, onErr) {
  if (!db || !uid) return () => {};
  const q = query(
    collection(db, "users", uid, "entries"),
    orderBy("createdAt", "desc"),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    onErr,
  );
}

export async function addEntryDoc(uid, row) {
  if (!db || !uid) return null;
  const ref = await addDoc(collection(db, "users", uid, "entries"), {
    title: row.title,
    meta: row.meta,
    channel: row.channel,
    category: row.category || "Essentials",
    tag: row.tag,
    tagClass: row.tagClass,
    amount: row.amount,
    isCredit: Boolean(row.isCredit),
    dedupeKey: row.dedupeKey || "",
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function removeEntryDoc(uid, id) {
  if (!db || !uid || !id) return;
  await deleteDoc(doc(db, "users", uid, "entries", id));
}

export function subVaults(uid, onData, onErr) {
  if (!db || !uid) return () => {};
  const q = query(
    collection(db, "users", uid, "vaults"),
    orderBy("createdAt", "asc"),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    onErr,
  );
}

export async function addVaultDoc(uid, v) {
  if (!db || !uid) return null;
  const ref = await addDoc(collection(db, "users", uid, "vaults"), {
    name: v.name,
    subtitle: v.subtitle,
    weeklyAmount: v.weeklyAmount ?? null,
    icon: v.icon || "lock",
    iconBoxClass: v.iconBoxClass,
    current: v.current ?? 0,
    target: v.target,
    amountClass: v.amountClass,
    barClass: v.barClass,
    footerLeft: v.footerLeft ?? null,
    gapAmount: v.gapAmount ?? v.target,
    complete: Boolean(v.complete),
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateVaultDoc(uid, id, patch) {
  if (!db || !uid || !id) return;
  await updateDoc(doc(db, "users", uid, "vaults", id), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function removeVaultDoc(uid, id) {
  if (!db || !uid || !id) return;
  await deleteDoc(doc(db, "users", uid, "vaults", id));
}

export async function clearUserData(uid) {
  if (!db || !uid) return;
  const cols = ["entries", "vaults"];
  for (const c of cols) {
    const snap = await getDocs(collection(db, "users", uid, c));
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  }
  await deleteDoc(doc(db, "users", uid, "settings", "preferences")).catch(
    () => {},
  );
}

export async function savePrefsDoc(uid, prefs) {
  if (!db || !uid) return;
  const patch = { updatedAt: serverTimestamp() };
  if (typeof prefs.mask === "boolean") patch.mask = prefs.mask;
  if (typeof prefs.mock === "boolean") patch.mock = prefs.mock;
  if (prefs.currencyCode) patch.currencyCode = prefs.currencyCode;
  if (typeof prefs.balance === "number") patch.balance = prefs.balance;
  if (typeof prefs.balanceMonth === "string")
    patch.balanceMonth = prefs.balanceMonth;

  await setDoc(doc(db, "users", uid, "settings", "preferences"), patch, {
    merge: true,
  });
}

export function subPrefs(uid, onData, onErr) {
  if (!db || !uid) return () => {};
  return onSnapshot(
    doc(db, "users", uid, "settings", "preferences"),
    (snap) => {
      onData(snap.exists() ? snap.data() : null);
    },
    onErr,
  );
}
