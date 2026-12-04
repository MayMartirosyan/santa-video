import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

export const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
export const FFPROBE = process.env.FFPROBE_PATH || 'ffprobe';
// Шрифт с кириллицей и армянским: из .env или первый найденный (Linux / macOS)
const FONT_CANDIDATES = [
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', // Linux (Ubuntu/Debian)
  '/System/Library/Fonts/Supplemental/Arial Unicode.ttf', // macOS
  '/Library/Fonts/Arial Unicode.ttf', // macOS (старые версии)
  '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', // Linux (Fedora/Alpine)
];
export const FONT = (process.env.FONT_PATH && existsSync(process.env.FONT_PATH) && process.env.FONT_PATH) ||
  FONT_CANDIDATES.find((f) => existsSync(f)) ||
  process.env.FONT_PATH ||
  FONT_CANDIDATES[0];

function exec(bin, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err = (err + d).slice(-4000)));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`${bin} exited ${code}: ${err}`))));
  });
}

export const ffmpeg = (args) => exec(FFMPEG, ['-hide_banner', '-loglevel', 'error', ...args]);

/** Длительность аудио/видео в секундах */
export async function probeDuration(file) {
  const out = await exec(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  const d = parseFloat(out);
  if (!Number.isFinite(d)) throw new Error(`cannot read duration of ${file}`);
  return d;
}

/** Путь/текст для filtergraph: экранируем \ : ' */
export const esc = (p) => String(p).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");

/**
 * Слой «снега» 1280x720: два слоя точек разного размера и скорости.
 * Возвращает кусок filtergraph с выходом [label].
 */
export function snowLayer(label, { fps = 25, density = 1 } = {}) {
  const t1 = (0.9985 + (1 - density) * 0.001).toFixed(5);
  const t2 = (0.9993 + (1 - density) * 0.0005).toFixed(5);
  return (
    `nullsrc=s=1280x720:r=${fps},format=gray,trim=end_frame=1,` +
    `geq=lum='if(gt(random(1)\\,${t1})\\,255\\,0)',boxblur=2:1,lut=y='min(val*3\\,255)',` +
    `loop=loop=-1:size=1,setpts=N/${fps}/TB,scroll=v=-0.003:h=0.0006[${label}a];` +
    `nullsrc=s=1280x720:r=${fps},format=gray,trim=end_frame=1,` +
    `geq=lum='if(gt(random(7)\\,${t2})\\,255\\,0)',boxblur=4:2,lut=y='min(val*4\\,255)',` +
    `loop=loop=-1:size=1,setpts=N/${fps}/TB,scroll=v=-0.006:h=-0.001[${label}b];` +
    `[${label}a][${label}b]blend=all_mode=lighten,format=gbrp[${label}]`
  );
}

/** Фон «ночное небо → праздничный красный» 1280x720 с виньеткой, выход [label] */
export function skyLayer(label, { fps = 25 } = {}) {
  return (
    `nullsrc=s=1280x720:r=${fps},format=rgb24,trim=end_frame=1,` +
    `geq=r='12+110*pow(Y/H\\,1.6)':g='22+8*Y/H':b='58-20*Y/H',` +
    `loop=loop=-1:size=1,setpts=N/${fps}/TB,vignette=PI/5,format=gbrp[${label}]`
  );
}

export const H264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
export const AAC = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000'];
