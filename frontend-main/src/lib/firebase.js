import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseReady = Boolean(cfg.apiKey && cfg.projectId && cfg.appId);
export const app = firebaseReady ? initializeApp(cfg) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "https://networth-api.networth-codex.workers.dev"
).replace(/\/+$/, "");

export async function verifyTurnstileToken(token) {
  if (!token) return { ok: false, error: "Please complete verification." };
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/verify-turnstile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return { ok: false, error: "Verification failed. Please try again." };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Verification service unreachable. Please try again.",
    };
  }
}

export async function proposeFromNote(text) {
  const res = await fetch(`${API_BASE_URL}/api/networth/ai-propose`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: text,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error("Could not parse note right now.");
  return data;
}

export async function chatWithManny(payload) {
  const res = await fetch(`${API_BASE_URL}/api/networth/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new Error("Manny is unreachable right now.");
  }
  return data;
}
