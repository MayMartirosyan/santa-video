import { notFound } from 'next/navigation';
import { Unbounded, Manrope, Noto_Sans_Armenian } from 'next/font/google';
import SmoothScroll from '@/components/SmoothScroll';
import Background from '@/components/Background';
import { ScrollProgress } from '@/components/Motion';
import { I18nProvider } from '@/i18n/I18nProvider';
import { getDictionary } from '@/i18n';
import { LOCALES, isLocale } from '@/i18n/config';
import 'lenis/dist/lenis.css';
import '../globals.css';

const display = Unbounded({ subsets: ['latin', 'cyrillic'], variable: '--font-display', weight: ['400', '600', '800'] });
const body = Manrope({ subsets: ['latin', 'cyrillic'], variable: '--font-body' });
// Unbounded и Manrope без армянского — браузер сам подставит этот шрифт для армянских букв
const armenian = Noto_Sans_Armenian({ subsets: ['armenian'], variable: '--font-arm', weight: ['400', '600', '800'] });

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = getDictionary(locale);
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
    title: t.meta.title,
    description: t.meta.description,
    openGraph: { title: t.meta.title, description: t.meta.description, type: 'website' },
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])) },
  };
}

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <html lang={locale} className={`${display.variable} ${body.variable} ${armenian.variable}`}>
      <body className={`lang-${locale}`}>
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
