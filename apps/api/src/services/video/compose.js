import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ffmpeg, esc, FONT, snowLayer, skyLayer, H264, AAC } from './ffmpeg.js';
import { textBlock } from './titles.js';

const INTRO = 3; // секунды заставки с именем
const TAIL = 1.5; // пауза после последней фразы

const COPY = {
  ru: { sub: 'тебе видео от Деда Мороза', label: 'Персональное видео' },
  hy: { sub: 'քեզ համար՝ Ձմեռ պապից', label: 'Անհատական տեսանյութ' },
  en: { sub: 'a video from Santa just for you', label: 'Personal video for' },
};

/** Плашка с именем внизу слева, плавно появляется и исчезает */
async function lowerThird(tmp, label, name, from, to) {
  const alpha = `if(lt(t,${from}),0,if(lt(t,${from}+0.5),(t-${from})/0.5,if(lt(t,${to}-0.5),1,if(lt(t,${to}),(${to}-t)/0.5,0))))`;
  const lf = path.join(tmp, 'lt-label.txt');
  const nf = path.join(tmp, 'lt-name.txt');
  await fs.writeFile(lf, label.toUpperCase());
  await fs.writeFile(nf, name);
  return (
    `drawtext=fontfile='${esc(FONT)}':textfile='${esc(lf)}':fontcolor=0xffcf7a:fontsize=22:x=70:y=h-160:alpha='${alpha}':shadowcolor=0x00000099:shadowx=2:shadowy=2,` +
    `drawtext=fontfile='${esc(FONT)}':textfile='${esc(nf)}':fontcolor=white:fontsize=58:x=68:y=h-128:alpha='${alpha}':shadowcolor=0x000000aa:shadowx=3:shadowy=3`
  );
}

/** Вписывает любой кадр в 1280x720: картинка по центру, по краям — размытая копия */
const FIT =
  'split[fa][fb];' +
  '[fa]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,boxblur=24:2,eq=brightness=-0.12[fbg];' +
  '[fb]scale=1280:720:force_original_aspect_ratio=decrease[ffg];' +
  '[fbg][ffg]overlay=(W-w)/2:(H-h)/2';

/**
 * Финальный монтаж: заставка с именем → Дед Мороз говорит (видео от аватара или фото с
 * медленным наездом камеры) → снег поверх, плашка с именем, музыка под голосом.
 */
export async function composeFinal({ order, mainPath, mainIsImage, voicePath, voiceDuration, outDir }) {
  await fs.mkdir(outDir, { recursive: true });
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'santa-compose-'));
  const c = COPY[order.locale] || COPY.ru;
  const mainDur = +(voiceDuration + TAIL).toFixed(2);
  const total = +(INTRO + mainDur).toFixed(2);

  const music = process.env.MUSIC_FILE && path.resolve(process.env.MUSIC_FILE);
  const hasMusic = music && existsSync(music);

  const introTitles = [
    await textBlock(tmp, order.child_name, 0.3, INTRO, 96, { yOffset: -40 }),
    await textBlock(tmp, c.sub, 0.7, INTRO, 40, { yOffset: 60, color: '0xffcf7a' }),
  ].join(',');
  const lower = await lowerThird(tmp, c.label, order.child_name, 1, 6.5);

  const inputs = mainIsImage
    ? ['-loop', '1', '-framerate', '25', '-t', String(mainDur), '-i', mainPath]
    : ['-i', mainPath];
  inputs.push('-i', voicePath);
  if (hasMusic) inputs.push('-stream_loop', '-1', '-i', music);

  const main = mainIsImage
    ? // фото: вписываем и медленно «наезжаем» камерой
      `[0:v]${FIT},zoompan=z='min(zoom+0.0004,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1280x720:fps=25,` +
      `trim=duration=${mainDur},setpts=PTS-STARTPTS`
    : // видео аватара: вписываем, последний кадр держим до конца
      `[0:v]fps=25,${FIT},tpad=stop_mode=clone:stop_duration=${TAIL + 2},trim=duration=${mainDur},setpts=PTS-STARTPTS`;

  const ms = INTRO * 1000;
  // голос: задержка на время заставки, затем выравнивание громкости.
  // Порядок важен: loudnorm перед adelay ломает таймстемпы при смешивании с музыкой.
  const VOICE =
    `aresample=48000,aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms}|${ms},` +
    `loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000`;
  const audio = hasMusic
    ? `[1:a]${VOICE},apad[vo];` +
      `[2:a]aresample=48000,aformat=sample_rates=48000:channel_layouts=stereo,volume='if(lt(t,${INTRO}),0.35,0.08)':eval=frame,` +
      `afade=t=in:d=1,afade=t=out:st=${total - 2}:d=2[mu];` +
      `[vo][mu]amix=inputs=2:duration=first:normalize=0,atrim=duration=${total}[a]`
    : `[1:a]${VOICE},apad,atrim=duration=${total}[a]`;

  const graph = [
    `${skyLayer('ibg')}`,
    `[ibg]trim=duration=${INTRO},setpts=PTS-STARTPTS,format=yuv420p,${introTitles},setsar=1[intro]`,
    `${main},format=yuv420p,${lower},setsar=1[main]`,
    `[intro][main]concat=n=2:v=1:a=0,format=gbrp[cv]`,
    snowLayer('snow', { density: 0.6 }),
    `[cv][snow]blend=all_mode=screen:shortest=1,format=yuv420p,fade=t=in:st=0:d=0.6,fade=t=out:st=${total - 1}:d=1[v]`,
    audio,
  ].join(';');

  const videoPath = path.join(outDir, 'video.mp4');
  const posterPath = path.join(outDir, 'poster.jpg');
  await ffmpeg(['-y', ...inputs, '-filter_complex', graph, '-map', '[v]', '-map', '[a]', '-t', String(total), ...H264, ...AAC, videoPath]);
  await ffmpeg(['-y', '-ss', String(INTRO + 1.5), '-i', videoPath, '-frames:v', '1', '-q:v', '3', posterPath]);

  await fs.rm(tmp, { recursive: true, force: true });
  return { videoPath, posterPath, duration: total };
}
