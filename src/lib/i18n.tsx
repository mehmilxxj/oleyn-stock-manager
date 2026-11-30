import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import {
  formatCompactMoney,
  formatDate,
  formatMoney,
  formatNumber,
  formatWeekday,
  type Lang,
} from "./format";
import { dictionaries, type TranslationKey } from "./translations";

const STORAGE_KEY = "oleyn.lang";

type I18n = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey) => string;
  /** Picks the English or Bangla version of a data value (names, areas). */
  pick: (english: string, bangla: string) => string;
  money: (value: number) => string;
  compactMoney: (value: number) => string;
  num: (value: number) => string;
  date: (iso: string) => string;
  weekday: (iso: string) => string;
};

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  // Read the saved choice after hydration so server and first client render match.
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "bn" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo<I18n>(
    () => ({
      lang,
      setLang,
      t: (key) => dictionaries[lang][key],
      pick: (english, bangla) => (lang === "bn" ? bangla : english),
      money: (v) => formatMoney(v, lang),
      compactMoney: (v) => formatCompactMoney(v, lang),
      num: (v) => formatNumber(v, lang),
      date: (iso) => formatDate(iso, lang),
      weekday: (iso) => formatWeekday(iso, lang),
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
