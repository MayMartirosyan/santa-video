import Header from '@/components/Header';
import Hero from '@/components/Hero';
import { HowItWorks, Examples, Pricing, Reviews } from '@/components/Sections';
import { ScrollMarquee } from '@/components/Motion';
import OrderForm from '@/components/OrderForm';
import Faq from '@/components/Faq';
import Contact from '@/components/Contact';
import Footer from '@/components/Footer';

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <ScrollMarquee items={['Обращение по имени', 'Личная страница', 'Готово за 3 часа', 'Видео в HD']} />
        <HowItWorks />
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
