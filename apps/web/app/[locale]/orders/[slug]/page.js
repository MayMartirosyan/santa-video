import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getOrder } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/config';
import Snow from '@/components/Snow';
import LogoMark from '@/components/LogoMark';
import LangSwitcher from '@/components/LangSwitcher';
import OrderStatus from './OrderStatus';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug, locale } = await params;
  const t = getDictionary(locale);
  // личные страницы детей — не индексируем (ссылка при этом нормально выглядит в мессенджерах)
  const robots = { index: false, follow: false, googleBot: { index: false, follow: false } };
  const order = await getOrder(slug).catch(() => null);
  if (!order) return { title: t.orderPage.notFound, robots };
  const title = fmt(t.orderPage.shareText, { name: order.childName });
  const images = order.posterUrl ? [{ url: order.posterUrl, width: 1280, height: 720, alt: title }] : [`/og/${locale}.jpg`];
  return {
    title: { absolute: title },
    description: t.seo.description,
    robots,
    alternates: { canonical: `/${locale}/orders/${slug}` },
    openGraph: { title, description: t.seo.description, url: `/${locale}/orders/${slug}`, images, type: 'video.other' },
    twitter: { title, images: images.map((i) => (typeof i === 'string' ? i : i.url)) },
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
        <Link href={`/${locale}`} className="logo"><LogoMark />Santa<b>Video</b></Link>
        <LangSwitcher />
      </div>
      <div className="container simple-page__inner">
        <OrderStatus initial={order} />
      </div>
    </main>
  );
}
