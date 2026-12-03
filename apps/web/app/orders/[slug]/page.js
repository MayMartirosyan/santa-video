import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getOrder } from '@/lib/api';
import Snow from '@/components/Snow';
import OrderStatus from './OrderStatus';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const order = await getOrder(slug).catch(() => null);
  if (!order) return { title: 'Заказ не найден' };
  return {
    title: `${order.childName}, тебе видео от Деда Мороза!`,
    description: `Персональное поздравление для ${order.childName}`,
    openGraph: {
      title: `${order.childName}, тебе видео от Деда Мороза! 🎅`,
      images: order.posterUrl ? [order.posterUrl] : [],
    },
  };
}

export default async function OrderPage({ params }) {
  const { slug } = await params;
  const order = await getOrder(slug);
  if (!order) notFound();

  return (
    <main className="order-page">
      <Snow density={110} className="snow snow--fixed" />
      <div className="container order-page__inner">
        <Link href="/" className="logo order-page__logo">
          <span className="logo__mark">🎅</span> Santa<span className="accent">Video</span>
        </Link>
        <OrderStatus initial={order} />
      </div>
    </main>
  );
}
