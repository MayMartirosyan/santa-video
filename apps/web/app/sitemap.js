import { LOCALES } from '@/i18n/config';
import { absoluteUrl } from '@/lib/seo';

// /sitemap.xml — только публичные страницы. Страницы заказов личные и в sitemap не попадают.
export default function sitemap() {
  const languages = {
    ...Object.fromEntries(LOCALES.map((l) => [l, absoluteUrl(`/${l}`)])),
    'x-default': absoluteUrl('/'),
  };
  return LOCALES.map((l) => ({
    url: absoluteUrl(`/${l}`),
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: l === 'ru' ? 1 : 0.9,
    alternates: { languages },
  }));
}
