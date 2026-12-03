// Тарифы и цены — общие для сайта и API (сервер берёт сумму отсюда, а не из запроса).
export const LOCALES = ['hy', 'ru', 'en'];

export const LOCALE_CURRENCY = { hy: 'AMD', ru: 'RUB', en: 'USD' };

export const PLANS = {
  classic: { prices: { AMD: 9900, RUB: 2900, USD: 29 } },
  magic: { prices: { AMD: 15900, RUB: 4900, USD: 49 }, featured: true },
  premium: { prices: { AMD: 24900, RUB: 7900, USD: 79 } },
};

export const PLAN_IDS = Object.keys(PLANS);

export function priceFor(plan, locale) {
  const currency = LOCALE_CURRENCY[locale] || 'USD';
  return { amount: PLANS[plan]?.prices[currency] ?? 0, currency };
}

const SYMBOLS = { AMD: '֏', RUB: '₽', USD: '$' };

/**
 * 15900 AMD → "15 900 ֏", 4900 RUB → "4 900 ₽", 49 USD → "$49".
 * Без Intl: в Node и в разных браузерах Intl форматирует по-разному,
 * а это ломает гидратацию React.
 */
export function formatPrice(amount, currency) {
  const n = String(Math.round(Number(amount) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
  if (currency === 'USD') return `$${n.replace(/\u00A0/g, ',')}`;
  return `${n}\u00A0${SYMBOLS[currency] || currency}`;
}
