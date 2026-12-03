import { FiPlay, FiCheck } from 'react-icons/fi';
import { STEPS, EXAMPLES, PLANS, REVIEWS } from '@/lib/content';
import { Parallax, Reveal, SplitTitle } from './Motion';
import Carousel from './Carousel';
import PlanButton from './PlanButton';

export function HowItWorks() {
  return (
    <section id="how" className="section how">
      <div className="container">
        <Reveal as="p" className="eyebrow">Как это работает</Reveal>
        <SplitTitle className="section__title" text="Три шага до новогоднего чуда" />
        <div className="how__grid">
          {STEPS.map((s, i) => (
            <Parallax key={s.n} speed={0.06 * (i + 1)}>
              <Reveal delay={i * 0.12} className="step">
                <span className="step__n">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </Reveal>
            </Parallax>
          ))}
        </div>
      </div>
      <Parallax speed={0.5} className="deco deco--star">✦</Parallax>
      <Parallax speed={-0.3} className="deco deco--ball" />
    </section>
  );
}

export function Examples() {
  return (
    <section id="examples" className="section examples">
      <div className="container">
        <div className="section__head">
          <div>
            <Reveal as="p" className="eyebrow">Примеры</Reveal>
            <SplitTitle className="section__title" text="Каждое видео — про конкретного ребёнка" />
          </div>
          <Reveal as="p" className="section__lead" delay={0.2}>
            Имя, возраст, достижения и мечты. Никаких шаблонных «дорогие ребята».
          </Reveal>
        </div>
        <Carousel slideClass="carousel__slide carousel__slide--example">
          {EXAMPLES.map((e) => (
            <article key={e.name} className="example" style={{ '--hue': e.hue }}>
              <div className="example__screen">
                <span className="example__play"><FiPlay /></span>
                <span className="example__hello">Привет, {e.name.split(',')[0]}!</span>
              </div>
              <h3>{e.name}</h3>
              <p>{e.caption}</p>
            </article>
          ))}
        </Carousel>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section id="pricing" className="section pricing">
      <div className="container">
        <Reveal as="p" className="eyebrow">Цены</Reveal>
        <SplitTitle className="section__title" text="Выберите своё волшебство" />
        <div className="pricing__grid">
          {PLANS.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.1} className={`plan ${p.featured ? 'plan--featured' : ''}`}>
              {p.featured && <span className="plan__badge">Хит сезона</span>}
              <h3>{p.name}</h3>
              <div className="plan__price">{p.price}</div>
              <ul>
                {p.features.map((f) => (
                  <li key={f}><FiCheck /> {f}</li>
                ))}
              </ul>
              <PlanButton plan={p.id} featured={p.featured} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Reviews() {
  return (
    <section className="section reviews">
      <div className="container">
        <Reveal as="p" className="eyebrow">Отзывы</Reveal>
        <SplitTitle className="section__title" text="Родители говорят" />
        <Carousel autoplay={6000} slideClass="carousel__slide carousel__slide--review">
          {REVIEWS.map((r) => (
            <blockquote key={r.author} className="review">
              <p>«{r.text}»</p>
              <cite>— {r.author}</cite>
            </blockquote>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
