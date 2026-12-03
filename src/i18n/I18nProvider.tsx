import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import { en } from "./locales/en";
import { zhCN } from "./locales/zh-CN";
import { zhTW } from "./locales/zh-TW";
import { translateToolDescription } from "./toolDescriptions";

export type AppLocale = "en" | "zh-CN" | "zh-TW";

export const APP_LOCALE_KEY = "app-locale";
export const APP_LOCALES: AppLocale[] = ["en", "zh-CN", "zh-TW"];

const dictionaries: Record<AppLocale, Record<string, string>> = {
  en,
  "zh-CN": zhCN,
  "zh-TW": zhTW
};

const LOCALE_LABEL_KEYS: Record<AppLocale, string> = {
  en: "locale.english",
  "zh-CN": "locale.simplifiedChinese",
  "zh-TW": "locale.traditionalChinese"
};

export function isAppLocale(value: unknown): value is AppLocale {
  return APP_LOCALES.includes(value as AppLocale);
}

export function getStoredAppLocale(): AppLocale {
  try {
    const stored = localStorage.getItem(APP_LOCALE_KEY);
    return isAppLocale(stored) ? stored : "en";
  } catch {
    return "en";
  }
}

export function getDocumentLang(locale: AppLocale): string {
  if (locale === "zh-CN") return "zh-CN";
  if (locale === "zh-TW") return "zh-TW";
  return "en";
}

export function translate(
  locale: AppLocale,
  key: string,
  params?: Record<string, string>
): string {
  const template = dictionaries[locale]?.[key] ?? dictionaries.en[key] ?? key;
  if (!params) return template;
  return Object.entries(params).reduce(
    (text, [name, value]) => text.replaceAll(`{{${name}}}`, value),
    template
  );
}

export function getLocaleLabelKey(locale: AppLocale): string {
  return LOCALE_LABEL_KEYS[locale];
}

export function getCategoryTitleKey(categoryId: string): string {
  return `category.${categoryId}`;
}

export interface I18nContextValue {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  t: (key: string, params?: Record<string, string>) => string;
  tTool: (categoryId: string, toolName: string, fallback: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function applyDocumentLocale(locale: AppLocale) {
  document.documentElement.lang = getDocumentLang(locale);
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>(getStoredAppLocale);

  useEffect(() => {
    applyDocumentLocale(locale);
    try {
      localStorage.setItem(APP_LOCALE_KEY, locale);
    } catch {}
  }, [locale]);

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key, params) => translate(locale, key, params),
      tTool: (categoryId, toolName, fallback) =>
        translateToolDescription(locale, categoryId, toolName, fallback)
    }),
    [locale, setLocale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}
