'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import { useI18n } from '@/i18n/I18nProvider';
import { Reveal, SplitTitle } from './Motion';

export default function Faq() {
  const { t } = useI18n();
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="section faq">
      <div className="container faq__inner">
        <div className="faq__head">
          <Reveal as="p" className="eyebrow">{t.faq.eyebrow}</Reveal>
          <SplitTitle className="section__title" text={t.faq.title} />
        </div>
        <div className="faq__list">
          {t.faq.items.map((item, i) => (
            <Reveal key={item.q} delay={i * 0.05} className={`faq__item ${open === i ? 'is-open' : ''}`}>
              <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                <span>{item.q}</span>
                <span className="faq__icon"><FiPlus /></span>
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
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
