'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LOCALES, LOCALE_LABELS } from '@/i18n/config';
import { useI18n } from '@/i18n/I18nProvider';

export default function LangSwitcher({ className = '' }) {
  const pathname = usePathname() || '/';
  const { locale } = useI18n();
  const rest = pathname.replace(/^\/(hy|ru|en)(?=\/|$)/, '');

  return (
    <div className={`lang ${className}`} role="group" aria-label="Language">
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest}`}
          className={`lang__item ${l === locale ? 'is-active' : ''}`}
          onClick={() => {
            document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=31536000; samesite=lax`;
          }}
          aria-current={l === locale ? 'true' : undefined}
          hrefLang={l}
        >
          {LOCALE_LABELS[l]}
        </Link>
      ))}
    </div>
  );
}
