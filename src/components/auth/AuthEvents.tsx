"use client";
import { useEffect } from "react";
import { setUnauthenticatedHandler } from "@/lib/client/api";

/** Bila API menjawab 401 (sesi habis) di mana pun, kembali ke halaman masuk dan ingat tujuan semula. */
export function AuthEvents() {
  useEffect(() => {
    setUnauthenticatedHandler(() => {
      if (window.location.pathname === "/") return;
      window.location.assign(`/?reason=expired&next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    });
    return () => setUnauthenticatedHandler(null);
  }, []);
  return null;
}
