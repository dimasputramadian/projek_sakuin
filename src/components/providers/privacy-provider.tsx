"use client";

import React, { createContext, useContext, useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface PrivacyContextValue {
  hideBalances: boolean;
  toggleHideBalances: () => Promise<void>;
}

const PrivacyContext = createContext<PrivacyContextValue>({
  hideBalances: false,
  toggleHideBalances: async () => {},
});

export function PrivacyProvider({
  initialHidden,
  userId,
  children,
}: {
  initialHidden: boolean;
  userId: string;
  children: React.ReactNode;
}) {
  const [hideBalances, setHideBalances] = useState(initialHidden);

  async function toggleHideBalances() {
    const next = !hideBalances;
    setHideBalances(next);
    try {
      const supabase = createClient();
      await supabase
        .from("profiles")
        .update({ hide_balances: next })
        .eq("id", userId);
    } catch {
      // Tetap pertahankan state UI lokal jika sinkronisasi gagal sementara
    }
  }

  return (
    <PrivacyContext.Provider value={{ hideBalances, toggleHideBalances }}>
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  return useContext(PrivacyContext);
}
