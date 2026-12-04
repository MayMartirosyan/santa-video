/**
 * Тестовое видео без базы данных и без сайта:
 *
 *   npm run video:test -- --name Арсен --locale ru --age 6 \
 *     --achievements "научился кататься на велосипеде" --wishes "большой конструктор"
 *
 *   npm run video:test -- --name Մարիամ --locale hy --plan premium
 *   npm run video:test -- --name Emma --locale en --mode voice     # сначала дёшево проверить голос
 *   npm run video:test -- --name Арсен --script-only                # только текст речи, бесплатно
 *
 * Результат: apps/api/media/_test/<имя>-<время>/video.mp4 (+ poster.jpg, script.txt)
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { generateVideo, resolveMode } from '../src/services/videoGenerator.js';
import { writeScript } from '../src/services/video/script.js';
import { slugify } from '@santa/shared/slug';

const { values: a } = parseArgs({
  options: {
    name: { type: 'string', default: 'Арсен' },
    locale: { type: 'string', default: 'ru' },
    age: { type: 'string' },
    achievements: { type: 'string', default: '' },
    wishes: { type: 'string', default: '' },
    plan: { type: 'string', default: 'magic' },
    mode: { type: 'string' },
    'script-only': { type: 'boolean', default: false },
  },
});

if (a.mode) process.env.VIDEO_MODE = a.mode;

const order = {
  child_name: a.name,
  child_age: a.age ? Number(a.age) : null,
  achievements: a.achievements,
  wishes: a.wishes,
  plan: a.plan,
  locale: a.locale,
};

if (a['script-only']) {
  const s = await writeScript(order);
  console.log(`\n— текст речи (${s.source}) —\n\n${s.text}\n`);
  process.exit(0);
}

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'media', '_test', `${slugify(a.name) || 'test'}-${Date.now().toString(36)}`);

console.log(`🎬 режим: ${resolveMode()}`);
const started = Date.now();
const r = await generateVideo(order, outDir);
console.log(`\n✅ готово за ${((Date.now() - started) / 1000).toFixed(0)} с — ${r.duration.toFixed(1)} с видео (${r.mode})`);
console.log(`   ${path.join(outDir, 'video.mp4')}`);
console.log(`\n— текст речи (${r.scriptSource}) —\n\n${r.script}\n`);
