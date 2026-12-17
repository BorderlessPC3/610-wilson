import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { auth, db } from "./firebase";

export type EntitlementInfo = {
  premium: boolean;
  /** Quem já tem a Área VIP vê qualquer resultado sem pagar os R$ 7,90. */
  vip: boolean;
  oneShotSessionIds: string[];
  source: "seed" | "firestore" | "none";
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  entitlement: EntitlementInfo;
  refreshEntitlement: () => Promise<void>;
  register: (email: string, password: string, name: string, city: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_EMAIL = (import.meta.env.VITE_DEMO_EMAIL ?? "demo@quizintelligence.app").toLowerCase();
const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL ?? "admin@quizintelligence.app").toLowerCase();

async function loadEntitlement(user: User): Promise<EntitlementInfo> {
  if (user.email?.toLowerCase() === DEMO_EMAIL) {
    return { premium: true, vip: false, oneShotSessionIds: [], source: "seed" };
  }
  let vip = false;
  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));
    vip = userSnap.data()?.vipAccepted === true;
  } catch {
    // rules may deny; treat as not VIP
  }
  try {
    const snap = await getDoc(doc(db, "entitlements", user.uid));
    if (snap.exists()) {
      const data = snap.data() as {
        premiumActive?: boolean;
        oneShotSessionIds?: string[];
      };
      return {
        premium: Boolean(data.premiumActive),
        vip,
        oneShotSessionIds: data.oneShotSessionIds ?? [],
        source: "firestore",
      };
    }
  } catch {
    // rules may deny; treat as free
  }
  return { premium: false, vip, oneShotSessionIds: [], source: "none" };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [entitlement, setEntitlement] = useState<EntitlementInfo>({
    premium: false,
    vip: false,
    oneShotSessionIds: [],
    source: "none",
  });

  const refreshEntitlement = async () => {
    if (!auth.currentUser) {
      setEntitlement({ premium: false, vip: false, oneShotSessionIds: [], source: "none" });
      return;
    }
    setEntitlement(await loadEntitlement(auth.currentUser));
  };

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const token = await u.getIdTokenResult();
        const emailAdmin = u.email?.toLowerCase() === ADMIN_EMAIL;
        setIsAdmin(token.claims.admin === true || emailAdmin);
        setEntitlement(await loadEntitlement(u));
      } else {
        setIsAdmin(false);
        setEntitlement({ premium: false, vip: false, oneShotSessionIds: [], source: "none" });
      }
      setLoading(false);
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAdmin,
      entitlement,
      refreshEntitlement,
      async register(email, password, name, city) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
        await setDoc(doc(db, "users", cred.user.uid), {
          email,
          displayName: name,
          city: city.trim(),
          createdAt: new Date().toISOString(),
          role: "user",
        });
      },
      async login(email, password) {
        await signInWithEmailAndPassword(auth, email, password);
      },
      async logout() {
        await signOut(auth);
      },
      async resetPassword(email) {
        await sendPasswordResetEmail(auth, email);
      },
    }),
    [user, loading, isAdmin, entitlement],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}

export function canAccessReport(
  entitlement: EntitlementInfo,
  sessionId: string,
  ownerKey?: string | null,
): boolean {
  if (entitlement.premium || entitlement.vip || entitlement.oneShotSessionIds.includes(sessionId)) {
    return true;
  }
  if (!ownerKey) return false;
  try {
    const raw = localStorage.getItem("qi.oneshot.v1");
    const store = raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
    return (store[ownerKey] ?? []).includes(sessionId);
  } catch {
    return false;
  }
}
