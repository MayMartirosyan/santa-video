import { SITE_URL } from '@/lib/seo';

// /robots.txt
// Страницы заказов НЕ запрещены здесь специально: на них стоит noindex,
// и поисковику нужно зайти на страницу, чтобы этот noindex увидеть.
export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/api/', '/media/', '/*/checkout/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
