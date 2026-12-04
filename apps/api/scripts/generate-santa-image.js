/**
 * Генерирует фотореалистичный портрет Деда Мороза для «оживления» (нужен FAL_KEY):
 *
 *   npm run santa:image                 # Дед Мороз (по умолчанию)
 *   npm run santa:image -- --style santa   # западный Санта Клаус
 *
 * Сохранит 4 варианта в apps/api/assets/santa-options/. Выберите лучший и скопируйте
 * его в apps/api/assets/santa.jpg — это лицо будет во всех видео.
 *
 * Что важно для хорошего «оживления»: смотрит прямо в камеру, рот закрыт, лицо крупно и
 * хорошо освещено, ничего не закрывает рот и бороду, кадр 16:9.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { falRun, download } from '../src/services/video/fal.js';

const { values } = parseArgs({ options: { style: { type: 'string', default: 'ded-moroz' }, count: { type: 'string', default: '4' } } });

const COMMON =
  'photorealistic portrait photograph, medium close-up, head and shoulders, centered, looking directly into the camera, ' +
  'kind gentle smile with mouth closed, friendly eyes, natural real skin texture with wrinkles, full natural white beard and moustache ' +
  'that do not cover the lips, sitting in a cozy wooden house living room, warm fireplace glow, softly blurred decorated christmas tree ' +
  'with warm fairy lights in the background, cinematic soft key light on the face, 85mm lens, shallow depth of field, ultra detailed, 8k';

const PROMPTS = {
  'ded-moroz':
    `Ded Moroz, the Slavic Father Frost, an elderly man about 70 years old wearing a long rich dark red velvet fur coat with white fur trim ` +
    `and silver embroidery, matching red fur hat with white trim, ${COMMON}`,
  santa: `Santa Claus, an elderly man about 70 years old wearing a classic red suit with white fur trim, red hat with white pompom, ${COMMON}`,
};

const prompt = PROMPTS[values.style] || PROMPTS['ded-moroz'];
const model = process.env.SANTA_IMAGE_MODEL || 'fal-ai/flux/dev';
const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'santa-options');
await fs.mkdir(outDir, { recursive: true });

console.log(`🎨 ${model}: генерирую ${values.count} варианта(ов)…`);
const result = await falRun(
  model,
  { prompt, image_size: 'landscape_16_9', num_images: Number(values.count), enable_safety_checker: true },
  { log: console.log }
);

const images = result.images || [];
for (const [i, img] of images.entries()) {
  const file = path.join(outDir, `santa-${Date.now().toString(36)}-${i + 1}.jpg`);
  await download(img.url, file);
  console.log(`   ✔ ${file}`);
}
console.log(`\nВыберите лучший вариант и скопируйте его в apps/api/assets/santa.jpg`);
