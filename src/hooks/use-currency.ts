"use client";

import { useSyncExternalStore } from "react";
import {
  CURRENCY_OPTIONS,
  getCurrency,
  initCurrency,
  setCurrency,
  subscribeCurrency,
  type CurrencyCode,
} from "@/lib/currency";

export function useCurrency() {
  const currency = useSyncExternalStore(subscribeCurrency, getCurrency, () => "PHP" as CurrencyCode);
  return {
    currency,
    setCurrency,
    options: CURRENCY_OPTIONS,
    ready: typeof window !== "undefined",
  };
}

export function CurrencyInitializer() {
  // Ensure auto-detect runs on client mount.
  if (typeof window !== "undefined") initCurrency();
  return null;
}
