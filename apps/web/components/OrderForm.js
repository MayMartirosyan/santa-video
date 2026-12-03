'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PLANS } from '@/lib/content';
import { postJSON } from '@/lib/api';
import { orderSlugBase } from '@santa/shared/slug';
import { Reveal, SplitTitle } from './Motion';

const initial = {
  childName: '',
  childAge: '',
  achievements: '',
  wishes: '',
  parentName: '',
  email: '',
  plan: 'magic',
};

export default function OrderForm() {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [fail, setFail] = useState('');

  useEffect(() => {
    const on = (e) => setForm((f) => ({ ...f, plan: e.detail }));
    window.addEventListener('select-plan', on);
    return () => window.removeEventListener('select-plan', on);
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFail('');
    try {
      const order = await postJSON('/api/orders', {
        ...form,
        childAge: form.childAge ? Number(form.childAge) : null,
      });
      router.push(`/orders/${order.slug}`);
    } catch (err) {
      if (err.status === 400) setErrors(err.issues);
      else setFail('Не получилось отправить заказ. Попробуйте ещё раз через минуту.');
      setLoading(false);
    }
  }

  const field = (k, label, { textarea, ...props } = {}) => (
    <label className={`field ${errors[k] ? 'field--error' : ''}`}>
      <span>{label}</span>
      {textarea ? (
        <textarea value={form[k]} onChange={set(k)} rows={3} {...props} />
      ) : (
        <input value={form[k]} onChange={set(k)} {...props} />
      )}
      {errors[k] && <small>{errors[k][0]}</small>}
    </label>
  );

  return (
    <section id="order" className="section order">
      <div className="container order__inner">
        <div className="order__intro">
          <Reveal as="p" className="eyebrow">Заказ</Reveal>
          <SplitTitle className="section__title" text="Напишите письмо Деду Морозу" />
          <Reveal as="p" className="section__lead" delay={0.15}>
            После отправки вы сразу попадёте на личную страницу ребёнка — там появится видео,
            как только Дед Мороз его запишет.
          </Reveal>
          <Reveal delay={0.25} className="order__preview">
            <span>Ваша ссылка будет такой:</span>
            <code>/orders/{orderSlugBase(form.childName || 'Арсен')}</code>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <form className="card form" onSubmit={submit} noValidate>
            <div className="form__row">
              {field('childName', 'Имя ребёнка *', { placeholder: 'Арсен', required: true })}
              {field('childAge', 'Возраст', { type: 'number', min: 0, max: 18, placeholder: '6' })}
            </div>
            {field('achievements', 'Чем ребёнок гордится в этом году', {
              textarea: true,
              placeholder: 'научился кататься на велосипеде',
            })}
            {field('wishes', 'О каком подарке мечтает', { placeholder: 'большой конструктор' })}
            <div className="form__row">
              {field('parentName', 'Ваше имя *', { placeholder: 'Анна', required: true })}
              {field('email', 'E-mail *', { type: 'email', placeholder: 'you@mail.ru', required: true })}
            </div>

            <div className="plans-switch" role="radiogroup" aria-label="Тариф">
              {PLANS.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  role="radio"
                  aria-checked={form.plan === p.id}
                  className={form.plan === p.id ? 'is-active' : ''}
                  onClick={() => setForm((f) => ({ ...f, plan: p.id }))}
                >
                  {p.name} <b>{p.price}</b>
                </button>
              ))}
            </div>

            {fail && <p className="form__fail">{fail}</p>}
            <button className="btn btn--block" disabled={loading}>
              {loading ? 'Отправляем письмо…' : 'Отправить Деду Морозу ✉️'}
            </button>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
