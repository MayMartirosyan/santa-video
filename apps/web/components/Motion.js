'use client';

import { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';

/**
 * Аналог data-scroll data-scroll-speed из locomotive-scroll.
 * speed > 0 — элемент движется медленнее страницы (уходит «вглубь»), < 0 — быстрее.
 */
export function Parallax({ speed = 0.2, children, className, style }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [`${speed * 100}%`, `${-speed * 100}%`]);
  return (
    <motion.div ref={ref} className={className} style={{ ...style, y }}>
      {children}
    </motion.div>
  );
}

/** Появление при попадании во вьюпорт (как класс is-inview у locomotive) */
export function Reveal({ children, delay = 0, y = 40, className, as = 'div' }) {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-10% 0px' }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </Tag>
  );
}

/** Построчное появление заголовка */
export function SplitTitle({ text, className, as = 'h2' }) {
  const Tag = motion[as];
  const words = text.split(' ');
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-10% 0px' }}
      transition={{ staggerChildren: 0.06 }}
    >
      {words.map((w, i) => (
        <span key={i} className="split-word">
          <motion.span
            style={{ display: 'inline-block' }}
            variants={{ hidden: { y: '110%' }, show: { y: '0%' } }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}

/** Бегущая строка, скорость и направление которой зависят от скролла */
export function ScrollMarquee({ items, direction = 1 }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useSpring(useTransform(scrollYProgress, [0, 1], [direction * 15 + '%', direction * -25 + '%']), {
    stiffness: 80,
    damping: 25,
  });
  const row = [...items, ...items, ...items];
  return (
    <div ref={ref} className="marquee">
      <motion.div className="marquee__track" style={{ x }}>
        {row.map((t, i) => (
          <span key={i} className="marquee__item">
            {t} <span className="marquee__star">✦</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/** Полоска прогресса прокрутки вверху страницы */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return <motion.div className="scroll-progress" style={{ scaleX }} />;
}
