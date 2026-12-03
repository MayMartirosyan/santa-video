'use client';

import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi';
import { useI18n } from '@/i18n/I18nProvider';

/** Универсальная карусель на Embla: drag/свайп, автоплей, стрелки и точки */
export default function Carousel({ children, autoplay = 4500, className = '', slideClass = 'carousel__slide' }) {
  const [viewportRef, embla] = useEmblaCarousel(
    { loop: true, align: 'start', dragFree: false },
    autoplay ? [Autoplay({ delay: autoplay, stopOnInteraction: false, stopOnMouseEnter: true })] : []
  );
  const { t } = useI18n();
  const [selected, setSelected] = useState(0);
  const [snaps, setSnaps] = useState([]);

  const onSelect = useCallback(() => embla && setSelected(embla.selectedScrollSnap()), [embla]);

  useEffect(() => {
    if (!embla) return;
    setSnaps(embla.scrollSnapList());
    onSelect();
    embla.on('select', onSelect).on('reInit', () => {
      setSnaps(embla.scrollSnapList());
      onSelect();
    });
  }, [embla, onSelect]);

  const slides = Array.isArray(children) ? children : [children];

  return (
    <div className={`carousel ${className}`}>
      <div className="carousel__viewport" ref={viewportRef}>
        <div className="carousel__container">
          {slides.map((child, i) => (
            <div className={slideClass} key={i}>
              {child}
            </div>
          ))}
        </div>
      </div>
      <div className="carousel__controls">
        <div className="carousel__dots">
          {snaps.map((_, i) => (
            <button
              key={i}
              aria-label={`${t.common.slide} ${i + 1}`}
              className={`carousel__dot ${i === selected ? 'is-active' : ''}`}
              onClick={() => embla?.scrollTo(i)}
            />
          ))}
        </div>
        <div className="carousel__arrows">
          <button aria-label={t.common.prev} onClick={() => embla?.scrollPrev()}>
            <FiArrowLeft />
          </button>
          <button aria-label={t.common.next} onClick={() => embla?.scrollNext()}>
            <FiArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}
