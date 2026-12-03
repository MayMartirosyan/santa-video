'use client';

import { createContext, useContext } from 'react';

const I18nContext = createContext({ locale: 'ru', t: {} });

export function I18nProvider({ locale, dict, children }) {
  return <I18nContext.Provider value={{ locale, t: dict }}>{children}</I18nContext.Provider>;
}

/** const { t, locale } = useI18n(); t.hero.cta */
export const useI18n = () => useContext(I18nContext);
