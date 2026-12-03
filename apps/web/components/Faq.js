'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import { FAQ } from '@/lib/content';
import { Reveal, SplitTitle } from './Motion';

export default function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="section faq">
      <div className="container faq__inner">
        <div>
          <Reveal as="p" className="eyebrow">Вопросы</Reveal>
          <SplitTitle className="section__title" text="Частые вопросы" />
        </div>
        <div className="faq__list">
          {FAQ.map((item, i) => (
            <Reveal key={item.q} delay={i * 0.06} className={`faq__item ${open === i ? 'is-open' : ''}`}>
              <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                {item.q}
                <FiPlus className="faq__icon" />
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <p>{item.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
