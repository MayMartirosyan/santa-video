import Header from '@/components/Header';
import Hero from '@/components/Hero';
import { Stats, HowItWorks, Features, Examples, Pricing, Reviews } from '@/components/Sections';
import { ScrollMarquee } from '@/components/Motion';
import OrderForm from '@/components/OrderForm';
import Faq from '@/components/Faq';
import Contact from '@/components/Contact';
import Footer from '@/components/Footer';
import { getDictionary } from '@/i18n';

export default async function Home({ params }) {
  const { locale } = await params;
  const t = getDictionary(locale);
  return (
    <>
      <Header />
      <main>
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
