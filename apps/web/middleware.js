import { NextResponse } from 'next/server';

const LOCALES = ['hy', 'ru', 'en'];
const DEFAULT_LOCALE = process.env.NEXT_PUBLIC_DEFAULT_LOCALE || 'ru';

function detectLocale(req) {
  const cookie = req.cookies.get('NEXT_LOCALE')?.value;
  if (LOCALES.includes(cookie)) return cookie;
  const header = req.headers.get('accept-language') || '';
  for (const part of header.split(',')) {
    const lang = part.split(';')[0].trim().slice(0, 2).toLowerCase();
    if (LOCALES.includes(lang)) return lang;
  }
  return DEFAULT_LOCALE;
}

/**
 * /                       → /ru  (или язык из cookie / браузера)
 * /orders/arsen-from-santa → /ru/orders/arsen-from-santa
 */
export function middleware(req) {
  const { pathname } = req.nextUrl;
  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = `/${detectLocale(req)}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // не трогаем API, медиа, админку, служебные файлы Next и статику
  matcher: ['/((?!api|media|admin|_next|favicon.ico|.*\\..*).*)'],
};
