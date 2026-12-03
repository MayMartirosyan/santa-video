'use client';

import Socials from './Socials';
import LangSwitcher from './LangSwitcher';
import LogoMark from './LogoMark';
import { ScrollMarquee } from './Motion';
import { useI18n } from '@/i18n/I18nProvider';

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="footer">
      <ScrollMarquee items={t.footer.marquee} direction={-1} className="marquee--outline" />
      <div className="container footer__inner">
        <div className="footer__brand">
          <div className="logo"><LogoMark />Santa<b>Video</b></div>
          <p>{t.footer.tagline}</p>
        </div>
        <div className="footer__right">
          <Socials size={20} />
          <LangSwitcher />
        </div>
      </div>
      <div className="footer__giant" aria-hidden="true">SANTA</div>
      <p className="container footer__copy">
        © {new Date().getFullYear()} SantaVideo. {t.footer.rights}
      </p>
    </footer>
  );
}
