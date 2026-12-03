import Header from '@/components/Header';
import Hero from '@/components/Hero';
import { Stats, HowItWorks, Features, Examples, Pricing, Reviews } from '@/components/Sections';
import { ScrollMarquee } from '@/components/Motion';
import OrderForm from '@/components/OrderForm';
import Faq from '@/components/Faq';
import Contact from '@/components/Contact';
import Footer from '@/components/Footer';
import JsonLd from '@/components/JsonLd';
import { getDictionary } from '@/i18n';
import { languageAlternates } from '@/lib/seo';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = getDictionary(locale);
  const image = { url: `/og/${locale}.jpg`, width: 1200, height: 630, alt: t.seo.ogAlt, type: 'image/jpeg' };
  return {
    title: { absolute: t.seo.title },
    description: t.seo.description,
    keywords: t.seo.keywords,
    alternates: { canonical: `/${locale}`, languages: languageAlternates() },
    openGraph: { url: `/${locale}`, title: t.seo.title, description: t.seo.description, images: [image] },
    twitter: { title: t.seo.title, description: t.seo.description, images: [image.url] },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
    },
  };
}

export default async function Home({ params }) {
  const { locale } = await params;
  const t = getDictionary(locale);
  return (
    <>
      <JsonLd t={t} locale={locale} />
      <Header />
      <main id="main">
        <Hero />
        <Stats />
        <ScrollMarquee items={t.marquee} />
        <HowItWorks />
        <Features />
        <Examples />
        <Pricing />
        <Reviews />
        <OrderForm />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
