/**
 * Текст речи Деда Мороза на языке заказа.
 *
 * 1. Сначала собираем текст из шаблонов (надёжно, бесплатно, всегда работает).
 * 2. Если задан ANTHROPIC_API_KEY — просим Claude отполировать его: согласовать падежи,
 *    вплести достижения и желание естественно, убрать неуместное. Если ответ странный —
 *    остаёмся на шаблоне.
 *
 * В тексте можно использовать теги эмоций ElevenLabs v3: [warmly], [chuckles], [laughs], [whispers].
 */

const ruYears = (n) => {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return 'год';
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'года';
  return 'лет';
};

const clean = (s) => String(s || '').replace(/\s+/g, ' ').replace(/[«»"]/g, '').trim().replace(/[.!?։]+$/, '');

const T = {
  ru: {
    greet: (n) => `[warmly] Здравствуй, ${n}! Хо-хо-хо! Это я, Дед Мороз. Я записал это видео специально для тебя, прямо из моего снежного терема.`,
    home: () => 'Сейчас у меня самое горячее время: олени готовятся к дальней дороге, а помощники упаковывают подарки для детей со всего света. Но для тебя я обязательно нашёл минутку.',
    family: () => 'Я знаю, как сильно тебя любят мама и папа. Обними их сегодня покрепче, это лучший подарок для них.',
    future: () => 'В новом году тебя ждёт много интересного: новые друзья, новые открытия и, конечно, новые приключения. Верь в себя, и у тебя всё получится!',
    secret: () => '[whispers] А теперь маленький секрет: в новогоднюю ночь, когда часы будут бить двенадцать, загадай желание. Я обязательно его услышу.',
    age: (n, a) => `Тебе уже ${a} ${ruYears(a)}! Как же быстро ты растёшь.`,
    proud: (n, a) => `Мои помощники снеговики рассказали мне, что в этом году ты ${a}. ${n}, я тобой очень горжусь!`,
    proudDefault: (n) => `Весь этот год я внимательно смотрел, как ты стараешься: помогаешь родным, учишься новому и не сдаёшься, когда что-то не получается. Это очень важно, ${n}.`,
    heart: () => 'А ещё я знаю, что у тебя доброе сердце. Ты делишься с друзьями и бережёшь своих близких. За это я тебя особенно люблю.',
    wish: (n, w) => `Я прочитал твоё письмо и знаю, о чём ты мечтаешь: ${w}. [chuckles] Обещать ничего не буду, это секрет! Но мы с моими помощниками очень постараемся.`,
    wishDefault: () => 'Я уже готовлю для тебя новогодний сюрприз. Какой? Пока это секрет!',
    advice: () => 'А ты пообещай мне слушаться маму и папу, хорошо кушать и вовремя ложиться спать. Договорились?',
    bye: (n) => `С Новым годом, ${n}! Пусть следующий год будет самым счастливым. До встречи! Твой Дед Мороз. [laughs] Хо-хо-хо!`,
  },
  hy: {
    greet: (n) => `[warmly] Բարև, ${n}։ Հո-հո-հո՜։ Ես եմ՝ Ձմեռ պապը։ Այս տեսանյութը ձայնագրել եմ հատուկ քեզ համար, հենց իմ ձյունե տնակից։`,
    home: () => 'Հիմա ինձ մոտ ամենաեռուն ժամանակն է՝ եղջերուները պատրաստվում են հեռավոր ճանապարհի, իսկ օգնականներս փաթեթավորում են նվերներ աշխարհի բոլոր երեխաների համար։ Բայց քեզ համար ես անպայման ժամանակ գտա։',
    family: () => 'Ես գիտեմ, թե որքան շատ են քեզ սիրում մայրիկն ու հայրիկը։ Այսօր ամուր գրկիր նրանց, դա նրանց համար լավագույն նվերն է։',
    future: () => 'Նոր տարում քեզ սպասում են շատ հետաքրքիր բաներ՝ նոր ընկերներ, նոր բացահայտումներ և, իհարկե, նոր արկածներ։ Հավատա ինքդ քեզ, և ամեն ինչ կստացվի։',
    secret: () => '[whispers] Իսկ հիմա մի փոքրիկ գաղտնիք՝ Ամանորի գիշերը, երբ ժամացույցը տասներկու անգամ զարկի, երազանք պահիր։ Ես անպայման կլսեմ այն։',
    age: (n, a) => `Դու արդեն ${a} տարեկան ես։ Ինչքա՜ն արագ ես մեծանում։`,
    proud: (n, a) => `Իմ օգնական ձնեմարդիկ ինձ պատմեցին քո այս տարվա մեծ հաջողության մասին՝ ${a}։ ${n}, ես շատ հպարտ եմ քեզնով։`,
    proudDefault: (n) => `Ամբողջ տարի ես ուշադիր հետևում էի, թե ինչպես ես ջանում՝ օգնում ես հարազատներիդ, նոր բաներ ես սովորում և չես հանձնվում, երբ ինչ-որ բան չի ստացվում։ Դա շատ կարևոր է, ${n}։`,
    heart: () => 'Եվ ես գիտեմ, որ դու բարի սիրտ ունես։ Կիսվում ես ընկերներիդ հետ և հոգ ես տանում մտերիմներիդ մասին։ Դրա համար ես քեզ առանձնապես սիրում եմ։',
    wish: (n, w) => `Ես կարդացել եմ քո նամակը և գիտեմ, թե ինչի մասին ես երազում՝ ${w}։ [chuckles] Ոչինչ չեմ խոստանա, դա գաղտնիք է։ Բայց ես ու իմ օգնականները շատ կջանանք։`,
    wishDefault: () => 'Ես արդեն քեզ համար ամանորյա անակնկալ եմ պատրաստում։ Թե ինչ՝ առայժմ գաղտնիք է։',
    advice: () => 'Իսկ դու խոստացիր ինձ լսել մայրիկին ու հայրիկին, լավ ուտել և ժամանակին քնել։ Պայմանավորվեցի՞նք։',
    bye: (n) => `Շնորհավոր Նոր տարի, ${n}։ Թող գալիք տարին լինի ամենաերջանիկը։ Մինչ նոր հանդիպում։ Քո Ձմեռ պապը։ [laughs] Հո-հո-հո՜։`,
  },
  en: {
    greet: (n) => `[warmly] Hello, ${n}! Ho ho ho! It's me, Santa Claus. I recorded this video just for you, all the way from my snowy home at the North Pole.`,
    home: () => "Right now it's my busiest time of the year: the reindeer are getting ready for their long journey, and the elves are wrapping presents for children all around the world. But I made sure to find a moment just for you.",
    family: () => "I know how much your mom and dad love you. Give them a big hug today, it's the best present you can give them.",
    future: () => 'The new year has so many wonderful things waiting for you: new friends, new discoveries, and of course, new adventures. Believe in yourself, and you can do anything!',
    secret: () => "[whispers] And now, a little secret: on New Year's Eve, when the clock strikes twelve, make a wish. I'll be sure to hear it.",
    age: (n, a) => `You're already ${a} years old! My, how fast you're growing.`,
    proud: (n, a) => `My elves told me about your big achievement this year: ${a}. ${n}, I am so proud of you!`,
    proudDefault: (n) => `All year long I've been watching how hard you try: helping your family, learning new things, and never giving up when something is tricky. That matters a lot, ${n}.`,
    heart: () => "And I know you have a kind heart. You share with your friends and take care of the people you love. That's what I love most about you.",
    wish: (n, w) => `I read your letter, and I know what you're dreaming of: ${w}. [chuckles] I can't promise anything, it's a secret! But my elves and I will try our very best.`,
    wishDefault: () => "I'm already getting a New Year surprise ready for you. What is it? That's a secret for now!",
    advice: () => "Now, promise me you'll listen to your mom and dad, eat your vegetables, and go to bed on time. Deal?",
    bye: (n) => `Merry Christmas and Happy New Year, ${n}! May the coming year be your happiest one yet. See you soon! Love, Santa. [laughs] Ho ho ho!`,
  },
};

// Какие блоки звучат в каком тарифе (длина ролика: ~1 мин / ~1,5 мин / ~2 мин)
const PLAN_BLOCKS = {
  classic: ['greet', 'home', 'proud', 'wish', 'family', 'bye'],
  magic: ['greet', 'home', 'age', 'proud', 'heart', 'wish', 'family', 'advice', 'bye'],
  premium: ['greet', 'home', 'age', 'proud', 'heart', 'wish', 'family', 'future', 'secret', 'advice', 'bye'],
};

export function templateScript(order) {
  const t = T[order.locale] || T.ru;
  const name = clean(order.child_name);
  const age = Number(order.child_age);
  const ach = clean(order.achievements);
  const wish = clean(order.wishes);
  const blocks = PLAN_BLOCKS[order.plan] || PLAN_BLOCKS.magic;

  return blocks
    .map((b) => {
      if (b === 'age') return age > 0 && age < 18 ? t.age(name, age) : null;
      if (b === 'proud') return ach ? t.proud(name, ach) : t.proudDefault(name);
      if (b === 'wish') return wish ? t.wish(name, wish) : t.wishDefault(name);
      return t[b](name);
    })
    .filter(Boolean)
    .join('\n\n');
}

const LANG_NAMES = { ru: 'Russian', hy: 'Eastern Armenian', en: 'English' };
const PERSONA = { ru: 'Ded Moroz (Дед Мороз)', hy: 'Dzmer Papik (Ձմեռ պապ)', en: 'Santa Claus' };

async function polishWithClaude(order, draft) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;

  const prompt = `You are editing a short spoken message that ${PERSONA[order.locale]} says to a child in a personalized New Year video.

Rewrite the DRAFT so it sounds natural, warm and grammatically perfect in ${LANG_NAMES[order.locale]}:
- Weave the parent's notes about the child's achievement and wish in naturally, fixing grammar, case and person (the parent may have written them in third person or as fragments).
- If any note is inappropriate for a young child, leave it out.
- Never promise a specific gift for sure — Santa keeps it a surprise and promises to try.
- Keep the same structure and roughly the same length (±15%). Use the child's name 2–3 times.
- Keep the emotion tags in square brackets ([warmly], [chuckles], [laughs], [whispers]) — at most 4 in total.
- Output ONLY the final spoken text in ${LANG_NAMES[order.locale]}, with paragraphs separated by blank lines. No titles, no quotes, no explanations.

Child's name: ${order.child_name}
Age: ${order.child_age || 'unknown'}
Parent's note — achievement: ${order.achievements || '(none)'}
Parent's note — wish: ${order.wishes || '(none)'}

DRAFT:
${draft}`;

  const res = await fetch(process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.SCRIPT_MODEL || 'claude-sonnet-5-5',
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`script model ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const text = (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('').trim();

  // защита от странного ответа: длина, имя, без служебных фраз
  const ratio = text.length / draft.length;
  if (!text || ratio < 0.6 || ratio > 1.6 || !text.includes(clean(order.child_name))) return null;
  return text;
}

/** → { text, source: 'claude' | 'template' } */
export async function writeScript(order) {
  const draft = templateScript(order);
  try {
    const polished = await polishWithClaude(order, draft);
    if (polished) return { text: polished, source: 'claude' };
  } catch (e) {
    console.warn('⚠️  script polishing failed, using template:', e.message);
  }
  return { text: draft, source: 'template' };
}
