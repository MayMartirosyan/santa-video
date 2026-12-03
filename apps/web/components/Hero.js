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
        <AnimatePresence mode="wait">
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
        <motion.span
          key={c}
          className={`chip chip--${k}`}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.2 + k * 0.15, duration: 0.6, ease: EASE }}
        >
          {c}
        </motion.span>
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
          <motion.span
            className="badge"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.8, ease: EASE }}
          >
            <i className="badge__dot" /> {t.hero.badge}
          </motion.span>

          <h1 className="hero__title">
            {t.hero.title.map((line, k) => (
              <span key={k} className="hero__line">
                <motion.span
                  initial={{ y: '110%' }}
                  animate={{ y: '0%' }}
                  transition={{ delay: 0.2 + k * 0.1, duration: 1.1, ease: EASE }}
                  className={k === 2 ? 'gradient-text' : undefined}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            className="hero__lead"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 1 }}
          >
            {t.hero.lead}
          </motion.p>

          <motion.div
            className="hero__actions"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 0.8, ease: EASE }}
          >
            <Magnetic>
              <ScrollLink href="#order" className="btn btn--lg">
                {t.hero.cta} <FiArrowDownRight />
              </ScrollLink>
            </Magnetic>
            <ScrollLink href="#how" className="btn btn--ghost btn--lg">
              {t.hero.secondary}
            </ScrollLink>
          </motion.div>

          <motion.div className="hero__rating" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }}>
            <div className="avatars">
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
          </motion.div>
        </motion.div>

        <motion.div
          className="hero__visual"
          style={{ y: mockY }}
          initial={{ opacity: 0, scale: 0.92, rotate: 3 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ delay: 0.3, duration: 1.4, ease: EASE }}
        >
          <VideoMockup />
        </motion.div>
      </div>
    </section>
  );
}
