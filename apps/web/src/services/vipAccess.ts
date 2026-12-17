import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { db } from "./firebase";
import { useAuth } from "./auth";

const KEY = "qi.vipDecision.v1";

export function readVipAccepted(): boolean {
  return localStorage.getItem(KEY) === "accepted";
}

export function writeVipAccepted(value: boolean) {
  if (value) localStorage.setItem(KEY, "accepted");
  else localStorage.removeItem(KEY);
}

export function useVipAccess() {
  const { user } = useAuth();
  const [accepted, setAccepted] = useState(readVipAccepted());
  const [balance, setBalance] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setAccepted(false);
      setBalance(0);
      setReady(true);
      return;
    }
    setReady(false);
    void getDoc(doc(db, "users", user.uid))
      .then((snap) => {
        if (cancelled) return;
        const data = snap.data() ?? {};
        const ok = data.vipAccepted === true;
        setAccepted(ok);
        setBalance(Number(data.vipBalanceReais ?? 0));
        writeVipAccepted(ok);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  return { accepted, balance, ready, setAccepted, setBalance };
}
