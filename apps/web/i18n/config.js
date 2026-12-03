export const LOCALES = ['hy', 'ru', 'en'];
export const DEFAULT_LOCALE = process.env.NEXT_PUBLIC_DEFAULT_LOCALE || 'ru';
export const LOCALE_LABELS = { hy: 'ՀԱՅ', ru: 'РУС', en: 'ENG' };
export const isLocale = (l) => LOCALES.includes(l);

/** "Привет, {name}!" + { name: 'Арсен' } → "Привет, Арсен!" */
export const fmt = (str, vars = {}) => String(str).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
