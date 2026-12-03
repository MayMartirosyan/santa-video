import { notFound } from 'next/navigation';
import { Unbounded, Manrope, Noto_Sans_Armenian } from 'next/font/google';
import SmoothScroll from '@/components/SmoothScroll';
import Background from '@/components/Background';
import { ScrollProgress } from '@/components/Motion';
import { I18nProvider } from '@/i18n/I18nProvider';
import { getDictionary } from '@/i18n';
import { LOCALES, isLocale } from '@/i18n/config';
import { SITE_URL, SITE_NAME, OG_LOCALE } from '@/lib/seo';
import 'lenis/dist/lenis.css';
import '../globals.css';

const display = Unbounded({ subsets: ['latin', 'cyrillic'], variable: '--font-display', weight: ['400', '600', '800'], display: 'swap' });
const body = Manrope({ subsets: ['latin', 'cyrillic'], variable: '--font-body', display: 'swap' });
// Unbounded и Manrope без армянского — браузер сам подставит этот шрифт для армянских букв
const armenian = Noto_Sans_Armenian({ subsets: ['armenian'], variable: '--font-arm', weight: ['400', '600', '800'], display: 'swap' });

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#07070c',
  colorScheme: 'dark',
};

// Общие метаданные для всех страниц языка. Заголовок, canonical и hreflang — в каждой странице.
export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = getDictionary(locale);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t.seo.title, template: `%s — ${SITE_NAME}` },
    description: t.seo.description,
    applicationName: SITE_NAME,
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: 'entertainment',
    formatDetection: { telephone: false, email: false, address: false },
    openGraph: {
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      type: 'website',
    },
    twitter: { card: 'summary_large_image' },
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION,
      yandex: process.env.YANDEX_VERIFICATION,
    },
  };
}

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <html lang={locale} className={`${display.variable} ${body.variable} ${armenian.variable}`}>
      <body className={`lang-${locale}`}>
        <a href="#main" className="skip-link">{dict.seo.skip}</a>
        <I18nProvider locale={locale} dict={dict}>
          <SmoothScroll>
            <Background />
            <ScrollProgress />
            {children}
          </SmoothScroll>
        </I18nProvider>
      </body>
    </html>
  );
}
