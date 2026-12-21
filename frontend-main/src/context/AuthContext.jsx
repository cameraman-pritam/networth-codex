import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  isSignInWithEmailLink,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth, firebaseReady } from "../lib/firebase";
import { clearUserData } from "../lib/firestoreStore";
import { AuthContext } from "./useAuth";

const MAIL_KEY = "networth-email-for-signin";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!firebaseReady);

  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setReady(true);
    });
  }, []);

  async function loginWithPassword(email, password) {
    if (!auth) throw new Error("Firebase is not configured.");
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function signupWithPassword(fullName, email, password) {
    if (!auth) throw new Error("Firebase is not configured.");
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (fullName.trim()) {
      await updateProfile(cred.user, { displayName: fullName.trim() });
    }
    return cred;
  }

  async function sendEmailLink(email, redirectPath = "/auth") {
    if (!auth) throw new Error("Firebase is not configured.");
    const url = `${window.location.origin}${redirectPath}`;
    await sendSignInLinkToEmail(auth, email, { url, handleCodeInApp: true });
    try {
      localStorage.setItem(MAIL_KEY, email);
    } catch {}
  }

  async function completeEmailLink(emailOverride = "") {
    if (!auth) return null;
    const href = window.location.href;
    if (!isSignInWithEmailLink(auth, href)) return null;
    let em = emailOverride.trim();
    if (!em) {
      try {
        em = localStorage.getItem(MAIL_KEY) || "";
      } catch {}
    }
    if (!em) return { needsEmail: true };
    const cred = await signInWithEmailLink(auth, em, href);
    try {
      localStorage.removeItem(MAIL_KEY);
    } catch {}
    return { user: cred.user };
  }

  async function logout() {
    if (!auth) return;
    await signOut(auth);
  }

  async function saveProfileName(fullName) {
    if (!auth?.currentUser) throw new Error("Not signed in.");
    await updateProfile(auth.currentUser, { displayName: fullName.trim() });
    setUser({ ...auth.currentUser });
  }

  async function deleteAccount(password = "") {
    if (!auth?.currentUser) throw new Error("Not signed in.");
    const cur = auth.currentUser;
    if (password && cur.email) {
      const cred = EmailAuthProvider.credential(cur.email, password);
      await reauthenticateWithCredential(cur, cred);
    }
    await clearUserData(cur.uid);
    await deleteUser(cur);
  }

  return (
    <AuthContext
      value={{
        user,
        ready,
        firebaseReady,
        loginWithPassword,
        signupWithPassword,
        sendEmailLink,
        completeEmailLink,
        logout,
        saveProfileName,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext>
  );
}
