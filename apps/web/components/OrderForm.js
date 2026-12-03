'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FiArrowRight, FiLock } from 'react-icons/fi';
import { PLANS, priceFor, formatPrice } from '@santa/shared/plans';
import { orderSlugBase } from '@santa/shared/slug';
import { postJSON } from '@/lib/api';
import { useI18n } from '@/i18n/I18nProvider';
import { LOCALES } from '@/i18n/config';
import { Reveal, SplitTitle } from './Motion';

export default function OrderForm() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [form, setForm] = useState({
    childName: '',
    childAge: '',
    achievements: '',
    wishes: '',
    parentName: '',
    email: '',
    plan: 'magic',
    videoLocale: locale,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [fail, setFail] = useState('');

  useEffect(() => {
    const on = (e) => setForm((f) => ({ ...f, plan: e.detail }));
    window.addEventListener('select-plan', on);
    return () => window.removeEventListener('select-plan', on);
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const err = (k) => errors[k] && (t.errors[errors[k][0]] || errors[k][0]);
  // цена — в валюте языка видео (AMD / RUB / USD)
  const { amount, currency } = priceFor(form.plan, form.videoLocale);

  async function submit(e) {
    e.preventDefault();
    const local = {};
    if (form.childName.trim().length < 2) local.childName = ['too_short'];
    if (form.parentName.trim().length < 2) local.parentName = ['too_short'];
    if (!/^\S+@\S+\.\S+$/.test(form.email)) local.email = ['invalid_email'];
    if (Object.keys(local).length) return setErrors(local);

    setLoading(true);
    setErrors({});
    setFail('');
    try {
      const { videoLocale, ...rest } = form;
      const order = await postJSON('/api/orders', {
        ...rest,
        locale: videoLocale,
        childAge: form.childAge ? Number(form.childAge) : null,
      });
      // mock → наша страница /checkout, stripe → внешняя страница оплаты
      if (/^https?:\/\//.test(order.checkoutUrl)) window.location.assign(order.checkoutUrl);
      else router.push(order.checkoutUrl);
    } catch (e2) {
      if (e2.status === 400) setErrors(e2.issues);
      else setFail(t.order.fail);
      setLoading(false);
    }
  }

  const field = (k, { textarea, ...props } = {}) => (
    <label className={`field ${errors[k] ? 'field--error' : ''}`}>
      <span className="field__label">{t.order.fields[k]}</span>
      {textarea ? (
        <textarea value={form[k]} onChange={set(k)} rows={2} placeholder={t.order.placeholders[k]} {...props} />
      ) : (
        <input value={form[k]} onChange={set(k)} placeholder={t.order.placeholders[k]} {...props} />
      )}
      {errors[k] && <small>{err(k)}</small>}
    </label>
  );

  return (
    <section id="order" className="section order">
      <div className="container order__inner">
        <div className="order__intro">
          <Reveal as="p" className="eyebrow">{t.order.eyebrow}</Reveal>
          <SplitTitle className="section__title" text={t.order.title} />
          <Reveal as="p" className="section__lead" delay={0.15}>{t.order.lead}</Reveal>
          <Reveal delay={0.25} className="order__preview">
            <span>{t.order.linkPreview}</span>
            <code>
              /orders/<b>{orderSlugBase(form.childName || t.order.placeholders.childName)}</b>
            </code>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <form className="glass form" onSubmit={submit} noValidate>
            <div className="form__row">
              {field('childName', { autoComplete: 'off' })}
              {field('childAge', { type: 'number', min: 0, max: 18, inputMode: 'numeric' })}
            </div>
            {field('achievements', { textarea: true })}
            {field('wishes')}
            <div className="form__row">
              {field('parentName', { autoComplete: 'name' })}
              {field('email', { type: 'email', autoComplete: 'email' })}
            </div>

            <div className="form__group">
              <span className="field__label">{t.order.fields.language}</span>
              <div className="segmented" role="radiogroup">
                {LOCALES.map((l) => (
                  <button
                    type="button"
                    key={l}
                    role="radio"
                    aria-checked={form.videoLocale === l}
                    className={form.videoLocale === l ? 'is-active' : ''}
                    onClick={() => setForm((f) => ({ ...f, videoLocale: l }))}
                  >
                    {t.languages[l]}
                  </button>
                ))}
              </div>
            </div>

            <div className="form__group">
              <span className="field__label">{t.order.fields.plan}</span>
              <div className="segmented segmented--plans" role="radiogroup">
                {Object.keys(PLANS).map((p) => (
                  <button
                    type="button"
                    key={p}
                    role="radio"
                    aria-checked={form.plan === p}
                    className={form.plan === p ? 'is-active' : ''}
                    onClick={() => setForm((f) => ({ ...f, plan: p }))}
                  >
                    {t.pricing.plans[p].name}
                    <small>{formatPrice(priceFor(p, form.videoLocale).amount, currency, locale)}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="form__total">
              <span>{t.order.total}</span>
              <b>{formatPrice(amount, currency, locale)}</b>
            </div>

            {fail && <p className="form__fail">{fail}</p>}
            <button className="btn btn--block btn--lg" disabled={loading}>
              {loading ? t.order.sending : (<>{t.order.submit} <FiArrowRight /></>)}
            </button>
            <p className="form__secure"><FiLock /> SSL · Visa · Mastercard · ArCa</p>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
