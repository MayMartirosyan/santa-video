'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ScrollLink } from './SmoothScroll';
import Socials from './Socials';

const NAV = [
  ['#how', 'Как это работает'],
  ['#examples', 'Примеры'],
  ['#pricing', 'Цены'],
  ['#faq', 'Вопросы'],
  ['#contact', 'Контакты'],
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <header className={`header ${scrolled ? 'header--scrolled' : ''} ${open ? 'header--open' : ''}`}>
      <div className="container header__inner">
        <Link href="/" className="logo">
          <span className="logo__mark">🎅</span> Santa<span className="accent">Video</span>
        </Link>
        <nav className="nav" onClick={() => setOpen(false)}>
          {NAV.map(([href, label]) => (
            <ScrollLink key={href} href={href}>
              {label}
            </ScrollLink>
          ))}
        </nav>
        <div className="header__right">
          <Socials size={18} className="socials socials--header" />
          <ScrollLink href="#order" className="btn btn--small">
            Заказать
          </ScrollLink>
          <button className="burger" aria-label="Меню" onClick={() => setOpen((v) => !v)}>
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
