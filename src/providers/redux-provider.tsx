"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Provider } from "react-redux";
import { makeStore, type AppStore } from "@/store";
import { hydrateCart } from "@/store/cart-slice";

export function ReduxProvider({ children }: { children: ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = makeStore();
  }

  useLayoutEffect(() => {
    // Re-sync from localStorage after mount (covers HMR / late storage writes)
    storeRef.current?.dispatch(hydrateCart());
  }, []);

  return <Provider store={storeRef.current}>{children}</Provider>;
}
