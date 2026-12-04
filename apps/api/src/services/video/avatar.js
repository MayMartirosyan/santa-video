import { falRun, toDataUri, download } from './fal.js';

/**
 * «Оживление» фото Деда Мороза под голос: на вход портрет + аудио, на выход — видео,
 * где он говорит с правильной артикуляцией, моргает и двигает головой.
 *
 * AVATAR_PROVIDER:
 *   fabric      — VEED Fabric 1.0 ($0.08/с при 480p, $0.15/с при 720p, до 5 минут)
 *   h3-lipsync  — MiniMax H3 Max Lip Sync ($0.05/с 480p … $0.16/с 1080p, ×1.2 для роликов > 15 с)
 */
const PROVIDERS = {
  fabric: {
    model: 'veed/fabric-1.0',
    input: (image_url, audio_url, resolution = '480p') => ({ image_url, audio_url, resolution }),
  },
  'h3-lipsync': {
    model: 'minimax/h3-max/lip-sync/image-to-video',
    input: (image_url, audio_url, resolution = '768P') => ({ image_url, audio_url, resolution: resolution.toUpperCase(), enable_transcription: true }),
  },
};

export async function animateSanta(imagePath, audioPath, outPath, { log } = {}) {
  const name = process.env.AVATAR_PROVIDER || 'fabric';
  const provider = PROVIDERS[name];
  if (!provider) throw new Error(`Unknown AVATAR_PROVIDER "${name}". Use: ${Object.keys(PROVIDERS).join(', ')}`);

  const image = process.env.SANTA_IMAGE_URL || (await toDataUri(imagePath));
  const audio = await toDataUri(audioPath);
  const result = await falRun(provider.model, provider.input(image, audio, process.env.AVATAR_RESOLUTION || undefined), { log });

  const url = result.video?.url || result.video || result.output?.video?.url;
  if (!url || typeof url !== 'string') throw new Error(`${name}: no video in response ${JSON.stringify(result).slice(0, 300)}`);
  await download(url, outPath);
  return outPath;
}
