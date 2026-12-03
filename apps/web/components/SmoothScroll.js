'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';

const LenisContext = createContext(null);
export const useLenis = () => useContext(LenisContext);

/**
 * Плавный инерционный скролл как в locomotive-scroll (v5 сам построен на Lenis).
 * Параллакс/появления делаем через framer-motion — он читает нативный scroll,
 * поэтому всё синхронно и без «прыжков».
 */
export default function SmoothScroll({ children }) {
  const [lenis, setLenis] = useState(null);
  const raf = useRef(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const instance = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
    const loop = (time) => {
      instance.raf(time);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    setLenis(instance);
    return () => {
      cancelAnimationFrame(raf.current);
      instance.destroy();
    };
  }, []);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}

/** Ссылка-якорь с плавной прокруткой */
export function ScrollLink({ href, children, ...props }) {
  const lenis = useLenis();
  return (
    <a
      href={href}
      onClick={(e) => {
        if (!href.startsWith('#')) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(href, { offset: -80, duration: 1.4 });
        else document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
      }}
      {...props}
    >
      {children}
    </a>
  );
}
