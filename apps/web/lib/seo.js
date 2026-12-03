import { LOCALES } from '@/i18n/config';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const SITE_NAME = 'SantaVideo';

export const OG_LOCALE = { hy: 'hy_AM', ru: 'ru_RU', en: 'en_US' };

/** hreflang-альтернативы для пути внутри языка: '' → /hy, /ru, /en + x-default */
export function languageAlternates(path = '') {
  return {
    ...Object.fromEntries(LOCALES.map((l) => [l, `/${l}${path}`])),
    'x-default': path ? `/ru${path}` : '/',
  };
}

export const absoluteUrl = (path = '/') => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

/** JSON для <script type="application/ld+json"> без риска закрыть тег */
export const jsonLd = (data) => JSON.stringify(data).replace(/</g, '\\u003c');
