import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createT,
  DEFAULT_LOCALE,
  getActiveLocale,
  setActiveLocale,
  translate,
  type Locale,
  type TranslateParams,
} from '@/lib/i18n';

type I18nContextValue = {
  locale: Locale;
  t: (key: string, params?: TranslateParams) => string;
};

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  t: (key, params) => translate(DEFAULT_LOCALE, key, params),
});

export function I18nProvider({ locale = DEFAULT_LOCALE, children }: { locale?: Locale; children: ReactNode }) {

  const [appliedLocale, setAppliedLocale] = useState(getActiveLocale);
  useLayoutEffect(() => {
    setActiveLocale(locale);
    setAppliedLocale(locale);
  }, [locale]);

  const value = useMemo(
    () => ({
      locale: appliedLocale,
      t: createT(appliedLocale),
    }),
    [appliedLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Pass forcedLocale during onboarding before settings are saved. */
export function useTranslation(forcedLocale?: Locale) {
  const ctx = useContext(I18nContext);
  if (forcedLocale && forcedLocale !== ctx.locale) {
    return {
      locale: forcedLocale,
      t: createT(forcedLocale),
    };
  }
  return ctx;
}
