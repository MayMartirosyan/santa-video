'use client';

import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';

export default function NotFound() {
  const { t, locale } = useI18n();
  return (
    <main className="simple-page">
      <div className="container simple-page__inner">
        <p className="simple-page__code">404</p>
        <h1 className="simple-page__title">{t.notFound.title}</h1>
        <p className="simple-page__text">{t.notFound.text}</p>
        <Link href={`/${locale}`} className="btn">{t.notFound.home}</Link>
      </div>
    </main>
  );
}
