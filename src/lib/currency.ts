"use client";

export const CURRENCY_OPTIONS = [
  { code: "PHP", label: "Philippine Peso (PHP)", symbol: "₱", locale: "en-PH" },
  { code: "USD", label: "US Dollar (USD)", symbol: "$", locale: "en-US" },
  { code: "EUR", label: "Euro (EUR)", symbol: "€", locale: "en-IE" },
  { code: "GBP", label: "British Pound (GBP)", symbol: "£", locale: "en-GB" },
  { code: "SGD", label: "Singapore Dollar (SGD)", symbol: "S$", locale: "en-SG" },
  { code: "AUD", label: "Australian Dollar (AUD)", symbol: "A$", locale: "en-AU" },
  { code: "JPY", label: "Japanese Yen (JPY)", symbol: "¥", locale: "ja-JP" },
] as const;

export type CurrencyCode = (typeof CURRENCY_OPTIONS)[number]["code"];

const STORAGE_KEY = "peoplehub.currency";
const DEFAULT_CURRENCY: CurrencyCode = "PHP";

const REGION_TO_CURRENCY: Record<string, CurrencyCode> = {
  PH: "PHP",
  US: "USD",
  GB: "GBP",
  SG: "SGD",
  AU: "AUD",
  JP: "JPY",
  IE: "EUR",
  DE: "EUR",
  FR: "EUR",
  ES: "EUR",
  IT: "EUR",
  NL: "EUR",
  PT: "EUR",
  BE: "EUR",
  AT: "EUR",
  FI: "EUR",
  GR: "EUR",
};

function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === "string" && CURRENCY_OPTIONS.some((c) => c.code === value);
}

function detectCurrency(): CurrencyCode {
  if (typeof navigator === "undefined") return DEFAULT_CURRENCY;
  const locales = [navigator.language, ...(navigator.languages ?? [])].filter(Boolean);
  for (const locale of locales) {
    const parts = locale.replace("_", "-").split("-");
    const region = parts.length > 1 ? parts[parts.length - 1].toUpperCase() : "";
    if (region && REGION_TO_CURRENCY[region]) return REGION_TO_CURRENCY[region];
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === "Asia/Manila") return "PHP";
    if (tz.startsWith("America/")) return "USD";
    if (tz.startsWith("Europe/")) return "EUR";
    if (tz === "Asia/Singapore") return "SGD";
    if (tz.startsWith("Australia/")) return "AUD";
    if (tz === "Asia/Tokyo") return "JPY";
  } catch {
    // ignore
  }
  return DEFAULT_CURRENCY;
}

let currentCurrency: CurrencyCode = DEFAULT_CURRENCY;
let initialized = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function initCurrency(): CurrencyCode {
  if (initialized || typeof window === "undefined") return currentCurrency;
  initialized = true;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (isCurrencyCode(stored)) {
    currentCurrency = stored;
  } else {
    currentCurrency = detectCurrency();
    window.localStorage.setItem(STORAGE_KEY, currentCurrency);
  }
  return currentCurrency;
}

export function getCurrency(): CurrencyCode {
  if (typeof window !== "undefined" && !initialized) initCurrency();
  return currentCurrency;
}

export function setCurrency(code: CurrencyCode) {
  if (!isCurrencyCode(code)) return;
  if (typeof window !== "undefined" && !initialized) initCurrency();
  if (currentCurrency === code) return;
  currentCurrency = code;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, code);
  }
  notify();
}

export function subscribeCurrency(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCurrencyOption(code: CurrencyCode = getCurrency()) {
  return CURRENCY_OPTIONS.find((c) => c.code === code) ?? CURRENCY_OPTIONS[0];
}

export function formatMoney(value: number, code: CurrencyCode = getCurrency()) {
  const option = getCurrencyOption(code);
  return new Intl.NumberFormat(option.locale, {
    style: "currency",
    currency: option.code,
    maximumFractionDigits: option.code === "JPY" ? 0 : 2,
  }).format(value);
}
