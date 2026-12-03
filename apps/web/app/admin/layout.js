import { Manrope, Noto_Sans_Armenian } from 'next/font/google';
import './admin.css';

const body = Manrope({ subsets: ['latin', 'cyrillic'], variable: '--font-body' });
const armenian = Noto_Sans_Armenian({ subsets: ['armenian'], variable: '--font-arm' });

export const metadata = {
  title: 'SantaVideo · Админка',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  return (
    <html lang="ru" className={`${body.variable} ${armenian.variable}`}>
      <body>{children}</body>
    </html>
  );
}
