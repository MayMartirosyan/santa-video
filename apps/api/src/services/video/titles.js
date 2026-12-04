import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ffmpeg, esc, FONT, snowLayer, skyLayer, H264 } from './ffmpeg.js';

/**
 * Режим «titles» — запасной, без внешних сервисов: титры с именем на снежном фоне
 * (или на вашем TEMPLATE_VIDEO). Работает, пока не подключены ElevenLabs и fal.ai.
 */

const TEXTS = {
  ru: {
    hello: (n) => `${n}, привет!`,
    proud: (a) => `Я знаю: ${a}. Я тобой горжусь!`,
    proudDefault: 'Я весь год смотрел, как ты стараешься. Ты молодец!',
    wish: (w) => `Твоё желание «${w}» я записал!`,
    wishDefault: 'С Новым годом!',
    sign: 'Твой Дед Мороз',
  },
  hy: {
    hello: (n) => `Բարև, ${n}!`,
    proud: (a) => `Ես գիտեմ՝ ${a}։ Ես հպարտ եմ քեզնով!`,
    proudDefault: 'Ամբողջ տարի տեսնում էի, թե ինչպես ես ջանում։ Ապրե՛ս!',
    wish: (w) => `Քո «${w}» երազանքը ես գրի եմ առել!`,
    wishDefault: 'Շնորհավոր Նոր տարի!',
    sign: 'Քո Ձմեռ պապը',
  },
  en: {
    hello: (n) => `Hi, ${n}!`,
    proud: (a) => `I know: ${a}. I'm so proud of you!`,
    proudDefault: 'I watched you try so hard all year. Well done!',
    wish: (w) => `I've written down your wish: “${w}”!`,
    wishDefault: 'Merry Christmas and Happy New Year!',
    sign: 'Love, Santa',
  },
};

/** Разбивает длинный текст на строки для drawtext */
export function wrap(text, max = 34, maxLines = 5) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > max) {
      if (line) lines.push(line);
      line = w;
    } else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines).join('\n');
}

/**
 * Блок центрированного текста, который плавно появляется в [from, to].
 * Каждая строка — отдельный drawtext из файла (без проблем с экранированием).
 */
export async function textBlock(tmp, content, from, to, size, { yOffset = 0, color = 'white' } = {}) {
  const lines = content.split('\n');
  const lh = Math.round(size * 1.35);
  const top = `(h-${lines.length * lh})/2+${yOffset}`;
  const parts = [];
  for (const [i, line] of lines.entries()) {
    if (!line.trim()) continue;
    const file = path.join(tmp, `t${Math.random().toString(36).slice(2)}.txt`);
    await fs.writeFile(file, line);
    parts.push(
      `drawtext=fontfile='${esc(FONT)}':textfile='${esc(file)}':fontcolor=${color}:fontsize=${size}` +
        `:borderw=3:bordercolor=0x00000088:x=(w-text_w)/2:y=${top}+${i * lh}` +
        `:alpha='if(lt(t,${from}),0,if(lt(t,${from}+0.6),(t-${from})/0.6,` +
        `if(lt(t,${to}-0.6),1,if(lt(t,${to}),(${to}-t)/0.6,0))))'`
    );
  }
  return parts.join(',');
}

export async function renderTitlesVideo(order, outDir) {
  await fs.mkdir(outDir, { recursive: true });
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'santa-'));

  const template = process.env.TEMPLATE_VIDEO && path.resolve(process.env.TEMPLATE_VIDEO);
  const useTemplate = template && existsSync(template);
  const duration = 15;

  const T = TEXTS[order.locale] || TEXTS.ru;
  const titles = [
    await textBlock(tmp, T.hello(order.child_name), 0.5, 5, 76),
    await textBlock(tmp, wrap(order.achievements ? T.proud(order.achievements) : T.proudDefault), 5, 10, 46),
    await textBlock(tmp, wrap(order.wishes ? T.wish(order.wishes) : T.wishDefault) + '\n\n' + T.sign, 10, duration, 48),
  ].join(',');

  const videoPath = path.join(outDir, 'video.mp4');
  const posterPath = path.join(outDir, 'poster.jpg');

  const args = useTemplate
    ? ['-y', '-i', template, '-t', String(duration),
       '-vf', `scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,${titles}`]
    : [
        '-y',
        '-f', 'lavfi', '-i', `anoisesrc=d=${duration}:c=pink:a=0.015`,
        '-filter_complex',
        `${skyLayer('bg')};${snowLayer('snow')};` +
          `[bg][snow]blend=all_mode=screen:shortest=0,trim=duration=${duration},format=yuv420p,${titles}[v]`,
        '-map', '[v]', '-map', '0:a', '-t', String(duration),
      ];

  await ffmpeg([...args, ...H264, '-c:a', 'aac', '-b:a', '128k', videoPath]);
  await ffmpeg(['-y', '-ss', '1.5', '-i', videoPath, '-frames:v', '1', '-q:v', '3', posterPath]);

  await fs.rm(tmp, { recursive: true, force: true });
  return { videoPath, posterPath, duration };
}
