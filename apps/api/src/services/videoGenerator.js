import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeScript } from './video/script.js';
import { synthesize, ttsConfigured } from './video/tts.js';
import { animateSanta } from './video/avatar.js';
import { falConfigured } from './video/fal.js';
import { composeFinal } from './video/compose.js';
import { renderTitlesVideo } from './video/titles.js';
import { probeDuration } from './video/ffmpeg.js';

/**
 * Как делается видео (VIDEO_MODE):
 *
 *   ai     — текст речи → голос Деда Мороза (ElevenLabs) → «оживлённое» фото, которое
 *            говорит этим голосом (fal.ai: VEED Fabric) → монтаж со снегом и музыкой.
 *            Нужны ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, FAL_KEY и фото assets/santa.jpg.
 *   voice  — то же, но без оживления: фото с медленным наездом камеры + голос.
 *            Может быть полностью БЕСПЛАТНЫМ: голос Microsoft Edge (pipx install edge-tts) + фото.
 *   titles — титры на снежном фоне, без внешних сервисов (запасной режим).
 *   auto   — (по умолчанию) самый лучший режим из доступных.
 */
export const santaImagePath = () => path.resolve(process.env.SANTA_IMAGE || './assets/santa.jpg');

export function resolveMode() {
  const wanted = (process.env.VIDEO_MODE || 'auto').toLowerCase();
  const hasImage = existsSync(santaImagePath());
  const can = {
    ai: ttsConfigured() && falConfigured() && (hasImage || !!process.env.SANTA_IMAGE_URL),
    voice: ttsConfigured() && hasImage,
    titles: true,
  };
  if (wanted === 'auto') return can.ai ? 'ai' : can.voice ? 'voice' : 'titles';
  if (!can[wanted]) {
    const need = {
      ai: 'озвучка (edge-tts или ElevenLabs), FAL_KEY и фото Деда Мороза (SANTA_IMAGE)',
      voice: 'озвучка (бесплатно: pipx install edge-tts, или ключи ElevenLabs) и фото Деда Мороза (SANTA_IMAGE)',
    }[wanted];
    throw new Error(`VIDEO_MODE=${wanted}: не хватает настроек — ${need || 'неизвестный режим'}`);
  }
  return wanted;
}

/**
 * Делает видео для заказа и кладёт video.mp4, poster.jpg и script.txt в outDir.
 * → { mode, script, scriptSource, duration }
 */
export async function generateVideo(order, outDir, { log = (m) => console.log(`   ${m}`) } = {}) {
  await fs.mkdir(outDir, { recursive: true });
  const mode = resolveMode();
  log(`mode: ${mode}`);

  const script = await writeScript(order);
  await fs.writeFile(path.join(outDir, 'script.txt'), script.text);
  log(`script: ${script.source}, ${script.text.length} chars`);

  if (mode === 'titles') {
    const r = await renderTitlesVideo(order, outDir);
    return { mode, script: script.text, scriptSource: script.source, duration: r.duration };
  }

  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'santa-job-'));
  try {
    const { path: voicePath, provider } = await synthesize(script.text, path.join(tmp, 'voice.mp3'), order.locale);
    const voiceDuration = await probeDuration(voicePath);
    log(`voice: ${provider}, ${voiceDuration.toFixed(1)} s`);

    let mainPath = santaImagePath();
    let mainIsImage = true;
    if (mode === 'ai') {
      mainPath = await animateSanta(santaImagePath(), voicePath, path.join(tmp, 'talking.mp4'), { log });
      mainIsImage = false;
      log('avatar: done');
    }

    const r = await composeFinal({ order, mainPath, mainIsImage, voicePath, voiceDuration, outDir });
    log(`final: ${r.duration.toFixed(1)} s`);
    return { mode, script: script.text, scriptSource: script.source, duration: r.duration };
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}
