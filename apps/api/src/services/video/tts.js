import fs from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { ffmpeg } from './ffmpeg.js';

/**
 * Голос Деда Мороза. TTS_PROVIDER:
 *
 *   edge        — БЕСПЛАТНО: голоса Microsoft Edge через утилиту edge-tts (без ключа).
 *                 Установка на Mac: `brew install pipx && pipx install edge-tts`.
 *                 Для тестов отлично; для продажи — лучше ElevenLabs (официальная лицензия).
 *   elevenlabs  — ElevenLabs eleven_v3: самый живой «дедушкин» голос, теги эмоций.
 *                 Нужны ELEVENLABS_API_KEY и ELEVENLABS_VOICE_ID.
 *   auto        — (по умолчанию) ElevenLabs, если есть ключ, иначе edge, если установлен.
 */

const EDGE_BIN = () => process.env.EDGE_TTS_PATH || 'edge-tts';
const EDGE_VOICES = {
  hy: () => process.env.EDGE_VOICE_HY || 'hy-AM-HaykNeural',
  ru: () => process.env.EDGE_VOICE_RU || 'ru-RU-DmitryNeural',
  en: () => process.env.EDGE_VOICE_EN || 'en-US-GuyNeural',
};

let edgeAvailable;
export function edgeInstalled() {
  if (edgeAvailable === undefined) {
    const r = spawnSync(EDGE_BIN(), ['--help'], { stdio: 'ignore' });
    edgeAvailable = r.status === 0;
  }
  return edgeAvailable;
}

const elevenConfigured = () => Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID);

export function ttsProvider() {
  const wanted = (process.env.TTS_PROVIDER || 'auto').toLowerCase();
  if (wanted === 'elevenlabs') return elevenConfigured() ? 'elevenlabs' : null;
  if (wanted === 'edge') return edgeInstalled() ? 'edge' : null;
  return elevenConfigured() ? 'elevenlabs' : edgeInstalled() ? 'edge' : null;
}

export const ttsConfigured = () => ttsProvider() !== null;

/** Теги эмоций ([warmly], [laughs]…) понимает только ElevenLabs v3 — для остальных убираем */
const stripTags = (t) => t.replace(/\[[a-z ]+\]\s*/gi, '');

async function elevenlabs(text, outPath) {
  const model = process.env.ELEVENLABS_MODEL || 'eleven_v3';
  const input = model.startsWith('eleven_v3') ? text : stripTags(text);
  const base = (process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io').replace(/\/$/, '');

  const res = await fetch(`${base}/v1/text-to-speech/${process.env.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: input,
      model_id: model,
      voice_settings: {
        stability: Number(process.env.ELEVENLABS_STABILITY ?? 0.5),
        similarity_boost: Number(process.env.ELEVENLABS_SIMILARITY ?? 0.8),
      },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 400)}`);
  await fs.writeFile(outPath, Buffer.from(await res.arrayBuffer()));
}

async function edge(text, outPath, locale) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'santa-edge-'));
  try {
    const textFile = path.join(tmp, 'text.txt');
    const raw = path.join(tmp, 'raw.mp3');
    await fs.writeFile(textFile, stripTags(text));

    // чуть медленнее и ниже — так голос звучит взрослее и добрее
    const args = [
      '--voice', (EDGE_VOICES[locale] || EDGE_VOICES.ru)(),
      `--rate=${process.env.EDGE_RATE || '-8%'}`,
      `--pitch=${process.env.EDGE_PITCH || '-10Hz'}`,
      '--file', textFile,
      '--write-media', raw,
    ];
    await new Promise((resolve, reject) => {
      const p = spawn(EDGE_BIN(), args, { stdio: ['ignore', 'ignore', 'pipe'] });
      let err = '';
      p.stderr.on('data', (d) => (err = (err + d).slice(-2000)));
      p.on('error', (e) => reject(new Error(`edge-tts не найден (${e.message}). Установите: pipx install edge-tts`)));
      p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`edge-tts exited ${code}: ${err}`))));
    });

    // «тёплый» тембр: немного низов + лёгкое ощущение комнаты вместо студийной сухости
    if (process.env.SANTA_VOICE_FX === '0') return fs.copyFile(raw, outPath);
    await ffmpeg([
      '-y', '-i', raw,
      '-af', 'equalizer=f=140:t=q:w=1.2:g=3,equalizer=f=3500:t=q:w=1.5:g=-2,aecho=0.8:0.55:30|55:0.12|0.08',
      '-ar', '44100', '-b:a', '160k', outPath,
    ]);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}

/** Озвучивает текст речи → mp3. Возвращает { path, provider } */
export async function synthesize(text, outPath, locale = 'ru') {
  const provider = ttsProvider();
  if (provider === 'elevenlabs') await elevenlabs(text, outPath);
  else if (provider === 'edge') await edge(text, outPath, locale);
  else {
    throw new Error(
      'Нет озвучки: установите бесплатный edge-tts (pipx install edge-tts) или задайте ELEVENLABS_API_KEY и ELEVENLABS_VOICE_ID'
    );
  }
  return { path: outPath, provider };
}
