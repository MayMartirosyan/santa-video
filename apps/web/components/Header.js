'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ScrollLink } from './SmoothScroll';
import LangSwitcher from './LangSwitcher';
import LogoMark from './LogoMark';
import { useI18n } from '@/i18n/I18nProvider';

export default function Header() {
  const { t, locale } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 30);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const nav = [
    ['#how', t.nav.how],
    ['#features', t.nav.features],
    ['#pricing', t.nav.pricing],
    ['#faq', t.nav.faq],
    ['#contact', t.nav.contact],
  ];

  return (
    <header className={`header ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <div className="header__pill">
        <Link href={`/${locale}`} className="logo" onClick={() => setOpen(false)}>
          <LogoMark />
          Santa<b>Video</b>
        </Link>
        <nav className="nav" onClick={() => setOpen(false)}>
          {nav.map(([href, label]) => (
            <ScrollLink key={href} href={href}>
              {label}
            </ScrollLink>
          ))}
          <LangSwitcher className="lang--mobile" />
        </nav>
        <div className="header__right">
          <LangSwitcher className="lang--desktop" />
          <ScrollLink href="#order" className="btn btn--sm">
            {t.nav.order}
          </ScrollLink>
          <button className="burger" aria-label={t.common.menu} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
