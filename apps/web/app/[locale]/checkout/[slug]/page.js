import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getOrder } from '@/lib/api';
import MockCheckout from './MockCheckout';
import LogoMark from '@/components/LogoMark';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

/**
 * Тестовая страница оплаты (PAYMENT_PROVIDER=mock).
 * С настоящим провайдером (Stripe и т.п.) пользователь сюда не попадает —
 * его сразу отправляют на страницу банка.
 */
export default async function CheckoutPage({ params }) {
  const { slug, locale } = await params;
  const order = await getOrder(slug);
  if (!order) notFound();

  return (
    <main className="simple-page">
      <div className="simple-page__bar container">
        <Link href={`/${locale}`} className="logo"><LogoMark />Santa<b>Video</b></Link>
      </div>
      <div className="container simple-page__inner">
        <MockCheckout order={order} />
      </div>
    </main>
  );
}
