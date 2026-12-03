import { PLANS, priceFor } from '@santa/shared/plans';
import { SOCIALS } from '@/lib/content';
import { SITE_NAME, SITE_URL, absoluteUrl, jsonLd } from '@/lib/seo';

/**
 * Структурированные данные для главной (schema.org).
 * Отзывы и рейтинг сюда НЕ добавлены намеренно: размечать можно только настоящие отзывы
 * реальных клиентов, иначе Google снимает расширенные сниппеты. Когда появятся реальные
 * отзывы — добавьте Review / AggregateRating в Product.
 */
export default function JsonLd({ t, locale }) {
  const pageUrl = absoluteUrl(`/${locale}`);
  const prices = Object.keys(PLANS).map((p) => priceFor(p, locale));
  const currency = prices[0].currency;

  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: absoluteUrl('/icons/icon-512.png'),
        email: SOCIALS.email,
        sameAs: [SOCIALS.instagram, SOCIALS.tiktok],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        publisher: { '@id': `${SITE_URL}/#organization` },
        inLanguage: ['hy', 'ru', 'en'],
      },
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: t.seo.title,
        description: t.seo.description,
        inLanguage: locale,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${pageUrl}#product` },
        primaryImageOfPage: absoluteUrl(`/og/${locale}.jpg`),
      },
      {
        '@type': 'Product',
        '@id': `${pageUrl}#product`,
        name: t.seo.product,
        description: t.seo.description,
        image: absoluteUrl(`/og/${locale}.jpg`),
        brand: { '@type': 'Brand', name: SITE_NAME },
        category: 'Personalized video greeting',
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: currency,
          lowPrice: Math.min(...prices.map((p) => p.amount)),
          highPrice: Math.max(...prices.map((p) => p.amount)),
          offerCount: prices.length,
          availability: 'https://schema.org/InStock',
          url: `${pageUrl}#order`,
          offers: Object.keys(PLANS).map((id) => ({
            '@type': 'Offer',
            name: t.pricing.plans[id].name,
            price: priceFor(id, locale).amount,
            priceCurrency: currency,
            availability: 'https://schema.org/InStock',
            url: `${pageUrl}#pricing`,
          })),
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        inLanguage: locale,
        mainEntity: t.faq.items.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
