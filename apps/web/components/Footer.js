import Socials from './Socials';
import { ScrollMarquee } from './Motion';

export default function Footer() {
  return (
    <footer className="footer">
      <ScrollMarquee items={['С Новым годом', 'Shnorhavor Nor Tari', 'Happy New Year', 'Ho-ho-ho']} direction={-1} />
      <div className="container footer__inner">
        <div className="logo">
          <span className="logo__mark">🎅</span> Santa<span className="accent">Video</span>
        </div>
        <Socials size={22} />
        <p className="footer__copy">© {new Date().getFullYear()} SantaVideo. Сделано с любовью и мандаринами.</p>
      </div>
    </footer>
  );
}
