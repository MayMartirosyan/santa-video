'use client';

import { useState } from 'react';
import { FaInstagram, FaTiktok } from 'react-icons/fa6';
import { MdAlternateEmail } from 'react-icons/md';
import { SOCIALS } from '@/lib/content';
import { postJSON } from '@/lib/api';
import { Reveal, SplitTitle } from './Motion';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle'); // idle | sending | sent | error

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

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
    { href: SOCIALS.instagram, Icon: FaInstagram, title: 'Instagram', sub: '@santa.video' },
    { href: SOCIALS.tiktok, Icon: FaTiktok, title: 'TikTok', sub: '@santa.video' },
    { href: `mailto:${SOCIALS.email}`, Icon: MdAlternateEmail, title: 'Почта', sub: SOCIALS.email },
  ];

  return (
    <section id="contact" className="section contact">
      <div className="container contact__inner">
        <div>
          <Reveal as="p" className="eyebrow">Обратная связь</Reveal>
          <SplitTitle className="section__title" text="Остались вопросы? Напишите нам" />
          <div className="contact__cards">
            {cards.map(({ href, Icon, title, sub }, i) => (
              <Reveal key={title} delay={i * 0.08}>
                <a className="contact-card" href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                  <span className="contact-card__icon"><Icon size={22} /></span>
                  <span>
                    <b>{title}</b>
                    <small>{sub}</small>
                  </span>
                </a>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.15}>
          <form className="card form" onSubmit={submit} noValidate>
            {state === 'sent' ? (
              <div className="form__success">
                <span>🎄</span>
                <h3>Спасибо!</h3>
                <p>Мы ответим на почту в течение дня.</p>
                <button type="button" className="btn btn--ghost" onClick={() => setState('idle')}>
                  Написать ещё
                </button>
              </div>
            ) : (
              <>
                {[
                  ['name', 'Имя', 'text'],
                  ['email', 'E-mail', 'email'],
                ].map(([k, label, type]) => (
                  <label key={k} className={`field ${errors[k] ? 'field--error' : ''}`}>
                    <span>{label}</span>
                    <input type={type} value={form[k]} onChange={set(k)} />
                    {errors[k] && <small>{errors[k][0]}</small>}
                  </label>
                ))}
                <label className={`field ${errors.message ? 'field--error' : ''}`}>
                  <span>Сообщение</span>
                  <textarea rows={4} value={form.message} onChange={set('message')} />
                  {errors.message && <small>{errors.message[0]}</small>}
                </label>
                {state === 'error' && !Object.keys(errors).length && (
                  <p className="form__fail">Что-то пошло не так. Напишите нам на почту.</p>
                )}
                <button className="btn btn--block" disabled={state === 'sending'}>
                  {state === 'sending' ? 'Отправляем…' : 'Отправить'}
                </button>
              </>
            )}
          </form>
        </Reveal>
      </div>
    </section>
  );
}
