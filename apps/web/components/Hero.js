'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Snow from './Snow';
import { ScrollLink } from './SmoothScroll';

export default function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const titleY = useTransform(scrollYProgress, [0, 1], ['0%', '45%']);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const moonY = useTransform(scrollYProgress, [0, 1], ['0%', '80%']);
  const hillsBackY = useTransform(scrollYProgress, [0, 1], ['0%', '25%']);
  const hillsFrontY = useTransform(scrollYProgress, [0, 1], ['0%', '8%']);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);

  return (
    <section ref={ref} className="hero">
      <motion.div className="hero__sky" style={{ scale }} />
      <motion.div className="hero__moon" style={{ y: moonY }} />
      <Snow density={160} />

      <motion.div className="hero__content container" style={{ y: titleY, opacity: fade }}>
        <motion.p
          className="eyebrow"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.8 }}
        >
          Персональные видео-поздравления
        </motion.p>
        <h1 className="hero__title">
          {['Дед Мороз', 'назовёт ребёнка', 'по имени'].map((line, i) => (
            <span key={line} className="hero__line">
              <motion.span
                initial={{ y: '110%' }}
                animate={{ y: '0%' }}
                transition={{ delay: 0.3 + i * 0.12, duration: 1, ease: [0.16, 1, 0.3, 1] }}
              >
                {i === 2 ? <em>{line}</em> : line}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p
          className="hero__lead"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 1 }}
        >
          Видео, где Дед Мороз вспоминает успехи вашего малыша и обещает исполнить желание.
          Своя страница для каждого ребёнка — откройте её в новогоднюю ночь.
        </motion.p>
        <motion.div
          className="hero__actions"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 0.8 }}
        >
          <ScrollLink href="#order" className="btn">
            Заказать видео
          </ScrollLink>
          <ScrollLink href="#examples" className="btn btn--ghost">
            Смотреть примеры
          </ScrollLink>
        </motion.div>
      </motion.div>

      <motion.div className="hero__hills hero__hills--back" style={{ y: hillsBackY }} />
      <motion.div className="hero__hills hero__hills--front" style={{ y: hillsFrontY }} />
      <div className="hero__scroll">
        <span>листайте</span>
        <i />
      </div>
    </section>
  );
}
