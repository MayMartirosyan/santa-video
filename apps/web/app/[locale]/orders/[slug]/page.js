import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getOrder } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/config';
import Snow from '@/components/Snow';
import LangSwitcher from '@/components/LangSwitcher';
import OrderStatus from './OrderStatus';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug, locale } = await params;
  const t = getDictionary(locale);
  const order = await getOrder(slug).catch(() => null);
  if (!order) return { title: t.orderPage.notFound };
  const title = fmt(t.orderPage.shareText, { name: order.childName });
  return {
    title,
    openGraph: { title, images: order.posterUrl ? [order.posterUrl] : [] },
    robots: { index: false },
  };
}

export default async function OrderPage({ params }) {
  const { slug, locale } = await params;
  const order = await getOrder(slug);
  if (!order) notFound();

  return (
    <main className="simple-page">
      <Snow density={90} className="snow snow--fixed" />
      <div className="simple-page__bar container">
        <Link href={`/${locale}`} className="logo"><span className="logo__dot" />Santa<b>Video</b></Link>
        <LangSwitcher />
      </div>
      <div className="container simple-page__inner">
        <OrderStatus initial={order} />
      </div>
    </main>
  );
}
