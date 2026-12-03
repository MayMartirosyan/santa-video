import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="order-page">
      <div className="container order-page__inner" style={{ textAlign: 'center' }}>
        <p className="eyebrow">404</p>
        <h1 className="order-status__title">Эта страница потерялась в сугробе</h1>
        <p style={{ opacity: 0.7, margin: '1rem 0 2rem' }}>Проверьте ссылку или вернитесь на главную.</p>
        <Link href="/" className="btn">На главную</Link>
      </div>
    </main>
  );
}
