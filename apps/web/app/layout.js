import { Unbounded, Manrope } from 'next/font/google';
import SmoothScroll from '@/components/SmoothScroll';
import { ScrollProgress } from '@/components/Motion';
import 'lenis/dist/lenis.css';
import './globals.css';

const display = Unbounded({ subsets: ['latin', 'cyrillic'], variable: '--font-display', weight: ['500', '700', '800'] });
const body = Manrope({ subsets: ['latin', 'cyrillic'], variable: '--font-body' });

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'SantaVideo — персональное видео от Деда Мороза',
  description:
    'Дед Мороз поздравит ребёнка по имени, вспомнит его успехи и пообещает исполнить желание. Личная страница для каждого ребёнка.',
  openGraph: { title: 'Видео от Деда Мороза', type: 'website' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru" className={`${display.variable} ${body.variable}`}>
      <body>
        <SmoothScroll>
          <ScrollProgress />
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
