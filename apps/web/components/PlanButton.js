'use client';

import { useLenis } from './SmoothScroll';

export default function PlanButton({ plan, featured }) {
  const lenis = useLenis();
  return (
    <button
      className={`btn ${featured ? '' : 'btn--ghost'} btn--block`}
      onClick={() => {
        window.dispatchEvent(new CustomEvent('select-plan', { detail: plan }));
        if (lenis) lenis.scrollTo('#order', { offset: -80, duration: 1.4 });
        else document.querySelector('#order')?.scrollIntoView({ behavior: 'smooth' });
      }}
    >
      Выбрать
    </button>
  );
}
