
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export const SUPPORTED_CURRENCIES = [
  "NGN",
  "USD",
  "GBP",
  "EUR",
  "CAD",
  "AUD",
  "GHS",
  "KES",
  "ZAR",
  "XOF",
  "XAF",
  "INR",
  "AED",
  "SAR",
  "JPY",
  "CHF",
  "NZD",
  "SGD",
] as const;

export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

type CurrencyContextType = {
  currency: Currency;
  rates: Record<string, number>;
  isReady: boolean;
  setCurrency: (currency: Currency) => void;
  formatPrice: (amountInNGN: number) => string;
};

const CurrencyContext = createContext<CurrencyContextType | undefined>(
  undefined
);

const STORAGE_KEY = "everything-hair-currency";

const COUNTRY_CURRENCY: Record<string, Currency> = {
  NG: "NGN",
  US: "USD",
  GB: "GBP",
  CA: "CAD",
  AU: "AUD",
  GH: "GHS",
  KE: "KES",
  ZA: "ZAR",
  FR: "EUR",
  DE: "EUR",
  ES: "EUR",
  IT: "EUR",
  NL: "EUR",
  IE: "EUR",
  PT: "EUR",
  BE: "EUR",
  FI: "EUR",
  AT: "EUR",
  GR: "EUR",
  SN: "XOF",
  CI: "XOF",
  BJ: "XOF",
  TG: "XOF",
  NE: "XOF",
  ML: "XOF",
  BF: "XOF",
  CM: "XAF",
  GA: "XAF",
  TD: "XAF",
  CF: "XAF",
  CG: "XAF",
  GQ: "XAF",
  IN: "INR",
  AE: "AED",
  SA: "SAR",
  JP: "JPY",
  CH: "CHF",
  NZ: "NZD",
  SG: "SGD",
};

export function CurrencyProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [currency, setCurrencyState] = useState<Currency>("NGN");

  const [rates, setRates] = useState<Record<string, number>>({
    NGN: 1,
  });

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function initializeCurrency() {
      let savedCurrency: string | null = null;

      try {
        savedCurrency = localStorage.getItem(STORAGE_KEY);
      } catch (error) {
        console.error("Could not read saved currency:", error);
      }

      // Load exchange rates independently of location detection.
      try {
        const ratesResponse = await fetch(
          "https://open.er-api.com/v6/latest/NGN"
        );

        if (!ratesResponse.ok) {
          throw new Error("Exchange-rate request failed");
        }

        const ratesData = await ratesResponse.json();

        if (
          ratesData.result === "success" &&
          ratesData.rates &&
          typeof ratesData.rates === "object"
        ) {
          const validRates: Record<string, number> = {
            NGN: 1,
          };

          for (const [code, rate] of Object.entries(
            ratesData.rates
          )) {
            if (
              typeof rate === "number" &&
              Number.isFinite(rate) &&
              rate > 0
            ) {
              validRates[code] = rate;
            }
          }

          if (!cancelled) {
            setRates(validRates);
          }
        }
      } catch (error) {
        console.error("Could not load exchange rates:", error);
      }

      // Restore the customer's saved preference first.
      if (
        savedCurrency &&
        SUPPORTED_CURRENCIES.includes(savedCurrency as Currency)
      ) {
        if (!cancelled) {
          setCurrencyState(savedCurrency as Currency);
        }
      } else {
        // Otherwise, detect their location.
        try {
          const locationResponse = await fetch(
            "https://ipapi.co/json/"
          );

          if (!locationResponse.ok) {
            throw new Error("Location detection request failed");
          }

          const locationData = await locationResponse.json();

          const countryCode =
            typeof locationData.country_code === "string"
              ? locationData.country_code.toUpperCase()
              : "";

          const detectedCurrency =
            COUNTRY_CURRENCY[countryCode];

          if (detectedCurrency && !cancelled) {
            setCurrencyState(detectedCurrency);
          }
        } catch (error) {
          console.error("Could not detect customer location:", error);
        }
      }

      if (!cancelled) {
        setIsReady(true);
      }
    }

    initializeCurrency();

    return () => {
      cancelled = true;
    };
  }, []);

  const setCurrency = useCallback((nextCurrency: Currency) => {
    setCurrencyState(nextCurrency);

    try {
      localStorage.setItem(STORAGE_KEY, nextCurrency);
    } catch (error) {
      console.error("Could not save currency preference:", error);
    }
  }, []);

  const formatPrice = useCallback(
    (amountInNGN: number) => {
      if (!Number.isFinite(amountInNGN)) {
        return "Price unavailable";
      }

      const exchangeRate = rates[currency];

      // Never display an NGN amount with a foreign currency symbol.
      if (
        currency !== "NGN" &&
        (
          typeof exchangeRate !== "number" ||
          !Number.isFinite(exchangeRate) ||
          exchangeRate <= 0
        )
      ) {
        return "Price unavailable";
      }

      const convertedAmount =
        amountInNGN * (exchangeRate ?? 1);

      const fractionDigits = [
        "NGN",
        "XOF",
        "XAF",
        "JPY",
      ].includes(currency)
        ? 0
        : 2;

      try {
        return new Intl.NumberFormat("en", {
          style: "currency",
          currency,
          maximumFractionDigits: fractionDigits,
        }).format(convertedAmount);
      } catch {
        return `${currency} ${convertedAmount.toFixed(
          fractionDigits
        )}`;
      }
    },
    [currency, rates]
  );

  const value = useMemo(
    () => ({
      currency,
      rates,
      isReady,
      setCurrency,
      formatPrice,
    }),
    [currency, rates, isReady, setCurrency, formatPrice]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);

  if (!context) {
    throw new Error(
      "useCurrency must be used inside CurrencyProvider"
    );
  }

  return context;
}
