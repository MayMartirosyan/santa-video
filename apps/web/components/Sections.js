'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { FiPlay, FiCheck, FiUser, FiGlobe, FiClock, FiLink, FiFilm, FiShare2, FiArrowUpRight } from 'react-icons/fi';
import { PLANS, priceFor, formatPrice } from '@santa/shared/plans';
import { useI18n } from '@/i18n/I18nProvider';
import { fmt } from '@/i18n/config';
import { Counter, Parallax, Reveal, SplitTitle } from './Motion';
import { useLenis } from './SmoothScroll';
import Carousel from './Carousel';

/* ---------------- цифры ---------------- */
export function Stats() {
  const { t, locale } = useI18n();
  return (
    <section className="stats container">
      {t.stats.map((s, i) => (
        <Reveal key={s.label} delay={i * 0.1} className="stats__item">
          <b>
            <Counter value={s.value} suffix={s.suffix} locale={locale} />
          </b>
          <span>{s.label}</span>
        </Reveal>
      ))}
    </section>
  );
}

/* ---------------- как это работает: «стопка» карточек при скролле ---------------- */
function StackCard({ i, total, step, progress }) {
  const target = 1 - (total - i - 1) * 0.04;
  const scale = useTransform(progress, [i / total, 1], [1, target]);
  const dim = useTransform(progress, [i / total, (i + 1) / total], [1, i === total - 1 ? 1 : 0.55]);
  return (
    <div className="stack__wrap">
      <motion.article className="stack__card" style={{ scale, top: `calc(14vh + ${i * 26}px)` }}>
        <motion.div className="stack__inner" style={{ opacity: dim }}>
          <span className="stack__n">0{i + 1}</span>
          <div>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </div>
          <div className={`stack__art stack__art--${i}`} aria-hidden="true">
            {['✉️', '💳', '🎬', '🎁'][i]}
          </div>
        </motion.div>
      </motion.article>
    </div>
  );
}

export function HowItWorks() {
  const { t } = useI18n();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const steps = t.how.steps;
  return (
    <section id="how" className="section how">
      <div className="container">
        <Reveal as="p" className="eyebrow">{t.how.eyebrow}</Reveal>
        <SplitTitle className="section__title" text={t.how.title} />
      </div>
      <div ref={ref} className="container stack">
        {steps.map((s, i) => (
          <StackCard key={i} i={i} total={steps.length} step={s} progress={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}

/* ---------------- bento-сетка преимуществ ---------------- */
const FEATURE_ICONS = [FiUser, FiGlobe, FiClock, FiLink, FiFilm, FiShare2];

export function Features() {
  const { t } = useI18n();
  return (
    <section id="features" className="section features">
      <div className="container">
        <Reveal as="p" className="eyebrow">{t.features.eyebrow}</Reveal>
        <SplitTitle className="section__title" text={t.features.title} />
        <div className="bento">
          {t.features.items.map((f, i) => {
            const Icon = FEATURE_ICONS[i];
            return (
              <Reveal key={f.title} delay={(i % 3) * 0.08} className={`bento__item bento__item--${i}`}>
                <span className="bento__icon"><Icon /></span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
                {i === 0 && <span className="bento__big">Привет · Բարև · Hi</span>}
                {i === 1 && (
                  <div className="bento__langs">
                    <span>🇦🇲</span><span>🇷🇺</span><span>🇬🇧</span>
                  </div>
                )}
              </Reveal>
            );
          })}
        </div>
      </div>
      <Parallax speed={0.6} className="deco deco--ring" />
    </section>
  );
}

/* ---------------- примеры (карусель) ---------------- */
export function Examples() {
  const { t } = useI18n();
  const hues = [350, 210, 160, 280, 30];
  return (
    <section id="examples" className="section examples">
      <div className="container">
        <div className="section__head">
          <div>
            <Reveal as="p" className="eyebrow">{t.examples.eyebrow}</Reveal>
            <SplitTitle className="section__title" text={t.examples.title} />
          </div>
          <Reveal as="p" className="section__lead" delay={0.2}>{t.examples.lead}</Reveal>
        </div>
        <Carousel slideClass="carousel__slide carousel__slide--example">
          {t.examples.items.map((e, i) => (
            <article key={e.name} className="example" style={{ '--hue': hues[i % hues.length] }}>
              <div className="example__screen">
                <span className="example__play"><FiPlay /></span>
                <span className="example__hello">{fmt(t.examples.hello, { name: e.name })}</span>
                <span className="example__time">{['0:48', '0:55', '1:02', '0:51', '1:07'][i % 5]}</span>
              </div>
              <div className="example__meta">
                <h3>{e.name}<small>{e.age}</small></h3>
                <p>{e.caption}</p>
              </div>
            </article>
          ))}
        </Carousel>
      </div>
    </section>
  );
}

/* ---------------- цены ---------------- */
export function Pricing() {
  const { t, locale } = useI18n();
  const lenis = useLenis();
  const choose = (plan) => {
    window.dispatchEvent(new CustomEvent('select-plan', { detail: plan }));
    if (lenis) lenis.scrollTo('#order', { offset: -100, duration: 1.4 });
    else document.querySelector('#order')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="pricing" className="section pricing">
      <div className="container">
        <Reveal as="p" className="eyebrow">{t.pricing.eyebrow}</Reveal>
        <SplitTitle className="section__title" text={t.pricing.title} />
        <div className="pricing__grid">
          {Object.entries(PLANS).map(([id, plan], i) => {
            const { amount, currency } = priceFor(id, locale);
            const copy = t.pricing.plans[id];
            return (
              <Reveal key={id} delay={i * 0.1} className={`plan ${plan.featured ? 'plan--featured' : ''}`}>
                <div className="plan__inner">
                  {plan.featured && <span className="plan__badge">{t.pricing.badge}</span>}
                  <h3>{copy.name}</h3>
                  <div className="plan__price">{formatPrice(amount, currency, locale)}</div>
                  <ul>
                    {copy.features.map((f) => (
                      <li key={f}><FiCheck /> {f}</li>
                    ))}
                  </ul>
                  <button className={`btn btn--block ${plan.featured ? '' : 'btn--ghost'}`} onClick={() => choose(id)}>
                    {t.pricing.choose} <FiArrowUpRight />
                  </button>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------------- отзывы: две бесконечные ленты навстречу друг другу ---------------- */
export function Reviews() {
  const { t } = useI18n();
  const items = t.reviews.items;
  const half = Math.ceil(items.length / 2);
  const rows = [items.slice(0, half), items.slice(half)];
  return (
    <section className="section reviews">
      <div className="container">
        <Reveal as="p" className="eyebrow">{t.reviews.eyebrow}</Reveal>
        <SplitTitle className="section__title" text={t.reviews.title} />
      </div>
      <div className="reviews__rows">
        {rows.map((row, r) => (
          <div key={r} className={`reviews__row ${r ? 'reviews__row--reverse' : ''}`}>
            <div className="reviews__track">
              {[...row, ...row, ...row].map((rev, i) => (
                <blockquote key={i} className="review" aria-hidden={i >= row.length ? 'true' : undefined}>
                  <div className="review__stars" aria-hidden="true">★★★★★</div>
                  <p>{rev.text}</p>
                  <cite>{rev.author}</cite>
                </blockquote>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
