// /manifest.webmanifest
export default function manifest() {
  return {
    name: 'SantaVideo — видео от Деда Мороза',
    short_name: 'SantaVideo',
    description: 'Персональные видео-поздравления от Деда Мороза · Ձմեռ պապ · Santa',
    start_url: '/',
    display: 'standalone',
    background_color: '#07070c',
    theme_color: '#07070c',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
