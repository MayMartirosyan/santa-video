import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const FONT = process.env.FONT_PATH || '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';

function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    p.stderr.on('data', (d) => (stderr = (stderr + d).slice(-4000)));
    p.on('error', reject);
    p.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${stderr}`))
    );
  });
}

// Тексты титров на языке заказа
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
    proudDefault: "I watched you try so hard all year. Well done!",
    wish: (w) => `I've written down your wish: “${w}”!`,
    wishDefault: 'Merry Christmas and Happy New Year!',
    sign: 'Love, Santa',
  },
};

/** Разбивает длинный текст на строки для drawtext */
function wrap(text, max = 34) {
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
  return lines.slice(0, 5).join('\n');
}

/** Пути для filtergraph: экранируем \ : ' */
const esc = (p) => p.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");

/**
 * Собирает персональное видео.
 * Если есть TEMPLATE_VIDEO (ваш ролик с Дедом Морозом) — накладывает титры на него.
 * Иначе рисует праздничный фон со снегом средствами ffmpeg.
 * Сюда же позже можно подключить внешний сервис (AI-аватар, TTS с именем ребёнка и т.д.).
 */
export async function generateVideo(order, outDir) {
  await fs.mkdir(outDir, { recursive: true });
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'santa-'));

  const template = process.env.TEMPLATE_VIDEO && path.resolve(process.env.TEMPLATE_VIDEO);
  const useTemplate = template && existsSync(template);
  const duration = 15;

  // Каждая строка — отдельный drawtext (центрирование работает в любой версии ffmpeg).
  // Тексты пишем во временные файлы → нет проблем с экранированием спецсимволов.
  const font = esc(FONT);
  let n = 0;
  const block = async (content, from, to, size) => {
    const lines = content.split('\n');
    const lh = Math.round(size * 1.35);
    const top = `(h-${lines.length * lh})/2`;
    const parts = [];
    for (const [i, line] of lines.entries()) {
      if (!line.trim()) continue;
      const file = path.join(tmp, `t${n++}.txt`);
      await fs.writeFile(file, line);
      parts.push(
        `drawtext=fontfile='${font}':textfile='${esc(file)}':fontcolor=white:fontsize=${size}` +
          `:borderw=3:bordercolor=0x00000088:x=(w-text_w)/2:y=${top}+${i * lh}` +
          `:alpha='if(lt(t,${from}),0,if(lt(t,${from}+0.6),(t-${from})/0.6,` +
          `if(lt(t,${to}-0.6),1,if(lt(t,${to}),(${to}-t)/0.6,0))))'`
      );
    }
    return parts.join(',');
  };

  const T = TEXTS[order.locale] || TEXTS.ru;
  const titles = [
    await block(T.hello(order.child_name), 0.5, 5, 76),
    await block(wrap(order.achievements ? T.proud(order.achievements) : T.proudDefault), 5, 10, 46),
    await block(
      wrap(order.wishes ? T.wish(order.wishes) : T.wishDefault) + '\n\n' + T.sign,
      10, duration, 48
    ),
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
        // фон: градиент «ночное небо → праздничный красный», считается один раз и зацикливается
        `nullsrc=s=1280x720:r=25,format=rgb24,trim=end_frame=1,` +
          `geq=r='12+110*pow(Y/H\\,1.6)':g='22+8*Y/H':b='58-20*Y/H',` +
          `loop=loop=-1:size=1,setpts=N/25/TB,vignette=PI/5,format=gbrp[bg];` +
          // снег: два слоя случайных точек разного размера и скорости
          `nullsrc=s=1280x720:r=25,format=gray,trim=end_frame=1,` +
          `geq=lum='if(gt(random(1)\\,0.9985)\\,255\\,0)',boxblur=2:1,lut=y='min(val*3\\,255)',` +
          `loop=loop=-1:size=1,setpts=N/25/TB,scroll=v=-0.003:h=0.0006[s1];` +
          `nullsrc=s=1280x720:r=25,format=gray,trim=end_frame=1,` +
          `geq=lum='if(gt(random(7)\\,0.9993)\\,255\\,0)',boxblur=4:2,lut=y='min(val*4\\,255)',` +
          `loop=loop=-1:size=1,setpts=N/25/TB,scroll=v=-0.006:h=-0.001[s2];` +
          `[s1][s2]blend=all_mode=lighten,format=gbrp[snow];` +
          `[bg][snow]blend=all_mode=screen:shortest=0,trim=duration=${duration},format=yuv420p,` +
          `${titles}[v]`,
        '-map', '[v]', '-map', '0:a', '-t', String(duration),
      ];

  await run([
    ...args,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart',
    videoPath,
  ]);
  await run(['-y', '-ss', '1.5', '-i', videoPath, '-frames:v', '1', '-q:v', '3', posterPath]);

  await fs.rm(tmp, { recursive: true, force: true });
  return { videoPath, posterPath };
}
