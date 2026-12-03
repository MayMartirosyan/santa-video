'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { FiArrowDownRight, FiStar } from 'react-icons/fi';
import Snow from './Snow';
import { ScrollLink } from './SmoothScroll';
import { Magnetic, Tilt } from './Motion';
import { useI18n } from '@/i18n/I18nProvider';
import { fmt } from '@/i18n/config';
import { orderSlugBase } from '@santa/shared/slug';

const EASE = [0.16, 1, 0.3, 1];

/** Макет «видео» с именем, которое меняется — показывает идею продукта */
function VideoMockup() {
  const { t } = useI18n();
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % t.hero.names.length), 2600);
    return () => clearInterval(id);
  }, [t.hero.names.length]);
  const name = t.hero.names[i];

  return (
    <Tilt className="mock" max={8}>
      <div className="mock__screen">
        <Snow density={60} className="snow" />
        <div className="mock__glow" />
        <div className="mock__top">
          <span className="mock__rec"><i /> {t.hero.recording}</span>
          <span>HD · 1080p</span>
        </div>
        <div className="mock__santa" aria-hidden="true">🎅</div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={name}
            className="mock__hello"
            initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -20, filter: 'blur(10px)' }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            {fmt(t.hero.hello, { name })}
          </motion.p>
        </AnimatePresence>
        <div className="mock__bar">
          <motion.span key={name} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 2.6, ease: 'linear' }} />
        </div>
      </div>
      <div className="mock__url">
        <span className="mock__lock">🔒</span> santavideo.am/orders/<b>{orderSlugBase(name)}</b>
      </div>
      {t.hero.chips.map((c, k) => (
        <span key={c} className={`chip chip--${k} anim-pop`} style={{ animationDelay: `${0.9 + k * 0.15}s` }}>
          {c}
        </span>
      ))}
    </Tilt>
  );
}

export default function Hero() {
  const { t } = useI18n();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], ['0%', '30%']);
  const mockY = useTransform(scrollYProgress, [0, 1], ['0%', '-12%']);
  const fade = useTransform(scrollYProgress, [0, 0.85], [1, 0]);

  return (
    <section ref={ref} className="hero">
      <div className="container hero__grid">
        <motion.div className="hero__text" style={{ y: textY, opacity: fade }}>
          {/* Появление первого экрана — на CSS: текст виден сразу, без ожидания JS (лучше LCP) */}
          <span className="badge anim-fade" style={{ animationDelay: '0.05s' }}>
            <i className="badge__dot" /> {t.hero.badge}
          </span>

          <h1 className="hero__title">
            {t.hero.title.map((line, k) => (
              <span key={k} className="hero__line">
                <span className="anim-rise" style={{ animationDelay: `${0.1 + k * 0.09}s` }}>
                  {k === 2 ? <span className="gradient-text">{line}</span> : line}
                </span>{' '}
              </span>
            ))}
          </h1>

          <p className="hero__lead anim-fade" style={{ animationDelay: '0.45s' }}>
            {t.hero.lead}
          </p>

          <div className="hero__actions anim-fade" style={{ animationDelay: '0.6s' }}>
            <Magnetic>
              <ScrollLink href="#order" className="btn btn--lg">
                {t.hero.cta} <FiArrowDownRight aria-hidden="true" />
              </ScrollLink>
            </Magnetic>
            <ScrollLink href="#how" className="btn btn--ghost btn--lg">
              {t.hero.secondary}
            </ScrollLink>
          </div>

          <div className="hero__rating anim-fade" style={{ animationDelay: '0.8s' }}>
            <div className="avatars" aria-hidden="true">
              {['🧒', '👧', '👦', '👶'].map((a) => (
                <span key={a}>{a}</span>
              ))}
            </div>
            <div>
              <div className="stars">
                {[...Array(5)].map((_, k) => (
                  <FiStar key={k} />
                ))}
                <b>4.9</b>
              </div>
              <small>{t.hero.rating}</small>
            </div>
          </div>
        </motion.div>

        <motion.div className="hero__visual" style={{ y: mockY }}>
          <div className="anim-pop" style={{ animationDelay: '0.2s' }}>
            <VideoMockup />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
