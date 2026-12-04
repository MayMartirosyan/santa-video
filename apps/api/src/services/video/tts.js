import fs from 'node:fs/promises';

/**
 * Голос Деда Мороза — ElevenLabs Text to Speech.
 * Модель eleven_v3 говорит на армянском, русском и английском и понимает теги эмоций.
 *
 * ELEVENLABS_VOICE_ID — голос: выберите «доброго дедушку» в Voice Library или создайте
 * через Voice Design (например: "warm, deep, kind elderly man, slightly raspy, jolly").
 * Один и тот же голос подходит для всех трёх языков.
 */
export const ttsConfigured = () => Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID);

export async function synthesize(text, outPath) {
  const key = process.env.ELEVENLABS_API_KEY;
  const voice = process.env.ELEVENLABS_VOICE_ID;
  if (!key || !voice) throw new Error('ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID are not set');

  const model = process.env.ELEVENLABS_MODEL || 'eleven_v3';
  // теги эмоций понимает только v3 — для других моделей убираем их, чтобы не прочитались вслух
  const input = model.startsWith('eleven_v3') ? text : text.replace(/\[[a-z ]+\]\s*/gi, '');
  const base = (process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io').replace(/\/$/, '');

  const res = await fetch(`${base}/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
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
  return outPath;
}
