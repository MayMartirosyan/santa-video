'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';

const EASE = [0.16, 1, 0.3, 1];

/**
 * Аналог data-scroll-speed из locomotive-scroll.
 * speed > 0 — элемент отстаёт от страницы, < 0 — обгоняет.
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

/** Появление при попадании во вьюпорт (как is-inview у locomotive) */
export function Reveal({ children, delay = 0, y = 40, className, as = 'div', style }) {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      style={style}
      initial={{ opacity: 0, y, filter: 'blur(8px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-8% 0px' }}
      transition={{ duration: 1, delay, ease: EASE }}
    >
      {children}
    </Tag>
  );
}

/** Заголовок, слова которого выезжают снизу по очереди */
export function SplitTitle({ text, className, as = 'h2' }) {
  const Tag = motion[as];
  const words = String(text).split(' ');
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-8% 0px' }}
      transition={{ staggerChildren: 0.05 }}
    >
      {words.map((w, i) => (
        <span key={i} className="split-word">
          <motion.span
            style={{ display: 'inline-block' }}
            variants={{ hidden: { y: '110%', rotate: 4 }, show: { y: '0%', rotate: 0 } }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}

/** Бегущая строка: скорость и направление зависят от скролла */
export function ScrollMarquee({ items, direction = 1, className = '' }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useSpring(useTransform(scrollYProgress, [0, 1], [direction * 10 + '%', direction * -30 + '%']), {
    stiffness: 80,
    damping: 25,
  });
  const row = [...items, ...items, ...items, ...items];
  return (
    <div ref={ref} className={`marquee ${className}`}>
      <motion.div className="marquee__track" style={{ x }}>
        {row.map((t, i) => (
          <span key={i} className="marquee__item" aria-hidden={i >= items.length ? 'true' : undefined}>
            {t} <span className="marquee__star" aria-hidden="true">✦</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/** Полоса прогресса прокрутки */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return <motion.div className="scroll-progress" style={{ scaleX }} />;
}

/** «Магнитная» кнопка — тянется за курсором */
export function Magnetic({ children, strength = 0.35, className, ...props }) {
  const ref = useRef(null);
  const x = useSpring(useMotionValue(0), { stiffness: 200, damping: 15 });
  const y = useSpring(useMotionValue(0), { stiffness: 200, damping: 15 });
  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ x, y, display: 'inline-block' }}
      onMouseMove={(e) => {
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength);
        y.set((e.clientY - r.top - r.height / 2) * strength);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/** 3D-наклон карточки за курсором */
export function Tilt({ children, className, max = 10 }) {
  const ref = useRef(null);
  const rx = useSpring(0, { stiffness: 150, damping: 18 });
  const ry = useSpring(0, { stiffness: 150, damping: 18 });
  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1200 }}
      onMouseMove={(e) => {
        const r = ref.current.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2);
        rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
      }}
      onMouseLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/** Счётчик, который «добегает» до значения при появлении */
export function Counter({ value, suffix = '', locale = 'ru' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, { duration: 2, ease: EASE, onUpdate: (v) => setDisplay(Math.round(v)) });
    return () => controls.stop();
  }, [inView, value]);
  const intl = { hy: 'hy-AM', ru: 'ru-RU', en: 'en-US' }[locale];
  return (
    <span ref={ref}>
      <span aria-hidden="true">
        {display.toLocaleString(intl)}
        {suffix}
      </span>
      {/* настоящее значение — для поисковиков и скринридеров (анимированное начинается с 0) */}
      <span className="sr-only">
        {value.toLocaleString(intl)}
        {suffix}
      </span>
    </span>
  );
}
