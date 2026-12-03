'use client';

import { useState } from 'react';
import { FaInstagram, FaTiktok } from 'react-icons/fa6';
import { MdAlternateEmail } from 'react-icons/md';
import { FiArrowUpRight } from 'react-icons/fi';
import { SOCIALS } from '@/lib/content';
import { postJSON } from '@/lib/api';
import { useI18n } from '@/i18n/I18nProvider';
import { Reveal, SplitTitle } from './Motion';

export default function Contact() {
  const { t } = useI18n();
  const f = t.contact.form;
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle'); // idle | sending | sent | error

  const set = (k) => (e) => setForm((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setState('sending');
    setErrors({});
    try {
      await postJSON('/api/feedback', form);
      setState('sent');
      setForm({ name: '', email: '', message: '' });
    } catch (err) {
      if (err.status === 400) setErrors(err.issues);
      setState('error');
    }
  }

  const cards = [
    { href: SOCIALS.instagram, Icon: FaInstagram, title: t.contact.cards.instagram, sub: '@santa.video', cls: 'ig' },
    { href: SOCIALS.tiktok, Icon: FaTiktok, title: t.contact.cards.tiktok, sub: '@santa.video', cls: 'tt' },
    { href: `mailto:${SOCIALS.email}`, Icon: MdAlternateEmail, title: t.contact.cards.email, sub: SOCIALS.email, cls: 'mail' },
  ];

  const errText = (k) => errors[k] && (t.errors[errors[k][0]] || errors[k][0]);

  return (
    <section id="contact" className="section contact">
      <div className="container contact__inner">
        <div>
          <Reveal as="p" className="eyebrow">{t.contact.eyebrow}</Reveal>
          <SplitTitle className="section__title" text={t.contact.title} />
          <Reveal as="p" className="section__lead">{t.contact.lead}</Reveal>
          <div className="contact__cards">
            {cards.map(({ href, Icon, title, sub, cls }, i) => (
              <Reveal key={cls} delay={i * 0.08}>
                <a
                  className={`contact-card contact-card--${cls}`}
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                >
                  <span className="contact-card__icon"><Icon size={22} /></span>
                  <span className="contact-card__text">
                    <b>{title}</b>
                    <small>{sub}</small>
                  </span>
                  <FiArrowUpRight className="contact-card__arrow" />
                </a>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.15}>
          <form className="glass form" onSubmit={submit} noValidate>
            {state === 'sent' ? (
              <div className="form__success">
                <span>🎄</span>
                <h3>{f.success}</h3>
                <p>{f.successText}</p>
                <button type="button" className="btn btn--ghost" onClick={() => setState('idle')}>
                  {f.again}
                </button>
              </div>
            ) : (
              <>
                {[
                  ['name', 'text'],
                  ['email', 'email'],
                ].map(([k, type]) => (
                  <label key={k} className={`field ${errors[k] ? 'field--error' : ''}`}>
                    <span className="field__label">{f[k]}</span>
                    <input type={type} value={form[k]} onChange={set(k)} />
                    {errors[k] && <small>{errText(k)}</small>}
                  </label>
                ))}
                <label className={`field ${errors.message ? 'field--error' : ''}`}>
                  <span className="field__label">{f.message}</span>
                  <textarea rows={4} value={form.message} onChange={set('message')} />
                  {errors.message && <small>{errText('message')}</small>}
                </label>
                {state === 'error' && !Object.keys(errors).length && <p className="form__fail">{f.fail}</p>}
                <button className="btn btn--block" disabled={state === 'sending'}>
                  {state === 'sending' ? f.sending : f.send}
                </button>
              </>
            )}
          </form>
        </Reveal>
      </div>
    </section>
  );
}
